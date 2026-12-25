//! Monitorização por localização: eventos com debounce e estabilidade, horários e reconciliação periódica.
use crate::domain::{Location, now};
use crate::engine::Engine;
use crate::errors::Result;
use crate::organizer::{Options, own_folders};
use chrono::{DateTime, Datelike, Local, NaiveTime, TimeZone, Utc};
use notify::{RecommendedWatcher, RecursiveMode, Watcher};
use parking_lot::Mutex;
use rusqlite::{OptionalExtension, params};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering::SeqCst};
use std::sync::{Arc, Weak};
use std::time::{Duration, Instant};

const SUPPRESS: Duration = Duration::from_secs(30);
/// Os eventos do sistema podem perder-se: volta a verificar tudo com esta frequência.
const RESCAN: Duration = Duration::from_secs(300);
const PAUSED_KEY: &str = "monitoring_paused";
/// Por localização: ficheiros que já estavam na pasta quando a monitorização começou.
const BASELINE_PREFIX: &str = "watch_baseline:";
/// Caminho relativo e data de modificação (ns) de cada ficheiro do ponto de partida. Um caminho terminado em `/` é uma
/// pasta em que a análise não entra: tudo o que lá está conta como já existente.
type Baseline = HashMap<String, i64>;
/// Níveis de pastas que o ponto de partida cobre. Sem esta entrada, só cobre o primeiro.
const DEPTH: &str = "";

struct Watched {
    path: PathBuf,
    depth: usize,
    /// Última verificação completa; `None` pede uma no próximo ciclo.
    rescan: Option<Instant>,
}
#[derive(Default)]
pub struct WatcherState {
    own: Mutex<HashMap<PathBuf, Instant>>,
    pending: Mutex<HashMap<PathBuf, Instant>>,
    watched: Mutex<HashMap<String, Watched>>,
    os: Mutex<Option<RecommendedWatcher>>,
    dirty: AtomicBool,
    stop: AtomicBool,
    /// Última cópia automática falhada, enquanto não houver outra com sucesso.
    pub(crate) backup_failed: Mutex<Option<Instant>>,
}
impl WatcherState {
    pub(crate) fn mark_dirty(&self) {
        self.dirty.store(true, SeqCst);
    }
    /// Ignora durante algum tempo os eventos provocados pela própria FlowDesk.
    pub(crate) fn suppress(&self, p: &Path) {
        let mut o = self.own.lock();
        o.retain(|_, t| t.elapsed() < SUPPRESS);
        o.insert(p.into(), Instant::now());
    }
    pub(crate) fn event(&self, p: PathBuf) {
        if self.own.lock().get(&p).is_some_and(|t| t.elapsed() < SUPPRESS) {
            return;
        }
        // Eventos repetidos apenas adiam o processamento do mesmo caminho.
        self.pending.lock().insert(p, Instant::now());
    }
    pub fn watched_count(&self) -> usize {
        self.watched.lock().len()
    }
    pub fn pending_count(&self) -> usize {
        self.pending.lock().len()
    }
}

/// Caminho relativo à raiz e nível em que está (1 = diretamente na raiz).
fn relative(root: &Path, p: &Path) -> Option<(String, usize)> {
    let r = p.strip_prefix(root).ok()?;
    Some((r.to_string_lossy().into(), r.components().count()))
}
/// Está numa pasta que a análise não percorria.
fn in_closed(b: &Baseline, rel: &str) -> bool {
    rel.match_indices('/').any(|(i, _)| b.contains_key(&rel[..=i]))
}
fn mtime(p: &Path) -> i64 {
    let t = p.symlink_metadata().and_then(|m| m.modified()).ok().and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok());
    t.map_or(0, |d| d.as_nanos() as i64)
}

