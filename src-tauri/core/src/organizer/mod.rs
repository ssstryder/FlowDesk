//! Pipeline de organização: descobrir, classificar, planear e executar.
mod destination;
pub mod execute;
mod plan;

use crate::domain::{Location, Plan, PlanItem, Reason};
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::platform::Identity;
use crate::safety::Guard;
use crate::tasks::TaskManager;
pub(crate) use plan::own_folders;
pub use plan::{Options, build};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;

/// Movimentação concreta associada a um item do plano.
#[derive(Debug, Clone)]
pub struct Job {
    pub source_root: PathBuf,
    pub source: PathBuf,
    pub dest_root: PathBuf,
    pub dest_dir: PathBuf,
    pub name: String,
    pub identity: Identity,
    pub category: Option<String>,
    pub confidence: Option<f64>,
    pub origin: Option<String>,
    pub rule_id: Option<String>,
    pub reverts: Option<String>,
}

#[derive(Debug, Clone)]
pub struct StoredPlan {
    pub plan: Plan,
    pub jobs: HashMap<u64, Job>,
    pub modified: HashMap<u64, Option<chrono::DateTime<chrono::Utc>>>,
    pub fingerprint: String,
}

const MAX_PLANS: usize = 10;

fn usable(e: &Engine, id: &str) -> Result<Location> {
    let l = e.location(id)?;
    match l.status.as_str() {
        "ok" if l.enabled => Ok(l),
        "ok" => err("invalid_input", "localização desativada"),
        "denied" => err("permission_denied", l.path),
        "missing" => err("location_missing", l.path),
        _ => err("location_protected", l.status_detail.unwrap_or_default()),
    }
}

impl Engine {
    /// Resume tudo o que decide se um ficheiro pode ser tocado. Se mudar, um plano deixa de ser válido.
    pub(crate) fn fingerprint(&self, location: &str) -> Result<String> {
        let l = self.location(location)?;
        let s = self.settings();
        let mut maps: Vec<_> = self.mappings()?.into_iter().map(|(x, m)| (x, m.category, m.ignored, m.protected, m.local_content, m.ai_allowed)).collect();
        maps.sort();
        let parts = (
            maps,
            &l.enabled,
            &l.settings,
            self.profile(&l.settings.profile_id)?,
            &s.organization,
            self.rules_version()?,
            self.destinations()?.into_iter().map(|d| d.path).collect::<Vec<_>>(),
        );
        Ok(blake3::hash(&serde_json::to_vec(&parts)?).to_hex().to_string())
    }
    pub(crate) fn is_managed(&self, dir: &Path) -> bool {
        self.db.lock().query_row("SELECT EXISTS(SELECT 1 FROM managed_folders WHERE path=?1)", [dir.to_string_lossy()], |r| r.get(0)).unwrap_or(false)
    }
    /// Uma pasta de destino existente pode ser um projeto ou estar excluída: nesse caso nada entra nela.
    pub(crate) fn dest_blocked(&self, guard: &Guard, root: &Path, dir: &Path) -> Option<Reason> {
        dir.ancestors().take_while(|d| *d != root).filter_map(|d| Some((d, self.platform.metadata(d).ok()?))).find_map(|(d, m)| {
            // Outra localização pode ser destino; as pastas criadas pela FlowDesk não são bloqueadas pelo perfil.
            guard.check_dir(d, &m).filter(|r| r.code != "nested_location" && (r.code != "profile" || !self.is_managed(d)))
        })
    }
    pub(crate) fn store_plan(&self, p: StoredPlan) -> Arc<StoredPlan> {
        let p = Arc::new(p);
        let mut l = self.plans.lock();
        l.retain(|x| x.plan.id != p.plan.id);
        l.push_front(p.clone());
        l.truncate(MAX_PLANS);
        p
    }
    pub(crate) fn stored(&self, id: &str) -> Result<Arc<StoredPlan>> {
        self.plans.lock().iter().find(|p| p.plan.id == id).cloned().ok_or_else(|| AppError::code("plan_expired"))
    }
    pub fn plan(&self, id: &str) -> Result<Plan> {
        Ok(self.stored(id)?.plan.clone())
    }

