//! Ambiente isolado: pastas temporárias, porta-chaves em memória e transporte Gemini simulado.
//! Nenhum teste usa pastas pessoais nem a rede.
#![allow(dead_code)]
use flowdesk_core::ai::transport::Transport;
use flowdesk_core::domain::*;
use flowdesk_core::engine::{Engine, EngineConfig, Sink};
use flowdesk_core::errors::{AppError, Result};
use flowdesk_core::filesystem::mover::{Hooks, MoveOutcome, MoveRequest};
use flowdesk_core::platform::{self, FsMeta, Identity, Platform, SecretStore, VolumeInfo};
use parking_lot::Mutex;
use serde_json::{Value, json};
use std::collections::{BTreeMap, HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering::SeqCst};
use std::time::{Duration, Instant, SystemTime};

#[derive(Default)]
pub struct Memory(Mutex<HashMap<String, String>>, pub AtomicUsize, pub AtomicBool);
impl SecretStore for Memory {
    fn has(&self, a: &str) -> Result<bool> {
        Ok(self.0.lock().contains_key(a))
    }
    /// Conta as leituras; cada uma demora, como quando o macOS pede a palavra-passe.
    fn get(&self, a: &str) -> Result<Option<String>> {
        self.1.fetch_add(1, SeqCst);
        std::thread::sleep(Duration::from_millis(20));
        if self.2.load(SeqCst) {
            return Err(AppError::new("keychain_error", "recusado"));
        }
        Ok(self.0.lock().get(a).cloned())
    }
    fn set(&self, a: &str, s: &str) -> Result<()> {
        self.0.lock().insert(a.into(), s.into());
        Ok(())
    }
    fn delete(&self, a: &str) -> Result<()> {
        self.0.lock().remove(a);
        Ok(())
    }
}

/// Usa o sistema de ficheiros real, mas com uma "home" falsa dentro da pasta temporária.
pub struct TestPlatform {
    real: Arc<dyn Platform>,
    home: PathBuf,
    pub secrets: Arc<Memory>,
    pub busy: Mutex<HashSet<PathBuf>>,
    pub force_copy: Mutex<bool>,
}
impl Platform for TestPlatform {
    fn metadata(&self, p: &Path) -> Result<FsMeta> {
        self.real.metadata(p)
    }
    fn move_file(&self, r: &MoveRequest, h: &dyn Hooks) -> Result<MoveOutcome> {
        self.real.move_file(&MoveRequest { force_copy: *self.force_copy.lock(), ..r.clone() }, h)
    }
    fn exclusive_rename(&self, d: &Path) -> bool {
        self.real.exclusive_rename(d)
    }
    fn remove_verified(&self, r: &Path, p: &Path, i: Identity) -> Result<()> {
        self.real.remove_verified(r, p, i)
    }
    fn in_use(&self, p: &Path) -> Option<bool> {
        if self.busy.lock().contains(p) { Some(true) } else { self.real.in_use(p) }
    }
    fn is_alias(&self, p: &Path) -> bool {
        self.real.is_alias(p)
    }
    fn special_dir(&self, k: &str) -> Option<PathBuf> {
        let mut c = k.chars();
        Some(self.home.join(format!("{}{}", c.next()?.to_uppercase(), c.as_str())))
    }
    fn home(&self) -> Option<PathBuf> {
        Some(self.home.clone())
    }
    fn critical_dirs(&self) -> Vec<PathBuf> {
        vec!["/System".into(), "/Library".into(), "/Applications".into(), "/usr".into(), self.home.join("Library")]
    }
    fn volume(&self, p: &Path) -> Result<VolumeInfo> {
        self.real.volume(p)
    }
    fn open(&self, _: &Path) -> Result<()> {
        Ok(())
    }
    fn reveal(&self, _: &Path) -> Result<()> {
        Ok(())
    }
    fn quick_look(&self, _: &Path) -> Result<()> {
        Ok(())
    }
    fn thumbnail(&self, _: &Path, _: &Path) -> Option<Vec<u8>> {
        None
    }
    fn trash(&self, p: &Path) -> Result<()> {
        let bin = self.home.join(".Trash");
        std::fs::create_dir_all(&bin)?;
        Ok(std::fs::rename(p, bin.join(p.file_name().unwrap()))?)
    }
    fn open_privacy_settings(&self) -> Result<()> {
        Ok(())
    }
    fn on_battery(&self) -> Option<bool> {
        None
    }
    fn os_version(&self) -> String {
        "teste".into()
    }
    fn locale(&self) -> String {
        "pt_PT".into()
    }
    fn secrets(&self) -> Arc<dyn SecretStore> {
        self.secrets.clone()
    }
}

