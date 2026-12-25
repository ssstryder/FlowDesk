//! Logs estruturados com rotação diária e página de diagnóstico. Nada é enviado para fora do Mac.
use crate::ai::{AiStatus, privacy::redact};
use crate::database;
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::Result;
use std::path::Path;
use std::sync::OnceLock;
use tracing_subscriber::{EnvFilter, Registry, layer::SubscriberExt, reload, util::SubscriberInitExt};

static LEVEL: OnceLock<reload::Handle<EnvFilter, Registry>> = OnceLock::new();

fn filter(level: &str) -> EnvFilter {
    EnvFilter::new(format!("warn,flowdesk={level},flowdesk_lib={level},flowdesk_core={level}"))
}
/// Inicia o registo em ficheiro. O valor devolvido tem de viver tanto como a aplicação.
pub fn init_logging(dir: &Path, level: &str) -> Option<tracing_appender::non_blocking::WorkerGuard> {
    std::fs::create_dir_all(dir).ok()?;
    let (w, guard) = tracing_appender::non_blocking(tracing_appender::rolling::daily(dir, "flowdesk.log"));
    let (f, handle) = reload::Layer::new(filter(level));
    tracing_subscriber::registry().with(f).with(tracing_subscriber::fmt::layer().json().flatten_event(true).with_writer(w)).try_init().ok()?;
    let _ = LEVEL.set(handle);
    Some(guard)
}
pub fn set_level(level: &str) {
    if let Some(h) = LEVEL.get() {
        let _ = h.reload(filter(level));
    }
}
fn log_files(dir: &Path) -> Vec<std::path::PathBuf> {
    let mut v: Vec<_> = std::fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.file_name().is_some_and(|n| n.to_string_lossy().starts_with("flowdesk.log")))
        .collect();
    v.sort();
    v
}
/// Elimina logs antigos; o de hoje está em uso e mantém-se.
pub fn clear_logs(dir: &Path) -> Result<()> {
    let mut v = log_files(dir);
    v.pop();
    for f in v {
        std::fs::remove_file(f)?;
    }
    Ok(())
}
pub fn rotate_logs(dir: &Path, days: u64) {
    for f in log_files(dir) {
        if f.metadata().ok().and_then(|m| m.modified().ok()).and_then(|t| t.elapsed().ok()).is_some_and(|a| a.as_secs() > days * 86_400) {
            let _ = std::fs::remove_file(f);
        }
    }
}

crate::ipc! {
    struct LocationHealth { id: String, name: String, status: String, detail: Option<String> }
    struct Diagnostics {
        version: String, os: String, arch: String, db_path: String, db_size: u64, db_ok: bool, schema_version: i64, journal_mode: String, watcher_active: bool, watched_locations: usize, ai: AiStatus, locations: Vec<LocationHealth>,
        running_tasks: usize, recent_errors: Vec<LogLine>, disk_available: Option<u64>, last_backup_at: Option<String>, on_battery: Option<bool>,
    }
}

impl Engine {
    pub fn logs(&self, level: Option<&str>, limit: usize) -> Result<Vec<LogLine>> {
        let rank = |l: &str| ["TRACE", "DEBUG", "INFO", "WARN", "ERROR"].iter().position(|x| x.eq_ignore_ascii_case(l)).unwrap_or(0);
        let min = level.map_or(0, rank);
        let mut out = vec![];
        for f in log_files(&self.log_dir).iter().rev().take(5) {
            let text = String::from_utf8_lossy(&std::fs::read(f)?).into_owned();
            for l in text.lines().rev() {
                let Ok(serde_json::Value::Object(mut m)) = serde_json::from_str(l) else { continue };
                let mut take = |k: &str| m.remove(k).and_then(|v| v.as_str().map(String::from)).unwrap_or_default();
                let (timestamp, level, target, mut message) = (take("timestamp"), take("level"), take("target"), take("message"));
                if rank(&level) < min {
                    continue;
                }
                for (k, v) in m {
                    message.push_str(&format!(" {k}={}", v.as_str().map_or_else(|| v.to_string(), String::from)));
                }
                out.push(LogLine { timestamp, level, target, message: redact(&message) });
                if out.len() >= limit.min(5000) {
                    return Ok(out);
                }
            }
        }
        Ok(out)
    }
    pub fn check_database(&self) -> bool {
        database::integrity_ok(&self.db.lock())
    }
    pub fn diagnostics(&self, version: &str) -> Result<Diagnostics> {
        let locs = self.locations()?;
        let journal_mode = self.db.lock().query_row("PRAGMA journal_mode", [], |r| r.get(0))?;
        Ok(Diagnostics {
            version: version.into(),
            os: self.platform.os_version(),
            arch: std::env::consts::ARCH.into(),
            db_path: self.db.path.to_string_lossy().into(),
            db_size: std::fs::metadata(&self.db.path).map_or(0, |m| m.len()),
            db_ok: self.check_database(),
            schema_version: database::schema_version(),
            journal_mode,
            watcher_active: !self.monitoring_paused() && locs.iter().any(|l| l.enabled && !["off", "manual"].contains(&l.settings.watch.mode.as_str())),
            watched_locations: self.watch.watched_count(),
            ai: self.ai.status(self)?,
            locations: locs.into_iter().map(|l| LocationHealth { id: l.id, name: l.name, status: l.status, detail: l.status_detail }).collect(),
            running_tasks: self.tasks.active(),
            recent_errors: self.logs(Some("ERROR"), 20)?,
            disk_available: self.platform.volume(&self.data_dir).ok().map(|v| v.available),
            last_backup_at: self.backups()?.iter().find(|b| !b.other_mac).map(|b| b.created_at.clone()),
            on_battery: self.platform.on_battery(),
        })
    }
    /// Relatório exportável: sem caminhos pessoais, chaves nem conteúdo.
    pub fn diagnostics_export(&self, version: &str) -> Result<Vec<u8>> {
        let mut v = serde_json::to_value(self.diagnostics(version)?)?;
        v["logs"] = serde_json::to_value(self.logs(None, 1000)?)?;
        if let Some(l) = v["locations"].as_array_mut() {
            for (i, x) in l.iter_mut().enumerate() {
                x["name"] = format!("localização {}", i + 1).into();
            }
        }
        let mut s = serde_json::to_string_pretty(&v)?;
        if let Some(h) = self.platform.home() {
            s = s.replace(&*h.to_string_lossy(), "~");
        }
        // Os erros podem citar pastas do utilizador: nenhum caminho sai no relatório.
        static PATHS: std::sync::LazyLock<regex::Regex> =
            std::sync::LazyLock::new(|| regex::Regex::new(r#"(?:~|/Users|/Volumes|/private|/var|/tmp)/[^"\\]*"#).expect("padrão integrado"));
        s = PATHS.replace_all(&s, "[caminho]").into_owned();
        Ok(s.into_bytes())
    }
}
