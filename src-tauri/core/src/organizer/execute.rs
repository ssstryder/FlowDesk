//! Execução com journal. A intenção é persistida antes de cada alteração no disco.
use super::{Job, StoredPlan};
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result};
use crate::filesystem::mover::{Hooks, MoveOutcome, MoveRequest, Point};
use crate::safety::Guard;
use crate::tasks::TaskCtx;
use rusqlite::params;
use std::cell::Cell;
use std::path::Path;
use std::time::Instant;

/// A partir deste tamanho, uma cópia entre volumes mostra o seu próprio progresso.
const LARGE_COPY: u64 = 32 << 20;

pub(crate) struct OpHooks<'a> {
    pub engine: &'a Engine,
    pub op: &'a str,
    pub category: Option<&'a str>,
    pub copied: &'a dyn Fn(u64, u64) -> Result<()>,
}
impl Hooks for OpHooks<'_> {
    fn intent(&self, dest: &Path, temp: Option<&Path>) -> Result<()> {
        self.engine.db.tx(|t| {
            // Sem registo não há movimento: um ficheiro nunca muda de sítio sem entrada no journal.
            let n = t.execute(
                "UPDATE file_operations SET state='moving',dest_path=?2,final_name=?3,temp_path=?4,updated_at=?5 WHERE id=?1",
                params![self.op, dest.to_string_lossy(), dest.file_name().unwrap_or_default().to_string_lossy(), temp.map(|t| t.to_string_lossy()), now()],
            )?;
            if n != 1 {
                return Err(AppError::new("not_found", "registo da operação"));
            }
            journal(t, self.op, "moving", None)
        })
    }
    fn verifying(&self) -> Result<()> {
        set_state(self.engine, self.op, "verifying", None)
    }
    fn checkpoint(&self, p: Point) -> Result<()> {
        let f = self.engine.faults.read();
        if (p == Point::BeforeMove && f.interrupt_before_move) || (p == Point::AfterMove && f.interrupt_after_move) {
            return Err(AppError::new("interrupted", "interrupção simulada"));
        }
        if p == Point::BeforeMove && f.permission_denied {
            return Err(AppError::new("permission_denied", "simulado"));
        }
        Ok(())
    }
    fn copied(&self, done: u64, total: u64) -> Result<()> {
        (self.copied)(done, total)
    }
    fn folder_created(&self, path: &Path) {
        let _ = self.engine.db.lock().execute("INSERT OR IGNORE INTO managed_folders VALUES (?1,?2,?3)", params![path.to_string_lossy(), self.category, now()]);
    }
}