    /// Analisa e apresenta um plano; não altera nada nas localizações.
    pub fn simulate(self: &Arc<Self>, id: &str) -> Result<String> {
        let id = usable(self, id)?.id;
        Ok(TaskManager::spawn(self, "simulate", Some(&id.clone()), move |c| {
            let p = c.engine.store_plan(build(c, &usable(&c.engine, &id)?, &Options::default())?);
            c.result(&p.plan.id);
            Ok(())
        }))
    }
    pub fn organize(self: &Arc<Self>, id: &str) -> Result<String> {
        self.organize_with(id, Options::default(), "manual")
    }
    pub fn reanalyze_unknown(self: &Arc<Self>, id: &str) -> Result<String> {
        self.organize_with(id, Options { unknown_only: true, ..Default::default() }, "manual")
    }
    pub(crate) fn organize_with(self: &Arc<Self>, id: &str, o: Options, kind: &'static str) -> Result<String> {
        let id = usable(self, id)?.id;
        if self.tasks.is_active(&["organize"], Some(&id)) {
            return Err(AppError::code("task_busy"));
        }
        Ok(TaskManager::spawn(self, "organize", Some(&id.clone()), move |c| {
            let l = usable(&c.engine, &id)?;
            let _lock = c.engine.tasks.lock_trees(lock_roots(&c.engine, &l)?, Some(c))?;
            let p = build(c, &l, &o)?;
            // Execuções automáticas sem nada para fazer não poluem o histórico.
            if kind == "automatic" && p.jobs.is_empty() {
                return Ok(());
            }
            execute::run_plan(c, &l, &p, kind)
        }))
    }
    pub fn execute_plan(self: &Arc<Self>, plan_id: &str) -> Result<String> {
        let p = self.stored(plan_id)?;
        let id = usable(self, &p.plan.location_id)?.id;
        if self.fingerprint(&id)? != p.fingerprint {
            return err("plan_expired", "as regras ou proteções mudaram desde a simulação");
        }
        // Um plano só se executa uma vez.
        self.plans.lock().retain(|x| x.plan.id != plan_id);
        Ok(TaskManager::spawn(self, "organize", Some(&id.clone()), move |c| {
            let l = usable(&c.engine, &id)?;
            let _lock = c.engine.tasks.lock_trees(lock_roots(&c.engine, &l)?, Some(c))?;
            execute::run_plan(c, &l, &p, "plan")
        }))
    }
    /// Classificação manual de um item antes de executar o plano.
    pub fn override_plan_item(&self, plan_id: &str, item: u64, category: &str) -> Result<Plan> {
        let mut p = (*self.stored(plan_id)?).clone();
        if !self.categories()?.iter().any(|c| c.id == category) {
            return err("not_found", "categoria");
        }
        let l = usable(self, &p.plan.location_id)?;
        plan::reassign(self, &l, &mut p, item, category)?;
        Ok(self.store_plan(p).plan.clone())
    }
}

/// A localização e todos os destinos externos que ela pode usar.
fn lock_roots(e: &Engine, l: &Location) -> Result<Vec<PathBuf>> {
    let mut v = vec![PathBuf::from(&l.path)];
    let external =
        l.settings.destination_mode != "internal" || e.rules()?.iter().any(|r| r.enabled && r.actions.iter().any(|a| matches!(a, crate::domain::Action::MoveToFolder { .. })));
    if external {
        v.extend(e.destinations()?.into_iter().map(|d| PathBuf::from(d.path)));
    }
    Ok(v)
}

pub(crate) fn summarize(p: &mut Plan) {
    let s = &mut p.summary;
    *s = Default::default();
    let count = |f: &dyn Fn(&PlanItem) -> bool| p.items.iter().filter(|i| f(i)).count();
    s.total = p.items.len();
    s.to_move = count(&|i| i.status == "move");
    s.protected = count(&|i| i.status == "protected");
    s.skipped = count(&|i| i.status == "skipped");
    s.organized = count(&|i| i.status == "organized");
    s.unknown = count(&|i| i.unknown);
    s.low_confidence = count(&|i| i.low_confidence);
    s.conflicts = count(&|i| i.renamed);
    s.bytes = p.items.iter().filter(|i| i.status == "move").map(|i| i.size).sum();
}