#[derive(Default)]
pub struct Recorder(pub Mutex<Vec<(String, Value)>>);
impl Sink for Recorder {
    fn emit(&self, e: &str, v: Value) {
        self.0.lock().push((e.into(), v));
    }
    fn native(&self, t: &str, b: &str) {
        self.0.lock().push(("native".into(), json!([t, b])));
    }
}

pub type Reply = Box<dyn Fn(&Value) -> Result<(u16, String)> + Send + Sync>;
/// Transporte que regista os pedidos e responde com a função indicada.
pub struct Mock {
    pub sent: Mutex<Vec<Value>>,
    pub reply: Mutex<Reply>,
}
impl Mock {
    pub fn new(f: impl Fn(&Value) -> Result<(u16, String)> + Send + Sync + 'static) -> Arc<Self> {
        Arc::new(Self { sent: Mutex::default(), reply: Mutex::new(Box::new(f)) })
    }
    pub fn text(&self) -> String {
        self.sent.lock().iter().map(|v| v.to_string()).collect()
    }
}
impl Transport for Mock {
    fn post(&self, _: &str, _: &str, b: &Value, _: Duration) -> Result<(u16, String)> {
        self.sent.lock().push(b.clone());
        (self.reply.lock())(b)
    }
    fn get(&self, _: &str, _: &str, _: Duration) -> Result<(u16, String)> {
        Err(AppError::code("ai_offline"))
    }
}
pub fn ids(b: &Value) -> Vec<String> {
    b["contents"][0]["parts"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|p| serde_json::from_str::<Value>(p["text"].as_str()?).ok()?["file_id"].as_str().map(String::from))
        .collect()
}
pub fn answer(b: &Value, category: &str, confidence: f64) -> Result<(u16, String)> {
    reply_text(&json!(ids(b).iter().map(|i| json!({ "file_id": i, "category": category, "confidence": confidence, "reason": "ok" })).collect::<Vec<_>>()).to_string())
}
pub fn reply_text(t: &str) -> Result<(u16, String)> {
    Ok((
        200,
        json!({ "candidates": [{ "content": { "parts": [{ "text": t }] }, "finishReason": "STOP" }], "usageMetadata": { "promptTokenCount": 10, "candidatesTokenCount": 5 } })
            .to_string(),
    ))
}

