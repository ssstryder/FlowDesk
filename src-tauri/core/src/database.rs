//! SQLite: ligação única protegida por mutex, WAL e migrations versionadas.
use crate::errors::{AppError, Result, err};
use parking_lot::{Mutex, MutexGuard};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Serialize, de::DeserializeOwned};
use std::path::{Path, PathBuf};
use std::time::Duration;

const MIGRATIONS: &[&str] = &[include_str!("../migrations/0001_init.sql"), include_str!("../migrations/0002_similar.sql")];

pub struct Db {
    conn: Mutex<Connection>,
    pub path: PathBuf,
}

pub fn schema_version() -> i64 {
    MIGRATIONS.len() as i64
}
pub fn version_of(c: &Connection) -> Result<i64> {
    let has: bool = c.query_row("SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE name='schema_migrations')", [], |r| r.get(0))?;
    if !has {
        return Ok(0);
    }
    Ok(c.query_row("SELECT COALESCE(MAX(version),0) FROM schema_migrations", [], |r| r.get(0))?)
}
pub fn integrity_ok(c: &Connection) -> bool {
    let quick = c.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0)).is_ok_and(|s| s == "ok");
    quick && c.prepare("PRAGMA foreign_key_check").and_then(|mut s| s.exists([])).is_ok_and(|bad| !bad)
}
fn migrate(c: &mut Connection) -> Result<()> {
    c.execute_batch("CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL) STRICT")?;
    let from = version_of(c)?;
    if from > schema_version() {
        return err("db_error", "base de dados criada por uma versão mais recente da FlowDesk");
    }
    for (i, sql) in MIGRATIONS.iter().enumerate().skip(from as usize) {
        let tx = c.transaction()?;
        tx.execute_batch(sql)?;
        tx.execute("INSERT INTO schema_migrations VALUES (?1, ?2)", params![i as i64 + 1, crate::domain::now()])?;
        tx.commit()?;
    }
    Ok(())
}

impl Db {
    pub fn open(path: &Path) -> Result<Self> {
        let mut c = Connection::open(path)?;
        c.busy_timeout(Duration::from_secs(5))?;
        // FULL: o registo de intenção tem de estar em disco antes de o ficheiro ser movido.
        c.execute_batch("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA fullfsync=OFF; PRAGMA temp_store=MEMORY;")?;
        let v = version_of(&c)?;
        if v > 0 && v < schema_version() {
            let bak = path.with_extension(format!("pre-migration-v{v}.db"));
            c.execute("VACUUM INTO ?1", [bak.to_string_lossy()])?;
        }
        migrate(&mut c)?;
        Ok(Self { conn: Mutex::new(c), path: path.into() })
    }
    pub fn lock(&self) -> MutexGuard<'_, Connection> {
        self.conn.lock()
    }
    pub fn tx<T>(&self, f: impl FnOnce(&rusqlite::Transaction) -> Result<T>) -> Result<T> {
        let mut c = self.lock();
        let tx = c.transaction()?;
        let r = f(&tx)?;
        tx.commit()?;
        Ok(r)
    }
    pub fn get_setting<T: DeserializeOwned>(&self, key: &str) -> Result<Option<T>> {
        let v: Option<String> = self.lock().query_row("SELECT value FROM app_settings WHERE key=?1", [key], |r| r.get(0)).optional()?;
        Ok(v.and_then(|s| serde_json::from_str(&s).ok()))
    }
    pub fn set_setting<T: Serialize>(&self, key: &str, value: &T) -> Result<()> {
        self.lock().execute("INSERT INTO app_settings VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value", params![key, serde_json::to_string(value)?])?;
        Ok(())
    }
    /// Cópia consistente para um ficheiro novo.
    pub fn backup_to(&self, dest: &Path) -> Result<()> {
        if dest.exists() {
            return err("destination_exists", "backup já existe");
        }
        self.lock().execute("VACUUM INTO ?1", [dest.to_string_lossy()])?;
        Ok(())
    }
    /// Substitui o conteúdo pelo de um backup já validado e aplica migrations em falta.
    pub fn restore_from(&self, src: &Path) -> Result<()> {
        let from = Connection::open_with_flags(src, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        let v = version_of(&from)?;
        if v == 0 || v > schema_version() || !integrity_ok(&from) {
            return Err(AppError::code("backup_invalid"));
        }
        let mut c = self.lock();
        rusqlite::backup::Backup::new(&from, &mut c)?.run_to_completion(512, Duration::from_millis(1), None)?;
        c.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
        migrate(&mut c)
    }
}