/// Próxima ocorrência depois de `after`, segundo o horário da localização.
fn occurrence(l: &Location, after: DateTime<Utc>) -> Option<DateTime<Utc>> {
    let w = &l.settings.watch;
    match w.mode.as_str() {
        "interval" => Some(after + chrono::Duration::minutes(w.interval_minutes.into())),
        "daily" | "custom" => {
            let day0 = after.with_timezone(&Local).date_naive();
            let mut best = None;
            for d in 0..8 {
                let day = day0 + chrono::Duration::days(d);
                if w.mode == "custom" && !w.weekdays.contains(&day.weekday().num_days_from_sunday()) {
                    continue;
                }
                for t in w.times.iter().filter_map(|t| NaiveTime::parse_from_str(t, "%H:%M").ok()) {
                    // Horas inexistentes na mudança de hora são ignoradas nesse dia.
                    if let Some(x) = Local.from_local_datetime(&day.and_time(t)).earliest().map(|x| x.to_utc()).filter(|x| *x > after) {
                        best = Some(best.map_or(x, |b: DateTime<Utc>| b.min(x)));
                    }
                }
            }
            best
        }
        _ => None,
    }
}
fn last_auto(e: &Engine, id: &str) -> Result<Option<DateTime<Utc>>> {
    let s: Option<Option<String>> = e.db.lock().query_row("SELECT last_auto_run_at FROM locations WHERE id=?1", [id], |r| r.get(0)).optional()?;
    Ok(s.flatten().and_then(|s| DateTime::parse_from_rfc3339(&s).ok()).map(|d| d.to_utc()))
}
pub fn next_run(e: &Engine, l: &Location) -> Result<Option<String>> {
    if !l.enabled || e.monitoring_paused() {
        return Ok(None);
    }
    let base = last_auto(e, &l.id)?.unwrap_or_else(Utc::now);
    Ok(occurrence(l, base).map(|t| crate::domain::fmt_time(t.max(Utc::now()))))
}

impl Engine {
    pub fn monitoring_paused(&self) -> bool {
        self.db.get_setting(PAUSED_KEY).ok().flatten().unwrap_or(false)
    }
    pub fn set_monitoring_paused(&self, paused: bool) -> Result<()> {
        if self.monitoring_paused() != paused {
            self.db.set_setting(PAUSED_KEY, &paused)?;
            self.notify(if paused { "monitoring_paused" } else { "monitoring_started" }, "info", &[], None, Some("/monitoring"));
        }
        self.changed("monitoring");
        self.changed("locations");
        Ok(())
    }
    pub fn start_watcher(self: &Arc<Self>) {
        let weak = Arc::downgrade(self);
        self.watch.mark_dirty();
        let w: Weak<Engine> = weak.clone();
        let handler = move |r: notify::Result<notify::Event>| {
            let (Some(e), Ok(ev)) = (w.upgrade(), r) else { return };
            if matches!(ev.kind, notify::EventKind::Access(_) | notify::EventKind::Remove(_)) {
                return;
            }
            for p in ev.paths {
                e.watch.event(p);
            }
        };
        match notify::recommended_watcher(handler) {
            Ok(x) => *self.watch.os.lock() = Some(x),
            Err(e) => tracing::error!(error = %e, "eventos do sistema indisponíveis; fica apenas a verificação periódica"),
        }
        std::thread::Builder::new()
            .name("fd-watcher".into())
            .spawn(move || {
                let mut n = 0u64;
                while let Some(e) = weak.upgrade() {
                    if e.watch.stop.load(SeqCst) {
                        break;
                    }
                    if let Err(x) = e.watch_tick(n) {
                        tracing::warn!(code = %x.code, detail = %x.message, "ciclo de monitorização");
                    }
                    drop(e);
                    n += 1;
                    std::thread::sleep(Duration::from_secs(1));
                }
            })
            .expect("criar thread");
    }
    pub fn stop_watcher(&self) {
        self.watch.stop.store(true, SeqCst);
        *self.watch.os.lock() = None;
    }

    /// Antecipa a verificação periódica para o próximo ciclo, sem esperar por `RESCAN`.
    pub fn rescan_now(&self) {
        self.watch.watched.lock().values_mut().for_each(|w| w.rescan = None);
    }

    pub(crate) fn watch_tick(self: &Arc<Self>, n: u64) -> Result<()> {
        if self.watch.dirty.swap(false, SeqCst) || n.is_multiple_of(30) {
            self.sync_watches()?;
        }
        if n % 60 == 5 {
            self.scheduled_backup()?;
            self.recheck_recovery()?;
            self.schedule_index()?;
        }
        if self.monitoring_paused() {
            return Ok(());
        }
        self.flush_pending()?;
        if n.is_multiple_of(10) {
            self.run_schedules()?;
        }
        Ok(())
    }

