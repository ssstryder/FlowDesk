//! Histórico, undo e reconciliação após falhas.
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::filesystem::hashing;
use crate::filesystem::mover::MoveOutcome;
use crate::organizer::Job;
use crate::organizer::execute::{complete, run_jobs, set_state};
use crate::platform::{FileKind, Identity};
use crate::safety::Guard;
use rusqlite::{Row, params, types::Value};
use std::path::{Path, PathBuf};

const OP_COLS: &str = "o.id,o.session_id,o.source_path,o.dest_path,o.original_name,o.final_name,o.size,o.hash,o.category_id,o.confidence,o.source,o.rule_id,o.created_at,o.state,o.error,o.reverts_op_id";
const SESSION_SQL: &str = "SELECT s.id,s.kind,s.location_id,s.location_name,s.started_at,s.finished_at,s.state,s.analyzed,s.moved,s.skipped,s.errors,s.duration_ms,s.rules_version,
 (SELECT COUNT(*) FROM file_operations o WHERE o.session_id=s.id AND o.state='completed' AND o.reverts_op_id IS NULL) FROM organization_sessions s";

pub(crate) fn op_row(r: &Row) -> rusqlite::Result<Operation> {
    Ok(Operation {
        id: r.get(0)?,
        session_id: r.get(1)?,
        source_path: r.get(2)?,
        dest_path: r.get(3)?,
        original_name: r.get(4)?,
        final_name: r.get(5)?,
        size: r.get(6)?,
        hash: r.get(7)?,
        category_id: r.get(8)?,
        confidence: r.get(9)?,
        source: r.get(10)?,
        rule_id: r.get(11)?,
        created_at: r.get(12)?,
        state: r.get(13)?,
        error: r.get::<_, Option<String>>(14)?.and_then(|s| serde_json::from_str(&s).ok()),
        reverts_op_id: r.get(15)?,
    })
}
pub(crate) fn session_row(r: &Row) -> rusqlite::Result<Session> {
    Ok(Session {
        id: r.get(0)?,
        kind: r.get(1)?,
        location_id: r.get(2)?,
        location_name: r.get(3)?,
        started_at: r.get(4)?,
        finished_at: r.get(5)?,
        state: r.get(6)?,
        analyzed: r.get(7)?,
        moved: r.get(8)?,
        skipped: r.get(9)?,
        errors: r.get(10)?,
        duration_ms: r.get(11)?,
        rules_version: r.get(12)?,
        undoable: r.get(13)?,
    })
}
/// Escapa os caracteres especiais de LIKE.
pub(crate) fn like(s: &str) -> String {
    format!("%{}%", s.replace('\\', "\\\\").replace('%', "\\%").replace('_', "\\_"))
}

/// Dados internos de uma operação, necessários para a reverter ou reconciliar.
struct Raw {
    id: String,
    state: String,
    source_root: PathBuf,
    dest_root: PathBuf,
    source: PathBuf,
    dest: PathBuf,
    temp: Option<PathBuf>,
    original: Identity,
    dest_id: Option<(u64, u64)>,
    hash: Option<String>,
    updated: String,
}
const RAW_SQL: &str = "SELECT id,state,source_root,dest_root,source_path,dest_path,temp_path,dev,ino,size,mtime_ns,dest_dev,dest_ino,hash,updated_at FROM file_operations";
fn raw_row(r: &Row) -> rusqlite::Result<Raw> {
    let p = |i| r.get::<_, String>(i).map(PathBuf::from);
    let n = |i| r.get::<_, i64>(i).map(|v| v as u64);
    Ok(Raw {
        id: r.get(0)?,
        state: r.get(1)?,
        source_root: p(2)?,
        dest_root: p(3)?,
        source: p(4)?,
        dest: p(5)?,
        temp: r.get::<_, Option<String>>(6)?.map(PathBuf::from),
        original: Identity { dev: n(7)?, ino: n(8)?, size: n(9)?, mtime_ns: r.get(10)? },
        dest_id: r.get::<_, Option<i64>>(11)?.zip(r.get::<_, Option<i64>>(12)?).map(|(a, b)| (a as u64, b as u64)),
        hash: r.get(13)?,
        updated: r.get(14)?,
    })
}

