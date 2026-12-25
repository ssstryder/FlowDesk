use super::destination::{Resolver, Target, top_level_names};
use super::{Job, StoredPlan, summarize};
use crate::ai::Candidate;
use crate::classifier::categories::{self, UNKNOWN};
use crate::classifier::{Classification, content::Extracted};
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::filesystem::names;
use crate::platform::{FileKind, FsMeta};
use crate::rules::{self, Facts};
use crate::safety::Guard;
use crate::tasks::TaskCtx;
use rusqlite::params;
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime};

#[derive(Debug, Clone, Default)]
pub struct Options {
    /// Limita aos ficheiros indicados (eventos do monitor).
    pub only: Option<HashSet<PathBuf>>,
    pub automatic: bool,
    pub unknown_only: bool,
    pub stability_secs: u64,
    pub limit: Option<usize>,
}

struct Found {
    path: PathBuf,
    meta: FsMeta,
    blocked: Option<Reason>,
}
struct Work {
    path: PathBuf,
    meta: FsMeta,
    class: Classification,
    extracted: Option<Extracted>,
    facts: Facts,
    decision: Decision,
    ai_ok: bool,
}
#[derive(Default, Clone)]
struct Decision {
    folder: Option<(String, String)>,
    date: Option<String>,
    rule: Option<(String, String)>,
}

fn utc(t: Option<SystemTime>) -> Option<chrono::DateTime<chrono::Utc>> {
    t.map(Into::into)
}

/// Percorre a pasta até `depth`, sem seguir symlinks nem entrar em pastas protegidas.
fn discover(c: &TaskCtx, guard: &Guard, base: &Path, depth: usize, skip: &dyn Fn(&Path) -> bool, only: Option<&HashSet<PathBuf>>) -> Result<Vec<Found>> {
    let mut out = vec![];
    let mut stack = vec![(base.to_path_buf(), 1usize)];
    while let Some((dir, level)) = stack.pop() {
        c.checkpoint()?;
        let rd = match std::fs::read_dir(&dir) {
            Ok(r) => r,
            Err(e) if dir == base => return Err(e.into()),
            Err(_) => {
                c.add_error();
                continue;
            }
        };
        for entry in rd.flatten() {
            let path = entry.path();
            // Um ficheiro pode desaparecer entre a listagem e a leitura: não é um erro.
            let Ok(meta) = guard.platform.metadata(&path) else { continue };
            if meta.kind == FileKind::Dir {
                let blocked = guard.check_dir(&path, &meta);
                if blocked.is_some() {
                    if only.is_none() {
                        out.push(Found { path, meta, blocked });
                    }
                } else if level < depth && !skip(&path) {
                    stack.push((path, level + 1));
                }
                continue;
            }
            if only.is_some_and(|o| !o.contains(&path)) {
                continue;
            }
            let blocked = guard.check_file(&path, &meta);
            out.push(Found { path, meta, blocked });
        }
        c.progress(out.len() as u64);
    }
    out.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(out)
}

/// Este ficheiro foi devolvido a este sítio (undo ou à mão) depois de a FlowDesk o ter movido.
fn was_returned(e: &Engine, path: &Path, m: &FsMeta) -> Result<bool> {
    Ok(e.db.lock().query_row(
        "SELECT EXISTS(SELECT 1 FROM file_operations WHERE source_path=?1 AND ino=?2 AND (dev=?3 OR (size=?4 AND mtime_ns=?5)) AND state IN ('completed','reverted') AND reverts_op_id IS NULL)",
        params![path.to_string_lossy(), m.ino as i64, m.dev as i64, m.size as i64, m.mtime_ns],
        |r| r.get(0),
    )?)
}

fn item(id: u64, f: &Path, size: u64, status: &str, reason: Reason) -> PlanItem {
    PlanItem {
        id,
        source_path: f.to_string_lossy().into(),
        name: f.file_name().unwrap_or_default().to_string_lossy().into(),
        size,
        status: status.into(),
        dest_path: None,
        category_id: None,
        confidence: None,
        source: None,
        reason,
        rule_id: None,
        renamed: false,
        low_confidence: false,
        unknown: false,
    }
}