    fn sync_watches(&self) -> Result<()> {
        let paused = self.monitoring_paused();
        let on: Vec<Location> = self.locations()?.into_iter().filter(|l| !paused && l.enabled && l.settings.watch.mode == "instant").collect();
        // Desligar ou suspender esquece o ponto de partida; uma pasta só temporariamente indisponível mantém-no.
        self.forget_baselines(&on)?;
        let want: HashMap<String, Location> = on.into_iter().filter(|l| l.status == "ok").map(|l| (l.id.clone(), l)).collect();
        let mut have = self.watch.watched.lock();
        let mut os = self.watch.os.lock();
        have.retain(|id, w| {
            let keep = want.get(id).is_some_and(|l| Path::new(&l.path) == w.path && l.settings.scan_depth == w.depth);
            if !keep && let Some(o) = os.as_mut() {
                let _ = o.unwatch(&w.path);
            }
            keep
        });
        for (id, l) in want {
            if have.contains_key(&id) {
                continue;
            }
            let (path, depth) = (PathBuf::from(&l.path), l.settings.scan_depth);
            if let Some(o) = os.as_mut()
                && let Err(e) = o.watch(&path, if depth > 1 { RecursiveMode::Recursive } else { RecursiveMode::NonRecursive })
            {
                tracing::warn!(error = %e, "não foi possível observar uma localização");
            }
            // Depois de um reinício o ponto de partida já existe e não muda: o que chegou entretanto é novo.
            // Só se completa quando a análise passou a ir a mais níveis do que ele cobre.
            if self.baseline(&id)?.is_none_or(|b| b.get(DEPTH).map_or(1, |d| *d as usize) != depth) {
                self.refresh_baseline(&l)?;
            }
            have.insert(id, Watched { path, depth, rescan: Some(Instant::now()) });
        }
        let roots: Vec<PathBuf> = have.values().map(|w| w.path.clone()).collect();
        self.watch.pending.lock().retain(|p, _| roots.iter().any(|r| p.starts_with(r)));
        Ok(())
    }

    fn baseline(&self, id: &str) -> Result<Option<Baseline>> {
        self.db.get_setting(&format!("{BASELINE_PREFIX}{id}"))
    }
    fn set_baseline(&self, id: &str, files: &Baseline) -> Result<()> {
        self.db.set_setting(&format!("{BASELINE_PREFIX}{id}"), files)
    }
    fn forget_baselines(&self, keep: &[Location]) -> Result<()> {
        let c = self.db.lock();
        let keys: Vec<String> =
            c.prepare_cached("SELECT key FROM app_settings WHERE substr(key,1,length(?1))=?1")?.query_map([BASELINE_PREFIX], |r| r.get(0))?.collect::<rusqlite::Result<_>>()?;
        for k in keys.iter().filter(|k| !keep.iter().any(|l| k[BASELINE_PREFIX.len()..] == l.id)) {
            c.execute("DELETE FROM app_settings WHERE key=?1", [k])?;
        }
        Ok(())
    }
    /// Um ficheiro que a FlowDesk colocou numa pasta vigiada (por exemplo, com o undo) não é um ficheiro novo.
    pub(crate) fn watch_placed(&self, p: &Path) -> Result<()> {
        let w = self.watch.watched.lock();
        for (id, x) in w.iter() {
            let Some((rel, _)) = relative(&x.path, p).filter(|(_, level)| *level <= x.depth) else { continue };
            if let Some(mut b) = self.baseline(id)? {
                b.insert(rel, mtime(p));
                self.set_baseline(id, &b)?;
            }
        }
        Ok(())
    }
    /// Atualiza o ponto de partida com o que está agora na pasta e devolve os ficheiros que chegaram depois dele.
    fn refresh_baseline(&self, l: &Location) -> Result<Vec<PathBuf>> {
        let (root, depth) = (PathBuf::from(&l.path), l.settings.scan_depth);
        let old = self.baseline(&l.id)?;
        // O que está abaixo dos níveis já cobertos existia antes de a análise lá chegar.
        let covered = old.as_ref().map_or(0, |b| b.get(DEPTH).map_or(1, |d| *d as usize));
        let old = old.unwrap_or_default();
        let (guard, own) = (self.guard(l)?, own_folders(self, &root)?);
        // Um nome que saiu da pasta deixa de contar: se voltar a aparecer, é um ficheiro novo.
        let mut known = Baseline::from([(DEPTH.to_string(), depth as i64)]);
        let mut fresh = vec![];
        let mut stack = vec![root.clone()];
        while let Some(dir) = stack.pop() {
            let Ok(entries) = std::fs::read_dir(&dir).and_then(|r| r.collect::<std::io::Result<Vec<_>>>()) else {
                if dir == root {
                    return Ok(vec![]);
                }
                known.extend(relative(&root, &dir).map(|(rel, _)| (rel + "/", 0)));
                continue;
            };
            for f in entries {
                let (p, Ok(t)) = (f.path(), f.file_type()) else { continue };
                let Some((rel, level)) = relative(&root, &p) else { continue };
                if t.is_file() {
                    match old.get(&rel) {
                        Some(m) => drop(known.insert(rel, *m)),
                        None if level > covered || in_closed(&old, &rel) => drop(known.insert(rel, mtime(&p))),
                        None => fresh.push(p),
                    }
                } else if t.is_dir() && level < depth {
                    if own(&p) || self.platform.metadata(&p).is_ok_and(|m| guard.check_dir(&p, &m).is_some()) {
                        known.insert(rel + "/", 0);
                    } else {
                        stack.push(p);
                    }
                }
            }
        }
        if known != old {
            self.set_baseline(&l.id, &known)?;
        }
        Ok(fresh)
    }
    /// Põe na fila os ficheiros que chegaram depois do ponto de partida e cujos eventos se perderam.
    fn queue_missed(&self, id: &str) -> Result<()> {
        let Ok(l) = self.location(id) else { return Ok(()) };
        let fresh = self.refresh_baseline(&l)?;
        let mut p = self.watch.pending.lock();
        for f in fresh {
            p.entry(f).or_insert_with(Instant::now);
        }
        Ok(())
    }