pub(crate) fn journal(c: &rusqlite::Connection, op: &str, state: &str, detail: Option<&str>) -> Result<()> {
    c.execute("INSERT INTO operation_journal(operation_id,state,at,detail) VALUES (?1,?2,?3,?4)", params![op, state, now(), detail])?;
    Ok(())
}
pub(crate) fn set_state(e: &Engine, op: &str, state: &str, error: Option<&AppError>) -> Result<()> {
    e.db.tx(|t| {
        t.execute("UPDATE file_operations SET state=?2,error=?3,updated_at=?4 WHERE id=?1", params![op, state, error.map(serde_json::to_string).transpose()?, now()])?;
        journal(t, op, state, error.map(|e| e.code.as_str()))
    })
}
/// Fecha uma operação bem-sucedida e, se for um undo, marca a original como revertida.
pub(crate) fn complete(e: &Engine, op: &str, out: &MoveOutcome) -> Result<()> {
    e.db.tx(|t| {
        t.execute(
            "UPDATE file_operations SET state='completed',error=NULL,dest_path=?2,final_name=?3,dest_dev=?4,dest_ino=?5,hash=COALESCE(?6,hash),renamed=?7,temp_path=NULL,updated_at=?8 WHERE id=?1",
            params![op, out.dest.to_string_lossy(), out.dest.file_name().unwrap_or_default().to_string_lossy(), out.identity.dev as i64, out.identity.ino as i64, out.hash, out.renamed, now()],
        )?;
        journal(t, op, "completed", None)?;
        let (src, cat, reverts): (String, Option<String>, Option<String>) = t.query_row("SELECT source_path,category_id,reverts_op_id FROM file_operations WHERE id=?1", [op], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?;
        if let Some(r) = reverts {
            t.execute("UPDATE file_operations SET state='reverted',updated_at=?2 WHERE id=?1", params![r, now()])?;
            journal(t, &r, "reverted", None)?;
        }
        // Mantém o índice de pesquisa coerente com o disco.
        let dest = out.dest.to_string_lossy();
        t.execute("DELETE FROM file_index WHERE path=?1 AND path<>?2", params![dest, src])?;
        let owner: Option<String> = t.prepare("SELECT id FROM locations WHERE ?1 LIKE replace(replace(path,'%','\\%'),'_','\\_') || '/%' ESCAPE '\\' ORDER BY length(path) DESC LIMIT 1")?.query_map([&dest], |r| r.get(0))?.next().transpose()?;
        match owner {
            Some(l) => t.execute(
                "UPDATE file_index SET path=?2,parent=?3,name=?4,location_id=?5,dev=?6,ino=?7,category_id=COALESCE(?8,category_id) WHERE path=?1",
                params![src, dest, out.dest.parent().unwrap_or(&out.dest).to_string_lossy(), out.dest.file_name().unwrap_or_default().to_string_lossy(), l, out.identity.dev as i64, out.identity.ino as i64, cat],
            )?,
            None => t.execute("DELETE FROM file_index WHERE path=?1", [&src])?,
        };
        Ok(())
    })
}

pub(crate) struct Totals {
    pub moved: i64,
    pub errors: i64,
    pub renamed: i64,
    pub failures: Vec<(String, String, AppError)>,
    pub stopped: Option<AppError>,
}

/// Cria a sessão, regista todas as intenções e executa. Usada pela organização e pelo undo.
#[allow(clippy::too_many_arguments)]
pub(crate) fn run_jobs(
    e: &Engine,
    session: &str,
    kind: &str,
    loc: Option<&Location>,
    name: &str,
    jobs: &[Job],
    analyzed: i64,
    skipped: i64,
    recheck: &dyn Fn(&Job) -> Result<()>,
    tick: &dyn Fn(usize) -> Result<()>,
    copied: &dyn Fn(u64, u64) -> Result<()>,
) -> Result<Totals> {
    let start = Instant::now();
    let version = e.rules_version()?;
    let config = serde_json::json!({ "organization": e.settings().organization, "location": loc.map(|l| &l.settings) }).to_string();
    let ids: Vec<String> = jobs.iter().map(|_| new_id()).collect();
    // Este commit inclui a barreira de disco completa do macOS: é a referência para a recuperação.
    e.db.lock().execute_batch("PRAGMA fullfsync=ON")?;
    let r = e.db.tx(|t| {
        t.execute("INSERT INTO organization_sessions(id,kind,location_id,location_name,started_at,state,analyzed,skipped,rules_version,config) VALUES (?1,?2,?3,?4,?5,'running',?6,?7,?8,?9)", params![session, kind, loc.map(|l| &l.id), name, now(), analyzed, skipped, version, config])?;
        let mut q = t.prepare("INSERT INTO file_operations(id,session_id,seq,source_root,dest_root,source_path,dest_path,original_name,final_name,size,dev,ino,mtime_ns,category_id,confidence,source,rule_id,created_at,updated_at,state,reverts_op_id) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18,?18,'planned',?19)")?;
        for (i, (j, id)) in jobs.iter().zip(&ids).enumerate() {
            q.execute(params![
                id, session, i as i64, j.source_root.to_string_lossy(), j.dest_root.to_string_lossy(), j.source.to_string_lossy(), j.dest_dir.join(&j.name).to_string_lossy(), j.source.file_name().unwrap_or_default().to_string_lossy(), j.name,
                j.identity.size as i64, j.identity.dev as i64, j.identity.ino as i64, j.identity.mtime_ns, j.category, j.confidence, j.origin, j.rule_id, now(), j.reverts
            ])?;
        }
        Ok(())
    });
    e.db.lock().execute_batch("PRAGMA fullfsync=OFF")?;
    r?;
    let mut tot = Totals { moved: 0, errors: 0, renamed: 0, failures: vec![], stopped: None };
    for (i, (j, id)) in jobs.iter().zip(&ids).enumerate() {
        if let Err(x) = tick(i) {
            for id in &ids[i..] {
                set_state(e, id, "cancelled", None)?;
            }
            tot.stopped = Some(x);
            break;
        }
        let hooks = OpHooks { engine: e, op: id, category: j.category.as_deref(), copied };
        let req = MoveRequest {
            source_root: j.source_root.clone(),
            source: j.source.clone(),
            dest_root: j.dest_root.clone(),
            dest_dir: j.dest_dir.clone(),
            name: j.name.clone(),
            expected: j.identity,
            force_copy: false,
        };
        e.watch.suppress(&j.source);
        match recheck(j).and_then(|()| e.platform.move_file(&req, &hooks)) {
            Ok(out) => {
                e.watch.suppress(&out.dest);
                complete(e, id, &out)?;
                // O ficheiro já foi movido e registado: uma falha aqui não pode interromper o resto.
                if let Err(x) = e.watch_placed(&out.dest) {
                    tracing::warn!(code = %x.code, "ponto de partida da monitorização não atualizado");
                }
                tot.moved += 1;
                tot.renamed += i64::from(out.renamed);
            }
            // Cancelada a meio de uma cópia: a origem está intacta e o temporário já foi removido.
            Err(x) if x.is("cancelled") => {
                for id in &ids[i..] {
                    set_state(e, id, "cancelled", None)?;
                }
                tot.stopped = Some(x);
                break;
            }
            // Falha abrupta: o journal fica como está para ser reconciliado no próximo arranque.
            Err(x) if x.is("interrupted") => {
                tot.stopped = Some(x);
                break;
            }
            Err(x) => {
                tracing::warn!(op = %id, code = %x.code, "operação não concluída");
                // Destino concluído mas origem mantida: precisa de decisão do utilizador.
                let both = j.source.symlink_metadata().is_ok()
                    && e.db.lock().query_row("SELECT temp_path IS NOT NULL AND dest_path<>'' FROM file_operations WHERE id=?1", [id], |r| r.get::<_, bool>(0))?
                    && dest_exists(e, id)?;
                set_state(e, id, if both || x.is("move_unconfirmed") { "recoveryRequired" } else { "failed" }, Some(&x))?;
                tot.errors += 1;
                tot.failures.push((id.clone(), j.name.clone(), x));
            }
        }
    }
    if !tot.stopped.as_ref().is_some_and(|x| x.is("interrupted")) {
        let state = if tot.stopped.is_some() {
            "cancelled"
        } else if tot.errors == 0 {
            "completed"
        } else if tot.moved == 0 {
            "failed"
        } else {
            "partial"
        };
        e.db.lock().execute(
            "UPDATE organization_sessions SET state=?2,finished_at=?3,moved=?4,errors=?5,duration_ms=?6 WHERE id=?1",
            params![session, state, now(), tot.moved, tot.errors, start.elapsed().as_millis() as i64],
        )?;
    }
    for x in ["sessions", "files", "locations", "recovery"] {
        e.changed(x);
    }
    Ok(tot)
}
/// O destino registado foi colocado por esta operação (o nome só é ocupado depois de a cópia estar verificada).
fn dest_exists(e: &Engine, id: &str) -> Result<bool> {
    let (dest, temp): (String, String) = e.db.lock().query_row("SELECT dest_path,temp_path FROM file_operations WHERE id=?1", [id], |r| Ok((r.get(0)?, r.get(1)?)))?;
    let state: i64 = e.db.lock().query_row("SELECT COUNT(*) FROM operation_journal WHERE operation_id=?1 AND state='verifying'", [id], |r| r.get(0))?;
    Ok(state > 0 && dest != temp && Path::new(&dest).symlink_metadata().is_ok() && Path::new(&temp).symlink_metadata().is_err())
}

/// Revalida um ficheiro imediatamente antes de o mover, com as definições atuais.
fn recheck(e: &Engine, l: &Location, guard: &Guard, dest_ok: &dyn Fn(&Path) -> bool, j: &Job) -> Result<()> {
    let m = e.platform.metadata(&j.source)?;
    if m.identity() != j.identity {
        return Err(AppError::new("file_changed", "o ficheiro mudou desde a análise"));
    }
    if let Some(r) = guard.check_file(&j.source, &m) {
        return Err(AppError::new("location_protected", r.code));
    }
    // As pastas acima do ficheiro e as do destino também podem ter passado a estar protegidas.
    for d in j.source.ancestors().skip(1).take_while(|d| *d != j.source_root) {
        if let Some(r) = guard.check_dir(d, &e.platform.metadata(d)?).filter(|r| r.code != "profile" || !e.is_managed(d)) {
            return Err(AppError::new("location_protected", r.code));
        }
    }
    if let Some(r) = e.dest_blocked(guard, &j.dest_root, &j.dest_dir) {
        return Err(AppError::new("location_protected", r.code));
    }
    if e.platform.in_use(&j.source) == Some(true) {
        return Err(AppError::code("file_in_use"));
    }
    if j.dest_root != Path::new(&l.path) && !dest_ok(&j.dest_root) {
        return Err(AppError::code("destination_unavailable"));
    }
    Ok(())
}

pub(super) fn run_plan(c: &TaskCtx, l: &Location, p: &StoredPlan, kind: &str) -> Result<()> {
    let e = &c.engine;
    let guard = e.guard(l)?;
    let dests: Vec<_> = e.destinations()?.into_iter().filter(|d| d.exists && !d.unconfirmed).map(|d| std::path::PathBuf::from(d.path)).collect();
    let dest_ok = |r: &Path| dests.iter().any(|d| d == r) && Guard::check_root(&*e.platform, &e.app_dirs(), r).is_ok();
    let mut jobs: Vec<(u64, Job)> = p.jobs.iter().map(|(i, j)| (*i, j.clone())).collect();
    jobs.sort_by_key(|x| x.0);
    let jobs: Vec<Job> = jobs.into_iter().map(|x| x.1).collect();
    let session = new_id();
    c.result(&session);
    c.stage("moving", Some(jobs.len() as u64));
    let sum = &p.plan.summary;
    let copying = Cell::new(false);
    let copied = |done: u64, total: u64| {
        // Uma cópia grande tem progresso próprio, em megabytes.
        if total >= LARGE_COPY {
            if !copying.replace(true) {
                c.stage("copying", Some(total >> 20));
            }
            c.progress(done >> 20);
        }
        c.checkpoint()
    };
    let t = run_jobs(
        e,
        &session,
        kind,
        Some(l),
        &l.name,
        &jobs,
        sum.total as i64,
        (sum.total - sum.to_move) as i64,
        &|j| recheck(e, l, &guard, &dest_ok, j),
        &|i| {
            if copying.replace(false) {
                c.stage("moving", Some(jobs.len() as u64));
            }
            c.progress(i as u64);
            c.checkpoint()?;
            // Regras, exclusões, perfis ou extensões alterados depois da análise invalidam o que falta do plano.
            if e.fingerprint(&l.id)? == p.fingerprint { Ok(()) } else { Err(AppError::code("plan_expired")) }
        },
        &copied,
    )?;
    if copying.get() {
        c.stage("moving", Some(jobs.len() as u64));
    }
    for _ in 0..t.errors {
        c.add_error();
    }
    e.db.tx(|db| {
        db.execute("UPDATE locations SET last_organized_at=?2 WHERE id=?1", params![l.id, now()])?;
        db.execute("UPDATE rules SET last_run_at=?2, affected_count=affected_count+(SELECT COUNT(*) FROM file_operations o WHERE o.session_id=?1 AND o.rule_id=rules.id AND o.state='completed') WHERE id IN (SELECT rule_id FROM file_operations WHERE session_id=?1 AND state='completed')", params![session, now()])?;
        Ok(())
    })?;
    e.changed("rules");
    c.progress(jobs.len() as u64);
    if let Some(x) = t.stopped {
        return Err(x);
    }
    if l.settings.notifications {
        let (k, sev) = if t.errors > 0 { ("organize_partial", "warning") } else { ("organize_done", "success") };
        let params = [("location", l.name.clone()), ("moved", t.moved.to_string()), ("skipped", sum.skipped.to_string()), ("errors", t.errors.to_string())];
        if t.moved + t.errors > 0 || kind != "automatic" {
            e.notify(k, sev, &params, Some(&l.id), Some("/history"));
        }
        if t.renamed > 0 {
            e.notify("conflict_resolved", "info", &[("location", l.name.clone()), ("conflicts", t.renamed.to_string())], Some(&l.id), Some("/history"));
        }
    }
    Ok(())
}