pub struct Env {
    pub engine: Arc<Engine>,
    pub root: PathBuf,
    pub platform: Arc<TestPlatform>,
    pub sink: Arc<Recorder>,
    pub mock: Arc<Mock>,
    _tmp: Arc<tempfile::TempDir>,
}
impl Env {
    pub fn new() -> Self {
        Self::with(Mock::new(|_| Err(AppError::code("ai_offline"))))
    }
    pub fn with(mock: Arc<Mock>) -> Self {
        let tmp = tempfile::tempdir().unwrap();
        let root = std::fs::canonicalize(tmp.path()).unwrap();
        for d in ["home/Documents", "home/Pictures", "home/Movies", "home/Music", "home/Library", "in", "out", "data", "logs"] {
            std::fs::create_dir_all(root.join(d)).unwrap();
        }
        let platform =
            Arc::new(TestPlatform { real: platform::current(), home: root.join("home"), secrets: Arc::default(), busy: Mutex::default(), force_copy: Mutex::new(false) });
        let sink = Arc::new(Recorder::default());
        let engine = Self::start(&root, &platform, &sink, &mock);
        Self { engine, root, platform, sink, mock, _tmp: Arc::new(tmp) }
    }
    fn start(root: &Path, p: &Arc<TestPlatform>, s: &Arc<Recorder>, m: &Arc<Mock>) -> Arc<Engine> {
        Engine::new(EngineConfig { data_dir: root.join("data"), log_dir: root.join("logs"), dev_mode: true, platform: p.clone(), sink: s.clone(), transport: Some(m.clone()) })
            .unwrap()
    }
    /// Simula fechar e voltar a abrir a aplicação.
    pub fn restart(self) -> Self {
        let Env { engine, root, platform, sink, mock, _tmp } = self;
        drop(engine);
        std::thread::sleep(Duration::from_millis(50));
        let engine = Self::start(&root, &platform, &sink, &mock);
        Self { engine, root, platform, sink, mock, _tmp }
    }
    pub fn p(&self, rel: &str) -> PathBuf {
        self.root.join(rel)
    }
    /// Cria um ficheiro antigo (estável).
    pub fn file(&self, rel: &str, data: impl AsRef<[u8]>) -> PathBuf {
        let p = self.p(rel);
        std::fs::create_dir_all(p.parent().unwrap()).unwrap();
        std::fs::write(&p, data).unwrap();
        age(&p, 3600);
        p
    }
    pub fn read(&self, rel: &str) -> String {
        String::from_utf8_lossy(&std::fs::read(self.p(rel)).unwrap_or_else(|e| panic!("{rel}: {e}\n{:#?}", self.tree()))).into()
    }
    pub fn has(&self, rel: &str) -> bool {
        self.p(rel).symlink_metadata().is_ok()
    }
    /// Todos os ficheiros visíveis de `in`, `out` e `home`, com o conteúdo.
    pub fn tree(&self) -> BTreeMap<String, String> {
        let mut m = BTreeMap::new();
        let mut s = vec![self.p("in"), self.p("out"), self.p("home")];
        while let Some(d) = s.pop() {
            for e in std::fs::read_dir(d).unwrap().flatten() {
                let p = e.path();
                if e.file_type().unwrap().is_dir() {
                    s.push(p)
                } else {
                    m.insert(p.strip_prefix(&self.root).unwrap().to_string_lossy().into(), std::fs::read(&p).map(|d| String::from_utf8_lossy(&d).into()).unwrap_or_default());
                }
            }
        }
        m
    }
    pub fn location(&self) -> Location {
        self.engine.add_location(&self.p("in"), "custom").unwrap()
    }
    pub fn configure(&self, id: &str, f: impl FnOnce(&mut LocationSettings)) -> Location {
        let mut s = self.engine.location(id).unwrap().settings;
        f(&mut s);
        self.engine.update_location(id, LocationPatch { settings: Some(s), ..Default::default() }).unwrap()
    }
    pub fn wait(&self, task: &str) -> flowdesk_core::tasks::Task {
        let start = Instant::now();
        loop {
            let t = self.engine.tasks.list().into_iter().find(|t| t.id == task).unwrap();
            if ["completed", "failed", "cancelled", "recoveryRequired"].contains(&t.state.as_str()) {
                return t;
            }
            assert!(start.elapsed() < Duration::from_secs(40), "tarefa presa: {t:?}");
            std::thread::sleep(Duration::from_millis(5));
        }
    }
    pub fn simulate(&self, id: &str) -> Plan {
        let t = self.wait(&self.engine.simulate(id).unwrap());
        assert_eq!(t.state, "completed", "{t:?}");
        self.engine.plan(&t.result_id.unwrap()).unwrap()
    }
    pub fn organize(&self, id: &str) -> Session {
        let t = self.wait(&self.engine.organize(id).unwrap());
        assert_eq!(t.state, "completed", "{t:?}");
        self.session(&t.result_id.unwrap())
    }
    pub fn session(&self, id: &str) -> Session {
        self.engine.sessions(0, 100).unwrap().items.into_iter().find(|s| s.id == id).unwrap()
    }
    pub fn ops(&self) -> Vec<Operation> {
        self.engine.operations(&OperationFilter { limit: 1000, ..Default::default() }).unwrap().items
    }
    pub fn settings(&self, f: impl FnOnce(&mut flowdesk_core::config::Settings)) {
        let mut s = self.engine.settings();
        f(&mut s);
        self.engine.update_settings(s).unwrap();
    }
    pub fn rule(&self, name: &str, conditions: Value, actions: Value) -> Rule {
        let v = json!({ "id": null, "name": name, "description": "", "enabled": true, "locationIds": [], "match": "all", "conditions": conditions, "actions": actions });
        self.engine.save_rule(serde_json::from_value(v).unwrap()).unwrap()
    }
}
pub fn age(p: &Path, secs: u64) {
    std::fs::File::options().write(true).open(p).unwrap().set_modified(SystemTime::now() - Duration::from_secs(secs)).unwrap();
}
pub fn item<'a>(p: &'a Plan, name: &str) -> &'a PlanItem {
    p.items.iter().find(|i| i.name == name).unwrap_or_else(|| panic!("{name} não está no plano: {:#?}", p.items))
}
