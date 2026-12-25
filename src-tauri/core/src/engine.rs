//! Ponto central do núcleo: estado partilhado, definições e emissão de eventos.
use crate::ai::{AiService, transport};
use crate::config::Settings;
use crate::database::Db;
use crate::domain::Faults;
use crate::errors::Result;
use crate::organizer::StoredPlan;
use crate::platform::Platform;
use crate::safety::Guard;
use crate::tasks::TaskManager;
use crate::watcher::WatcherState;
use parking_lot::{Mutex, RwLock};
use serde::Serialize;
use std::collections::{HashMap, VecDeque};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};

pub(crate) const UNCONFIRMED_KEY: &str = "unconfirmed_roots";

/// Saída de eventos para a interface e para as notificações nativas.
pub trait Sink: Send + Sync {
    fn emit(&self, event: &str, payload: serde_json::Value);
    fn native(&self, title: &str, body: &str);
}
pub struct NullSink;
impl Sink for NullSink {
    fn emit(&self, _: &str, _: serde_json::Value) {}
    fn native(&self, _: &str, _: &str) {}
}

pub struct EngineConfig {
    pub data_dir: PathBuf,
    pub log_dir: PathBuf,
    pub dev_mode: bool,
    pub platform: Arc<dyn Platform>,
    pub sink: Arc<dyn Sink>,
    /// `None` usa HTTPS real, ou o transporte simulado em modo de desenvolvimento.
    pub transport: Option<Arc<dyn transport::Transport>>,
}

pub struct Engine {
    pub db: Db,
    pub data_dir: PathBuf,
    pub log_dir: PathBuf,
    pub dev_mode: bool,
    pub platform: Arc<dyn Platform>,
    pub sink: Arc<dyn Sink>,
    pub tasks: TaskManager,
    pub ai: AiService,
    pub faults: Arc<RwLock<Faults>>,
    pub(crate) plans: Mutex<VecDeque<Arc<StoredPlan>>>,
    pub(crate) watch: WatcherState,
    pub(crate) native_sent: Mutex<VecDeque<Instant>>,
    pub(crate) imports: Mutex<HashMap<String, crate::backup::Export>>,
    pub(crate) drops: Mutex<HashMap<String, Vec<PathBuf>>>,
    pub(crate) space: Mutex<Option<crate::space::Scan>>,
    settings: RwLock<Settings>,
    battery: Mutex<Option<(Instant, Option<bool>)>>,
}

impl Engine {
    pub fn new(c: EngineConfig) -> Result<Arc<Self>> {
        for d in [&c.data_dir, &c.log_dir, &c.data_dir.join("backups"), &c.data_dir.join("tmp")] {
            std::fs::create_dir_all(d)?;
        }
        let data_dir = std::fs::canonicalize(&c.data_dir)?;
        let db = Db::open(&data_dir.join(if c.dev_mode { "flowdesk-dev.db" } else { "flowdesk.db" }))?;
        let settings = db.get_setting::<Settings>("settings")?.unwrap_or_default().sanitized().unwrap_or_default();
        let faults = Arc::new(RwLock::new(Faults::default()));
        let transport = c.transport.unwrap_or_else(|| if c.dev_mode { Arc::new(transport::Simulated(faults.clone())) } else { Arc::new(transport::Http::default()) });
        let e = Arc::new(Self {
            db,
            log_dir: std::fs::canonicalize(&c.log_dir)?,
            data_dir,
            dev_mode: c.dev_mode,
            platform: c.platform,
            sink: c.sink,
            tasks: TaskManager::default(),
            ai: AiService::new(transport),
            faults,
            plans: Mutex::default(),
            watch: WatcherState::default(),
            native_sent: Mutex::default(),
            imports: Mutex::default(),
            drops: Mutex::default(),
            space: Mutex::default(),
            settings: RwLock::new(settings),
            battery: Mutex::default(),
        });
        e.seed_catalog()?;
        crate::recovery::reconcile(&e)?;
        Ok(e)
    }

    pub fn settings(&self) -> Settings {
        self.settings.read().clone()
    }
    pub fn update_settings(&self, s: Settings) -> Result<Settings> {
        let s = s.sanitized()?;
        self.db.set_setting("settings", &s)?;
        *self.settings.write() = s.clone();
        self.changed("settings");
        Ok(s)
    }
    pub(crate) fn reload_settings(&self) -> Result<()> {
        *self.settings.write() = self.db.get_setting::<Settings>("settings")?.unwrap_or_default().sanitized().unwrap_or_default();
        self.changed("settings");
        Ok(())
    }
    pub fn emit(&self, event: &str, payload: &impl Serialize) {
        if let Ok(v) = serde_json::to_value(payload) {
            self.sink.emit(event, v);
        }
    }
    pub fn changed(&self, entity: &str) {
        if ["locations", "settings", "monitoring"].contains(&entity) {
            self.watch.mark_dirty();
        }
        self.emit("data:changed", &serde_json::json!({ "entity": entity }));
    }
    /// Idioma efetivo da aplicação.
    pub fn portuguese(&self) -> bool {
        match self.settings.read().general.language.as_str() {
            "pt-PT" => true,
            "en" => false,
            _ => self.platform.locale().to_lowercase().starts_with("pt"),
        }
    }
    pub fn on_battery(&self) -> bool {
        let mut b = self.battery.lock();
        if b.as_ref().is_none_or(|(t, _)| t.elapsed() > Duration::from_secs(30)) {
            *b = Some((Instant::now(), self.platform.on_battery()));
        }
        b.as_ref().and_then(|x| x.1).unwrap_or(false)
    }
    pub fn app_dirs(&self) -> Vec<PathBuf> {
        let mut v = vec![self.data_dir.clone(), self.log_dir.clone()];
        v.extend(self.custom_backup_dir());
        v
    }
    /// Localizações e destinos registados, mesmo os que não dão acesso a nada.
    pub(crate) fn stored_roots(&self) -> Result<Vec<PathBuf>> {
        let c = self.db.lock();
        let mut q = c.prepare("SELECT path FROM locations UNION SELECT path FROM authorized_destinations")?;
        let v = q.query_map([], |r| r.get::<_, String>(0).map(PathBuf::from))?.collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    /// Raízes em que o utilizador autorizou a FlowDesk a trabalhar.
    pub fn roots(&self) -> Result<Vec<PathBuf>> {
        let (waiting, dirs) = (self.unconfirmed()?, self.app_dirs());
        let ok = |p: &PathBuf| !waiting.iter().any(|w| Path::new(w) == p) && Guard::check_root(&*self.platform, &dirs, p).is_ok();
        Ok(self.stored_roots()?.into_iter().filter(ok).collect())
    }
    /// Pastas que vieram de um backup reposto sem estarem antes autorizadas neste Mac: esperam pelo utilizador.
    pub(crate) fn unconfirmed(&self) -> Result<Vec<String>> {
        Ok(self.db.get_setting(UNCONFIRMED_KEY)?.unwrap_or_default())
    }
    /// O utilizador voltou a escolher ou a ativar a pasta.
    pub(crate) fn confirm_root(&self, path: &str) -> Result<()> {
        let mut v = self.unconfirmed()?;
        if v.iter().any(|p| p == path) {
            v.retain(|p| p != path);
            self.db.set_setting(UNCONFIRMED_KEY, &v)?;
        }
        Ok(())
    }
    /// Valida um caminho vindo da interface.
    pub fn authorize(&self, path: &str) -> Result<PathBuf> {
        crate::filesystem::paths::within(&self.roots()?, Path::new(path))
    }
}