/// Pastas de organização da própria FlowDesk, em que a análise não volta a entrar.
pub(crate) fn own_folders(e: &Engine, root: &Path) -> Result<impl Fn(&Path) -> bool + use<>> {
    let top = top_level_names(&e.categories()?);
    let managed: HashSet<PathBuf> = {
        let db = e.db.lock();
        let mut q = db.prepare("SELECT path FROM managed_folders")?;
        q.query_map([], |r| r.get::<_, String>(0).map(PathBuf::from))?.collect::<rusqlite::Result<_>>()?
    };
    let root = root.to_path_buf();
    Ok(move |p: &Path| managed.contains(p) || (p.parent() == Some(&root) && top.contains(&names::fold_loose(&p.file_name().unwrap_or_default().to_string_lossy()))))
}

pub fn build(c: &TaskCtx, loc: &Location, o: &Options) -> Result<StoredPlan> {
    let e = &c.engine;
    let s = e.settings();
    c.stage("validating", None);
    let fingerprint = e.fingerprint(&loc.id)?;
    let guard = e.guard(loc)?;
    let mut res = Resolver::new(e, loc)?;
    let compiled = rules::compile_all(e.rules()?, &loc.id)?;
    let classifier = e.classifier()?;
    let root = PathBuf::from(&loc.path);
    let (source_root, base, depth) = if o.unknown_only {
        let Some(t) = res.unknown_dir() else { return err("not_found", "não há ficheiros por organizar") };
        (t.root, t.dir, 1)
    } else {
        (root.clone(), root.clone(), loc.settings.scan_depth)
    };

    c.stage("scanning", None);
    let skip = own_folders(e, &root)?;
    let found = discover(c, &guard, &base, depth, &skip, o.only.as_ref())?;

    c.stage("classifying", Some(found.len() as u64));
    let mut items = vec![];
    let mut work: Vec<Work> = vec![];
    let mut moving = 0;
    let stable = Duration::from_secs(if o.automatic { o.stability_secs.max(2) } else { 2 });
    for (n, f) in found.into_iter().enumerate() {
        c.checkpoint()?;
        c.progress(n as u64);
        let mut done = |status: &str, r: Reason| items.push(item(0, &f.path, f.meta.size, status, r));
        if let Some(r) = f.blocked {
            done("protected", r);
            continue;
        }
        let name = f.path.file_name().unwrap_or_default().to_string_lossy().into_owned();
        let ext = names::extension(&name);
        if let Some(m) = classifier.mappings.get(&ext) {
            if m.protected {
                done("protected", Reason::new("extension_protected"));
                continue;
            }
            if m.ignored {
                done("skipped", Reason::new("extension_ignored"));
                continue;
            }
        }
        if !e.settled(&f.path, &f.meta, stable) {
            done("skipped", Reason::new("unstable"));
            continue;
        }
        if o.automatic && was_returned(e, &f.path, &f.meta)? {
            done("skipped", Reason::new("previously_undone"));
            continue;
        }
        if e.platform.in_use(&f.path) == Some(true) {
            done("skipped", Reason::new("in_use"));
            continue;
        }
        if std::fs::File::open(&f.path).is_err() {
            done("skipped", Reason::new("no_permission"));
            continue;
        }
        let (mut class, extracted) = classifier.classify(&f.path, f.meta.size);
        if let Some(m) = classifier.mappings.get(&ext).filter(|_| class.source == "extension") {
            class.category.clone_from(&m.category);
        }
        let facts = Facts {
            path: f.path.to_string_lossy().into(),
            mime: categories::mime(&ext),
            size: f.meta.size,
            created: utc(f.meta.created),
            modified: utc(f.meta.modified),
            category: Some(class.category.clone()),
            confidence: Some(class.confidence),
            metadata: extracted.as_ref().map(|x| x.meta.clone()).unwrap_or_default(),
            name,
        };
        let hits: Vec<_> = compiled.iter().filter(|r| r.matches(&facts)).collect();
        // Proteger e ignorar prevalecem sobre qualquer regra de organização.
        if let Some(r) = hits.iter().find(|r| rules::is_protective(&r.rule)) {
            let protect = r.rule.actions.contains(&Action::Protect);
            let mut it = item(
                0,
                &f.path,
                f.meta.size,
                if protect { "protected" } else { "skipped" },
                Reason::with(if protect { "rule_protect" } else { "rule_ignore" }, "rule", &r.rule.name),
            );
            it.rule_id = Some(r.rule.id.clone());
            items.push(it);
            continue;
        }
        if guard.protects_category(&class.category) {
            done("protected", Reason::with("profile", "value", &class.category));
            continue;
        }
        let mut d = Decision::default();
        let ai_ok = !hits.iter().any(|r| r.rule.actions.contains(&Action::ExcludeAi));
        // Decide a primeira regra, por prioridade, que tenha uma ação de organização.
        if let Some(r) = hits.iter().find(|r| r.rule.actions.iter().any(|a| !matches!(a, Action::ExcludeAi))) {
            for a in &r.rule.actions {
                match a {
                    Action::MoveToCategory { category_id } | Action::AssignCategory { category_id } => {
                        class = Classification { category: category_id.clone(), confidence: 1.0, source: "rule", reason: Reason::with("rule_match", "rule", &r.rule.name) };
                        d.rule = Some((r.rule.id.clone(), r.rule.name.clone()));
                    }
                    Action::MoveToFolder { destination_id, subfolder } => {
                        d.folder = Some((destination_id.clone(), subfolder.clone()));
                        d.rule = Some((r.rule.id.clone(), r.rule.name.clone()));
                    }
                    Action::GroupByDate { by } => {
                        d.date = Some(by.clone());
                        d.rule = Some((r.rule.id.clone(), r.rule.name.clone()));
                    }
                    _ => {}
                }
            }
        }
        let w = Work { path: f.path, meta: f.meta, class, extracted, facts, decision: d, ai_ok };
        // O limite é de ficheiros a mover: os que ficam onde estão não podem tapar os seguintes em todas as execuções.
        moving += usize::from(o.limit.is_some() && moves(e, &guard, &mut res, &w));
        work.push(w);
        if o.limit.is_some_and(|l| moving >= l) {
            break;
        }
    }

    // Gemini: só para o que o motor local não resolveu com confiança suficiente.
    let wants_ai = |w: &Work| w.ai_ok && w.class.source != "rule" && w.decision.folder.is_none() && w.class.confidence < s.ai.confidence_threshold;
    let candidates: Vec<Candidate> = work
        .iter()
        .filter(|w| wants_ai(w))
        .map(|w| Candidate {
            path: w.path.clone(),
            name: w.facts.name.clone(),
            size: w.meta.size,
            modified: w.facts.modified.map(fmt_time),
            local_category: w.class.category.clone(),
            extracted: w.extracted.clone(),
            identity: w.meta.identity(),
        })
        .collect();
    let ai_candidates = candidates.len();
    let mut ai_requests = 0;
    if s.ai.enabled && s.ai.privacy_level > 0 && loc.settings.ai_allowed && !candidates.is_empty() {
        c.stage("ai", Some(candidates.len() as u64));
        let (found, n, problem) = e.ai.classify(e, &loc.id, &fingerprint, candidates, o.limit, &|| c.checkpoint(), &|n| c.progress(n as u64))?;
        ai_requests = n;
        for w in &mut work {
            if let Some(v) = found.get(&w.path).filter(|v| v.confidence >= s.organization.confidence_threshold && v.confidence > w.class.confidence) {
                w.class = Classification { category: v.category.clone(), confidence: v.confidence, source: "ai", reason: Reason::with("ai", "reason", &v.reason) };
            }
        }
        if let Some(x) = problem.filter(|x| !x.is("ai_no_key") && !x.is("ai_disabled")) {
            let kind = if x.is("ai_rate_limited") { "ai_limit" } else { "ai_connection" };
            e.notify(kind, "warning", &[("reason", x.code)], Some(&loc.id), Some("/ai"));
        }
    }

    // A Gemini também não contorna as categorias protegidas pelo perfil.
    work.retain(|w| {
        let blocked = w.class.source == "ai" && guard.protects_category(&w.class.category);
        if blocked {
            items.push(item(0, &w.path, w.meta.size, "protected", Reason::with("profile", "value", &w.class.category)));
        }
        !blocked
    });

    c.stage("planning", Some(work.len() as u64));
    let mut expected: HashMap<String, usize> = HashMap::new();
    for w in &work {
        *expected.entry(w.class.category.clone()).or_default() += 1;
    }
    let mut jobs = HashMap::new();
    let mut modified = HashMap::new();
    for (i, it) in items.iter_mut().enumerate() {
        it.id = i as u64 + 1;
    }
    for (n, mut w) in work.into_iter().enumerate() {
        c.progress(n as u64);
        // Com a Gemini podem ser mais do que o previsto; os restantes ficam para a execução seguinte.
        if o.limit.is_some_and(|l| jobs.len() >= l) {
            break;
        }
        let id = items.len() as u64 + 1;
        let mut it = item(id, &w.path, w.meta.size, "move", Reason::default());
        let low = w.decision.folder.is_none() && w.class.confidence < s.organization.confidence_threshold;
        it.low_confidence = low && w.class.category != UNKNOWN;
        if low {
            if w.class.category != UNKNOWN {
                w.class.reason = Reason::new("low_confidence");
            }
            w.class.category = UNKNOWN.into();
            w.class.source = "fallback";
        }
        it.unknown = w.class.category == UNKNOWN && w.decision.folder.is_none();
        it.category_id = Some(w.class.category.clone());
        it.confidence = Some(w.class.confidence);
        it.source = Some(if w.decision.folder.is_some() { "rule" } else { w.class.source }.into());
        it.reason = w.class.reason.clone();
        if let Some((rid, name)) = &w.decision.rule {
            it.rule_id = Some(rid.clone());
            it.reason = Reason::with("rule_match", "rule", name);
        }
        modified.insert(id, w.facts.modified);
        if it.unknown && s.organization.unknown_behavior == "leave" {
            it.status = "skipped".into();
            it.reason = Reason::new("unknown_left");
            items.push(it);
            continue;
        }
        let target = match &w.decision.folder {
            Some((d, sub)) => res.folder(d, sub, w.decision.date.as_deref(), w.facts.modified),
            None => res.category(&w.class.category, w.decision.date.as_deref(), w.facts.modified, expected.get(&w.class.category).copied().unwrap_or(1)),
        };
        assign(e, &guard, &mut res, &mut it, &mut jobs, target, Base { source_root: &source_root, path: &w.path, meta: w.meta.identity() });
        items.push(it);
    }

    let mut plan = Plan {
        id: new_id(),
        location_id: loc.id.clone(),
        created_at: now(),
        items,
        folders_to_create: res.folders.iter().map(|p| p.to_string_lossy().into()).collect(),
        summary: Default::default(),
        ai_requests,
        ai_candidates,
        estimated_ms: None,
    };
    summarize(&mut plan);
    // Estimativa baseada apenas em sessões reais anteriores.
    let (ms, moved): (i64, i64) =
        e.db.lock().query_row("SELECT COALESCE(SUM(duration_ms),0),COALESCE(SUM(moved),0) FROM organization_sessions WHERE state='completed' AND kind<>'undo'", [], |r| {
            Ok((r.get(0)?, r.get(1)?))
        })?;
    if moved >= 5 {
        plan.estimated_ms = Some(ms as u64 * plan.summary.to_move as u64 / moved as u64);
    }
    Ok(StoredPlan { plan, jobs, modified, fingerprint })
}