    fn may_run(&self, l: &Location) -> bool {
        !((l.settings.watch.pause_on_battery || self.settings().performance.on_battery == "pause") && self.on_battery())
    }
    fn auto(self: &Arc<Self>, l: &Location, only: Option<HashSet<PathBuf>>) -> Result<bool> {
        let o = Options { only, automatic: true, stability_secs: l.settings.watch.stability_secs, limit: Some(l.settings.watch.max_files_per_run), ..Default::default() };
        match self.organize_with(&l.id, o, "automatic") {
            Ok(_) => Ok(true),
            Err(e) if e.is("task_busy") => Ok(false),
            Err(e) => Err(e),
        }
    }

    fn flush_pending(self: &Arc<Self>) -> Result<()> {
        let due: Vec<(String, PathBuf)> = {
            let mut w = self.watch.watched.lock();
            let mut v: Vec<_> = w.iter().map(|(i, x)| (i.clone(), x.path.clone())).collect();
            for (id, x) in w.iter_mut().filter(|(_, x)| x.rescan.is_none_or(|t| t.elapsed() > RESCAN)) {
                x.rescan = Some(Instant::now());
                self.queue_missed(id)?;
            }
            v.sort_by_key(|x| std::cmp::Reverse(x.1.as_os_str().len()));
            v
        };
        if due.is_empty() || self.watch.pending.lock().is_empty() {
            return Ok(());
        }
        for (id, root) in due {
            let Ok(l) = self.location(&id) else { continue };
            let wait = Duration::from_secs(l.settings.watch.stability_secs);
            if !self.may_run(&l) {
                continue;
            }
            let mut ready: HashSet<PathBuf> = {
                let mut p = self.watch.pending.lock();
                let r: HashSet<PathBuf> = p.iter().filter(|(f, t)| f.starts_with(&root) && t.elapsed() >= wait).map(|(f, _)| f.clone()).collect();
                p.retain(|f, _| !r.contains(f));
                r
            };
            // O sistema pode entregar eventos atrasados, ou só de metadados (abrir, etiquetar), de ficheiros
            // que já lá estavam: sem alteração do conteúdo, ficam onde estão.
            if !ready.is_empty()
                && let Some(known) = self.baseline(&id)?
            {
                ready.retain(|f| relative(&root, f).is_none_or(|(rel, _)| !in_closed(&known, &rel) && known.get(&rel).is_none_or(|t| *t != mtime(f))));
            }
            // Confirma estabilidade real: um ficheiro ainda a crescer volta para a fila.
            let (ok, later): (HashSet<_>, HashSet<_>) = ready
                .into_iter()
                .filter(|p| p.symlink_metadata().is_ok_and(|m| m.is_file()))
                .partition(|p| self.platform.metadata(p).is_ok_and(|m| self.settled(p, &m, wait)) && self.platform.in_use(p) != Some(true));
            let started = ok.is_empty() || self.auto(&l, Some(ok.clone()))?;
            let mut p = self.watch.pending.lock();
            for f in later.into_iter().chain(if started { HashSet::new() } else { ok }) {
                p.insert(f, Instant::now());
            }
        }
        Ok(())
    }

    fn run_schedules(self: &Arc<Self>) -> Result<()> {
        for l in self.locations()?.into_iter().filter(|l| l.enabled && l.status == "ok") {
            let Some(due) = last_auto(self, &l.id)?.and_then(|b| occurrence(&l, b)) else { continue };
            if due <= Utc::now() && self.may_run(&l) && self.auto(&l, None)? {
                self.db.lock().execute("UPDATE locations SET last_auto_run_at=?2 WHERE id=?1", params![l.id, now()])?;
            }
        }
        Ok(())
    }
}