impl Engine {
    fn raws(&self, tail: &str, args: impl rusqlite::Params) -> Result<Vec<Raw>> {
        let c = self.db.lock();
        let mut q = c.prepare(&format!("{RAW_SQL} {tail}"))?;
        let v = q.query_map(args, raw_row)?.collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    pub fn sessions(&self, offset: i64, limit: i64) -> Result<Page<Session>> {
        let c = self.db.lock();
        let mut q = c.prepare_cached(&format!("{SESSION_SQL} ORDER BY s.started_at DESC LIMIT ?1 OFFSET ?2"))?;
        let items = q.query_map([limit.clamp(1, 500), offset.max(0)], session_row)?.collect::<rusqlite::Result<_>>()?;
        Ok(Page { items, total: c.query_row("SELECT COUNT(*) FROM organization_sessions", [], |r| r.get(0))? })
    }
    pub(crate) fn sessions_between(&self, from: &str, to: &str) -> Result<Vec<Session>> {
        let c = self.db.lock();
        let mut q = c.prepare(&format!("{SESSION_SQL} WHERE s.started_at>=?1 AND s.started_at<?2 ORDER BY s.started_at"))?;
        let v = q.query_map([from, to], session_row)?.collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    pub fn operations(&self, f: &OperationFilter) -> Result<Page<Operation>> {
        let mut w = vec!["1=1".to_string()];
        let mut a: Vec<Value> = vec![];
        for (col, v) in [("o.session_id", &f.session_id), ("o.state", &f.state)] {
            if let Some(v) = v {
                a.push(v.clone().into());
                w.push(format!("{col}=?{}", a.len()));
            }
        }
        if let Some(v) = &f.category_id {
            a.push(v.clone().into());
            w.push(format!("(o.category_id=?{0} OR o.category_id LIKE ?{0}||'.%')", a.len()));
        }
        if let Some(v) = f.query.as_ref().filter(|q| !q.trim().is_empty()) {
            a.push(like(v.trim()).into());
            w.push(format!("(o.source_path LIKE ?{0} ESCAPE '\\' OR o.dest_path LIKE ?{0} ESCAPE '\\')", a.len()));
        }
        let col = match f.sort.as_deref() {
            Some("name") => "o.original_name COLLATE NOCASE",
            Some("size") => "o.size",
            _ => "o.created_at",
        };
        let dir = if f.desc.unwrap_or(true) { "DESC" } else { "ASC" };
        let w = w.join(" AND ");
        let c = self.db.lock();
        let total = c.query_row(&format!("SELECT COUNT(*) FROM file_operations o WHERE {w}"), rusqlite::params_from_iter(&a), |r| r.get(0))?;
        let mut q =
            c.prepare(&format!("SELECT {OP_COLS} FROM file_operations o WHERE {w} ORDER BY {col} {dir}, o.seq LIMIT {} OFFSET {}", f.limit.clamp(1, 100_000), f.offset.max(0)))?;
        let items = q.query_map(rusqlite::params_from_iter(&a), op_row)?.collect::<rusqlite::Result<_>>()?;
        Ok(Page { items, total })
    }

    pub fn undo_last(&self) -> Result<UndoOutcome> {
        let ids: Vec<String> = {
            let c = self.db.lock();
            let mut q = c.prepare("SELECT s.id FROM organization_sessions s WHERE s.kind<>'undo' AND EXISTS(SELECT 1 FROM file_operations o WHERE o.session_id=s.id AND o.state='completed') ORDER BY s.started_at DESC")?;
            q.query_map([], |r| r.get(0))?.collect::<rusqlite::Result<_>>()?
        };
        // Uma sessão cujos ficheiros já não existem não tapa as anteriores.
        let mut skipped = vec![];
        for id in &ids {
            let ops = self.raws("WHERE session_id=?1 AND state='completed'", [id])?;
            let mut o = self.undo_session(id)?;
            // Em qualquer outro caso (disco desligado, ficheiro aberto ou alterado) não se salta para uma sessão que o utilizador não espera.
            let stop = o.skipped.iter().any(|s| !s.error.is("file_missing")) || ops.iter().any(|o| unplugged(&o.source_root) || unplugged(&o.dest_root));
            skipped.append(&mut o.skipped);
            if o.reverted > 0 || stop {
                return Ok(UndoOutcome { skipped, ..o });
            }
        }
        if ids.is_empty() { err("not_found", "nada para desfazer") } else { Ok(UndoOutcome { reverted: 0, skipped, session_id: None }) }
    }
    pub fn undo_session(&self, id: &str) -> Result<UndoOutcome> {
        // Ordem inversa: movimentações encadeadas desfazem-se da última para a primeira.
        let ops = self.raws("WHERE session_id=?1 AND state='completed' AND reverts_op_id IS NULL ORDER BY seq DESC", [id])?;
        let out = self.undo(ops)?;
        self.db.lock().execute("UPDATE organization_sessions SET state='reverted' WHERE id=?1 AND EXISTS(SELECT 1 FROM file_operations WHERE session_id=?1 AND state='reverted') AND NOT EXISTS(SELECT 1 FROM file_operations WHERE session_id=?1 AND state='completed')", [id])?;
        self.changed("sessions");
        Ok(out)
    }
    pub fn undo_operation(&self, id: &str) -> Result<UndoOutcome> {
        self.undo(self.raws("WHERE id=?1 AND state='completed' AND reverts_op_id IS NULL", [id])?)
    }

    /// Uma base de dados reposta pode ter sido alterada: as raízes registadas voltam a ser validadas.
    fn check_roots(&self, o: &Raw) -> Result<()> {
        for r in [&o.source_root, &o.dest_root] {
            if let Err(x) = Guard::check_root(&*self.platform, &self.app_dirs(), r) {
                return err("location_protected", x.code);
            }
        }
        Ok(())
    }
    /// Confirma que a operação pode ser revertida com segurança e devolve a movimentação inversa.
    fn undo_job(&self, o: &Raw) -> Result<Job> {
        self.check_roots(o)?;
        let m = self.platform.metadata(&o.dest)?;
        if m.kind != FileKind::File {
            return err("file_changed", "no destino já não está um ficheiro normal");
        }
        // Sem hash foi um `rename`: o ficheiro intacto mantém inode, tamanho e data, mesmo que o disco tenha sido religado.
        let remounted = o.hash.is_none() && o.dest_id.is_some_and(|(dev, ino)| m.identity().same_file(&Identity { dev, ino, ..o.original }));
        let same = o.dest_id == Some((m.dev, m.ino)) || remounted || (m.size == 0 && o.original.size == 0);
        if !same {
            // Outro ficheiro ocupa o caminho: só avança se o conteúdo for comprovadamente o mesmo.
            let equal = m.size == o.original.size && o.hash.as_ref().is_some_and(|h| hashing::full_path(&o.dest, &mut |_| Ok(())).is_ok_and(|x| x == *h));
            if !equal {
                return err("file_changed", "o ficheiro foi substituído depois da organização");
            }
        }
        let later: bool = self.db.lock().query_row(
            "SELECT EXISTS(SELECT 1 FROM file_operations WHERE source_path=?1 AND ino=?2 AND id<>?3 AND state='completed' AND created_at>=?4 AND reverts_op_id IS NULL)",
            params![o.dest.to_string_lossy(), m.ino as i64, o.id, o.updated],
            |r| r.get(0),
        )?;
        if later {
            return Err(AppError::code("later_operation"));
        }
        if self.platform.in_use(&o.dest) == Some(true) {
            return Err(AppError::code("file_in_use"));
        }
        if !o.source_root.is_dir() {
            return Err(AppError::code("origin_unavailable"));
        }
        let (dir, name) = o.source.parent().zip(o.source.file_name()).ok_or_else(|| AppError::code("path_invalid"))?;
        Ok(Job {
            source_root: o.dest_root.clone(),
            source: o.dest.clone(),
            dest_root: o.source_root.clone(),
            dest_dir: dir.into(),
            name: name.to_string_lossy().into(),
            identity: m.identity(),
            category: None,
            confidence: None,
            origin: None,
            rule_id: None,
            reverts: Some(o.id.clone()),
        })
    }
    fn undo(&self, ops: Vec<Raw>) -> Result<UndoOutcome> {
        if ops.is_empty() {
            return err("not_found", "nada para desfazer");
        }
        let _lock = self.tasks.lock_trees(ops.iter().flat_map(|o| [o.source_root.clone(), o.dest_root.clone()]).collect(), None)?;
        let mut skipped = vec![];
        let mut jobs = vec![];
        for o in &ops {
            match self.undo_job(o) {
                Ok(j) => jobs.push(j),
                Err(error) => skipped.push(UndoSkip { operation_id: o.id.clone(), name: o.dest.file_name().unwrap_or_default().to_string_lossy().into(), error }),
            }
        }
        if jobs.is_empty() {
            return Ok(UndoOutcome { reverted: 0, skipped, session_id: None });
        }
        let session = new_id();
        let name: String =
            self.db
                .lock()
                .query_row("SELECT location_name FROM organization_sessions WHERE id=(SELECT session_id FROM file_operations WHERE id=?1)", [&ops[0].id], |r| r.get(0))?;
        let t = run_jobs(self, &session, "undo", None, &name, &jobs, ops.len() as i64, skipped.len() as i64, &|_| Ok(()), &|_| self.tasks.check_open(), &|_, _| {
            self.tasks.check_open()
        })?;
        if let Some(x) = t.stopped {
            return Err(x);
        }
        skipped.extend(t.failures.into_iter().map(|(operation_id, name, error)| UndoSkip { operation_id, name, error }));
        Ok(UndoOutcome { reverted: t.moved as usize, skipped, session_id: Some(session) })
    }

    // ---- recuperação assistida ----
    /// Volta a avaliar o que ficou à espera: o disco que faltava pode ter regressado.
    pub(crate) fn recheck_recovery(&self) -> Result<()> {
        let mut closed = false;
        for o in self.raws("WHERE state='recoveryRequired'", [])? {
            let Ok(_lock) = self.tasks.lock_trees(vec![o.source_root.clone(), o.dest_root.clone()], None) else { continue };
            // Pode ter sido resolvida entretanto.
            let Some(o) = self.raws("WHERE id=?1 AND state='recoveryRequired'", [&o.id])?.into_iter().next() else { continue };
            if settle(self, &o)? {
                self.db.lock().execute("UPDATE organization_sessions SET moved=(SELECT COUNT(*) FROM file_operations o WHERE o.session_id=organization_sessions.id AND o.state IN ('completed','reverted')) WHERE id=(SELECT session_id FROM file_operations WHERE id=?1)", [&o.id])?;
                close_session(self, &o.id)?;
                closed = true;
            }
        }
        if closed {
            self.changed("recovery");
            self.changed("sessions");
        }
        Ok(())
    }
    pub fn recovery_items(&self) -> Result<Vec<RecoveryItem>> {
        self.recheck_recovery()?;
        let ops: Vec<Operation> = {
            let c = self.db.lock();
            let mut q = c.prepare(&format!("SELECT {OP_COLS} FROM file_operations o WHERE o.state='recoveryRequired' ORDER BY o.updated_at DESC"))?;
            q.query_map([], op_row)?.collect::<rusqlite::Result<_>>()?
        };
        ops.into_iter()
            .map(|operation| {
                let raw = self.raws("WHERE id=?1", [&operation.id])?.remove(0);
                let ex = |p: &Path| p.symlink_metadata().is_ok();
                let (s, d) = (ex(&raw.source), ex(&raw.dest));
                let identical = (s && d).then(|| self.identical(&raw));
                let mut actions = vec![];
                if identical == Some(true) {
                    actions.push("finish".to_string());
                }
                if s && d {
                    actions.push("keepBoth".into());
                }
                actions.push("dismiss".into());
                Ok(RecoveryItem { source_exists: s, dest_exists: d, temp_exists: raw.temp.as_deref().is_some_and(ex), identical, actions, operation })
            })
            .collect()
    }
    fn identical(&self, o: &Raw) -> bool {
        let h = |p: &Path| hashing::full_path(p, &mut |_| Ok(())).ok();
        let same_file = self
            .platform
            .metadata(&o.source)
            .ok()
            .zip(self.platform.metadata(&o.dest).ok())
            .is_none_or(|(a, b)| a.kind != FileKind::File || b.kind != FileKind::File || (a.dev, a.ino) == (b.dev, b.ino));
        !same_file && h(&o.source).is_some_and(|a| Some(a) == h(&o.dest))
    }
    pub fn resolve_recovery(&self, id: &str, action: &str) -> Result<()> {
        let o = self.raws("WHERE id=?1 AND state='recoveryRequired'", [id])?.into_iter().next().ok_or_else(|| AppError::code("not_found"))?;
        let _lock = self.tasks.lock_trees(vec![o.source_root.clone(), o.dest_root.clone()], None)?;
        match action {
            "finish" => {
                self.check_roots(&o)?;
                let src = self.platform.metadata(&o.source)?;
                if !src.identity().same_file(&o.original) || !self.identical(&o) {
                    return err("integrity_failed", "as duas cópias já não são iguais; nada foi removido");
                }
                let dest = self.platform.metadata(&o.dest)?;
                self.platform.remove_verified(&o.source_root, &o.source, src.identity())?;
                complete(self, id, &MoveOutcome { dest: o.dest.clone(), identity: dest.identity(), hash: None, renamed: false })?;
            }
            "keepBoth" | "dismiss" => set_state(self, id, "cancelled", None)?,
            _ => return err("invalid_input", action),
        }
        close_session(self, id)?;
        self.changed("recovery");
        self.changed("sessions");
        Ok(())
    }
}

fn close_session(e: &Engine, op: &str) -> Result<()> {
    e.db.lock().execute("UPDATE organization_sessions SET state='partial' WHERE state='recoveryRequired' AND id=(SELECT session_id FROM file_operations WHERE id=?1) AND NOT EXISTS(SELECT 1 FROM file_operations o WHERE o.session_id=organization_sessions.id AND o.state='recoveryRequired')", [op])?;
    Ok(())
}

/// A pasta está num disco que não está ligado.
fn unplugged(p: &Path) -> bool {
    p.strip_prefix("/Volumes").ok().and_then(|r| r.components().next()).is_some_and(|v| !Path::new("/Volumes").join(v).is_dir())
}
/// Compara uma operação incompleta com o que existe no disco e fecha-a, se for possível tirar uma conclusão.
fn settle(e: &Engine, o: &Raw) -> Result<bool> {
    let undecided = |x: &AppError| -> Result<bool> {
        // Já à espera do utilizador: não há nada de novo a registar.
        if o.state != "recoveryRequired" {
            set_state(e, &o.id, "recoveryRequired", Some(x))?;
        }
        Ok(false)
    };
    // "Não consigo ler" não é o mesmo que "já não existe": um disco desligado pede uma decisão, não uma conclusão.
    let src = match e.platform.metadata(&o.source) {
        Ok(m) => Some(m),
        Err(x) if o.state != "planned" && !(x.is("file_missing") && o.source_root.is_dir()) => return undecided(&x),
        Err(_) => None,
    };
    // Se o destino registado ainda é o temporário, a cópia nunca chegou a ser finalizada.
    let dst = e.platform.metadata(&o.dest).ok().filter(|_| o.temp.as_ref() != Some(&o.dest));
    let src_ok = src.as_ref().is_some_and(|m| m.identity().same_file(&o.original));
    let moved = dst.as_ref().filter(|m| (m.dev, m.ino, m.size) == (o.original.dev, o.original.ino, o.original.size) || m.identity().same_file(&o.original));
    if let Some(m) = moved.filter(|_| src.is_none()) {
        // O rename aconteceu, mas o registo final não.
        complete(e, &o.id, &MoveOutcome { dest: o.dest.clone(), identity: m.identity(), hash: None, renamed: false })?;
        return Ok(true);
    }
    // Com o disco de destino desligado não se sabe o que lá ficou; o temporário também só se remove quando ele voltar.
    if src_ok && o.state == "recoveryRequired" && !o.dest_root.is_dir() {
        return Ok(false);
    }
    if src_ok && (dst.is_none() || o.temp.is_none()) {
        // Nada mudou na origem. Um temporário nosso, incompleto, pode ser descartado.
        if let Some(t) = &o.temp
            && t.file_name().is_some_and(|n| n.to_string_lossy().starts_with(".flowdesk-") && n.to_string_lossy().ends_with(".partial"))
            && let Ok(m) = e.platform.metadata(t)
        {
            let _ = e.platform.remove_verified(&o.dest_root, t, m.identity());
        }
        let x = AppError::new("interrupted", "a aplicação terminou antes de mover o ficheiro");
        set_state(e, &o.id, "cancelled", (o.state != "planned").then_some(&x))?;
        return Ok(true);
    }
    // Entre volumes: a origem só desaparece depois de o destino estar verificado.
    if src.is_none()
        && let Some(m) = dst.filter(|m| m.size == o.original.size && o.temp.as_ref().is_some_and(|t| t.symlink_metadata().is_err()))
    {
        complete(e, &o.id, &MoveOutcome { dest: o.dest.clone(), identity: m.identity(), hash: None, renamed: false })?;
        return Ok(true);
    }
    undecided(&AppError::code("interrupted"))
}

/// No arranque, compara cada operação incompleta com o que existe realmente no disco.
pub(crate) fn reconcile(e: &Engine) -> Result<usize> {
    e.recheck_recovery()?;
    let ops = e.raws("WHERE state IN ('planned','pending','moving','verifying')", [])?;
    if ops.is_empty() {
        e.db.lock().execute("UPDATE organization_sessions SET state='cancelled',finished_at=?1 WHERE state='running'", [now()])?;
        return Ok(0);
    }
    let mut pending = 0;
    for o in &ops {
        if !settle(e, o)? {
            pending += 1;
        }
    }
    e.db.lock().execute(
        "UPDATE organization_sessions SET finished_at=?1, moved=(SELECT COUNT(*) FROM file_operations o WHERE o.session_id=organization_sessions.id AND o.state='completed'),
         state=CASE WHEN EXISTS(SELECT 1 FROM file_operations o WHERE o.session_id=organization_sessions.id AND o.state='recoveryRequired') THEN 'recoveryRequired' ELSE 'partial' END WHERE state='running'",
        [now()],
    )?;
    tracing::info!(total = ops.len(), pending, "operações incompletas reconciliadas");
    if pending > 0 {
        e.notify("recovery_needed", "error", &[("count", pending.to_string())], None, Some("/recovery"));
    }
    Ok(pending)
}