/// Previsão, só com o motor local, de que este ficheiro vai mesmo sair de onde está.
fn moves(e: &Engine, guard: &Guard, res: &mut Resolver, w: &Work) -> bool {
    let o = e.settings().organization;
    let date = w.decision.date.as_deref();
    let target = match &w.decision.folder {
        Some((d, sub)) => res.folder(d, sub, date, w.facts.modified),
        None => {
            let known = w.class.confidence >= o.confidence_threshold && w.class.category != UNKNOWN;
            if !known && o.unknown_behavior == "leave" {
                return false;
            }
            res.category(if known { &w.class.category } else { UNKNOWN }, date, w.facts.modified, 1)
        }
    };
    target.is_ok_and(|t| w.path.parent() != Some(&t.dir) && e.dest_blocked(guard, &t.root, &t.dir).is_none())
}

struct Base<'a> {
    source_root: &'a Path,
    path: &'a Path,
    meta: crate::platform::Identity,
}
/// Preenche o destino do item e cria a movimentação correspondente.
fn assign(e: &Engine, guard: &Guard, res: &mut Resolver, it: &mut PlanItem, jobs: &mut HashMap<u64, Job>, target: Result<Target>, b: Base) {
    match target {
        Err(_) => {
            it.status = "skipped".into();
            it.reason = Reason::new("destination_unavailable");
        }
        Ok(t) if b.path.parent() == Some(&t.dir) => {
            it.status = "organized".into();
            it.reason = Reason::new("already_organized");
        }
        Ok(t) if e.dest_blocked(guard, &t.root, &t.dir).is_some() => {
            it.status = "skipped".into();
            it.reason = Reason::new("destination_protected");
        }
        Ok(t) => {
            res.note_folder(&t.root, &t.dir);
            let (name, renamed) = res.reserve(&t.dir, &it.name);
            it.status = "move".into();
            it.dest_path = Some(t.dir.join(&name).to_string_lossy().into());
            it.renamed = renamed;
            // O nome base é o original: a numeração definitiva é decidida no momento da movimentação.
            jobs.insert(
                it.id,
                Job {
                    source_root: b.source_root.into(),
                    source: b.path.into(),
                    dest_root: t.root,
                    dest_dir: t.dir,
                    name: it.name.clone(),
                    identity: b.meta,
                    category: it.category_id.clone(),
                    confidence: it.confidence,
                    origin: it.source.clone(),
                    rule_id: it.rule_id.clone(),
                    reverts: None,
                },
            );
        }
    }
}

