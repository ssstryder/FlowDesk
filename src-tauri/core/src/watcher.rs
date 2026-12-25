//! Monitorização por localização: eventos com debounce e estabilidade, horários e reconciliação periódica.
use crate::domain::{Location, now};
use crate::engine::Engine;
use crate::errors::Result;
use crate::organizer::Options;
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

struct Watched {
    path: PathBuf,
    recursive: bool,
    rescan: Instant,
}
#[derive(Default)]
pub struct WatcherState {
    own: Mutex<HashMap<PathBuf, Instant>>,
    pending: Mutex<HashMap<PathBuf, Instant>>,
    watched: Mutex<HashMap<String, Watched>>,
    os: Mutex<Option<RecommendedWatcher>>,
    dirty: AtomicBool,
    stop: AtomicBool,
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

    pub(crate) fn watch_tick(self: &Arc<Self>, n: u64) -> Result<()> {
        if self.watch.dirty.swap(false, SeqCst) || n.is_multiple_of(30) {
            self.sync_watches()?;
        }
        if n % 60 == 5 {
            self.scheduled_backup()?;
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
        let want: HashMap<String, (PathBuf, bool)> = self
            .locations()?
            .into_iter()
            .filter(|l| !paused && l.enabled && l.status == "ok" && l.settings.watch.mode == "instant")
            .map(|l| (l.id, (PathBuf::from(l.path), l.settings.scan_depth > 1)))
            .collect();
        let mut have = self.watch.watched.lock();
        let mut os = self.watch.os.lock();
        have.retain(|id, w| {
            let keep = want.get(id).is_some_and(|(p, r)| *p == w.path && *r == w.recursive);
            if !keep && let Some(o) = os.as_mut() {
                let _ = o.unwatch(&w.path);
            }
            keep
        });
        for (id, (path, recursive)) in want {
            if have.contains_key(&id) {
                continue;
            }
            if let Some(o) = os.as_mut()
                && let Err(e) = o.watch(&path, if recursive { RecursiveMode::Recursive } else { RecursiveMode::NonRecursive })
            {
                tracing::warn!(error = %e, "não foi possível observar uma localização");
            }
            have.insert(id, Watched { path, recursive, rescan: Instant::now() });
        }
        let roots: Vec<PathBuf> = have.values().map(|w| w.path.clone()).collect();
        self.watch.pending.lock().retain(|p, _| roots.iter().any(|r| p.starts_with(r)));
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
            for x in w.values_mut().filter(|x| x.rescan.elapsed() > RESCAN) {
                x.rescan = Instant::now();
                if let Ok(rd) = std::fs::read_dir(&x.path) {
                    let mut p = self.watch.pending.lock();
                    for f in rd.flatten().filter(|f| f.file_type().is_ok_and(|t| t.is_file())) {
                        p.entry(f.path()).or_insert_with(Instant::now);
                    }
                }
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
            let ready: HashSet<PathBuf> = {
                let mut p = self.watch.pending.lock();
                let r: HashSet<PathBuf> = p.iter().filter(|(f, t)| f.starts_with(&root) && t.elapsed() >= wait).map(|(f, _)| f.clone()).collect();
                p.retain(|f, _| !r.contains(f));
                r
            };
            // Confirma estabilidade real: um ficheiro ainda a crescer volta para a fila.
            let (ok, later): (HashSet<_>, HashSet<_>) = ready.into_iter().filter(|p| p.symlink_metadata().is_ok_and(|m| m.is_file())).partition(|p| {
                p.metadata().ok().and_then(|m| m.modified().ok()).and_then(|t| t.elapsed().ok()).is_some_and(|a| a >= wait) && self.platform.in_use(p) != Some(true)
            });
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