pub(super) fn reassign(e: &Engine, l: &Location, p: &mut StoredPlan, id: u64, category: &str) -> Result<()> {
    let it = p.plan.items.iter_mut().find(|i| i.id == id).ok_or_else(|| AppError::code("not_found"))?;
    if it.status == "protected" || !p.modified.contains_key(&id) {
        return err("location_protected", "item protegido");
    }
    let path = PathBuf::from(&it.source_path);
    let old = p.jobs.remove(&id);
    let (source_root, meta) = match old {
        Some(j) => (j.source_root, j.identity),
        None => (PathBuf::from(&l.path), e.platform.metadata(&path)?.identity()),
    };
    it.category_id = Some(category.into());
    it.confidence = Some(1.0);
    it.source = Some("manual".into());
    it.reason = Reason::new("manual");
    it.rule_id = None;
    it.low_confidence = false;
    it.unknown = category == UNKNOWN;
    it.renamed = false;
    it.dest_path = None;
    let mut res = Resolver::new(e, l)?;
    for j in p.jobs.values() {
        res.note_folder(&j.dest_root, &j.dest_dir);
        res.reserve(&j.dest_dir, &j.name);
    }
    let t = res.category(category, None, p.modified[&id], usize::MAX);
    assign(e, &e.guard(l)?, &mut res, it, &mut p.jobs, t, Base { source_root: &source_root, path: &path, meta });
    p.plan.folders_to_create = res.folders.iter().map(|f| f.to_string_lossy().into()).collect();
    summarize(&mut p.plan);
    Ok(())
}
