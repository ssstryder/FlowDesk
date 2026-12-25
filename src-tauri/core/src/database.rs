//! SQLite: ligação única protegida por mutex, WAL e migrations versionadas.
use crate::errors::{AppError, Result, err};
use parking_lot::{Mutex, MutexGuard};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Serialize, de::DeserializeOwned};
use std::path::{Path, PathBuf};
use std::time::Duration;

const MIGRATIONS: &[&str] = &[include_str!("../migrations/0001_init.sql"), include_str!("../migrations/0002_similar.sql"), include_str!("../migrations/0003_indexes.sql")];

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

/// Nome temporário de uma cópia ainda por confirmar. Nunca termina em `.db`.
pub(crate) const PARTIAL: &str = ".partial";
/// Cópia consistente para um ficheiro novo: só recebe o nome final depois de completa e validada.
fn vacuum_into(c: &Mutex<Connection>, dest: &Path) -> Result<()> {
    if dest.symlink_metadata().is_ok() {
        return err("destination_exists", "backup já existe");
    }
    let mut tmp = dest.as_os_str().to_owned();
    tmp.push(PARTIAL);
    let tmp = PathBuf::from(tmp);
    let copy = || -> Result<()> {
        // Reserva o nome em modo exclusivo; o SQLite aceita um ficheiro vazio.
        let mut new = std::fs::OpenOptions::new();
        // Tem caminhos e histórico: só o próprio utilizador a pode ler, mesmo numa pasta partilhada.
        #[cfg(unix)]
        std::os::unix::fs::OpenOptionsExt::mode(&mut new, 0o600);
        new.write(true).create_new(true).open(&tmp)?;
        let done = c.lock().execute("VACUUM INTO ?1", [tmp.to_string_lossy()]);
        done.map_err(|e| if e.sqlite_error_code() == Some(rusqlite::ErrorCode::DiskFull) { AppError::new("no_space", e) } else { e.into() })?;
        // O VACUUM INTO não garante que a cópia já está em disco.
        std::fs::File::open(&tmp)?.sync_all()?;
        if !Connection::open_with_flags(&tmp, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).is_ok_and(|c| integrity_ok(&c)) {
            return Err(AppError::code("backup_invalid"));
        }
        rename_new(&tmp, dest)
    };
    copy().inspect_err(|e| {
        if !e.is("destination_exists") {
            let _ = std::fs::remove_file(&tmp);
        }
    })
}
fn rename_new(from: &Path, to: &Path) -> Result<()> {
    #[cfg(unix)]
    {
        use rustix::fs::{CWD, RenameFlags, renameat_with};
        use rustix::io::Errno;
        match renameat_with(CWD, from, CWD, to, RenameFlags::NOREPLACE) {
            // exFAT e alguns discos de rede não têm `rename` exclusivo: resta confirmar antes que o nome está livre.
            Err(Errno::NOTSUP | Errno::INVAL | Errno::NOSYS) => {}
            r => return Ok(r?),
        }
    }
    if to.symlink_metadata().is_ok() {
        return err("destination_exists", "backup já existe");
    }
    Ok(std::fs::rename(from, to)?)
}

impl Db {
    pub fn open(path: &Path) -> Result<Self> {
        let c = Connection::open(path)?;
        c.busy_timeout(Duration::from_secs(5))?;
        // FULL: o registo de intenção tem de estar em disco antes de o ficheiro ser movido.
        c.execute_batch("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA fullfsync=OFF; PRAGMA temp_store=MEMORY;")?;
        let v = version_of(&c)?;
        let c = Mutex::new(c);
        if v > 0 && v < schema_version() {
            // Nome único: uma cópia deixada por um arranque interrompido não pode impedir os seguintes.
            vacuum_into(&c, &path.with_extension(format!("pre-migration-v{v}-{}.db", chrono::Utc::now().format("%Y%m%dT%H%M%S%3f"))))?;
        }
        migrate(&mut c.lock())?;
        Ok(Self { conn: c, path: path.into() })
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
        vacuum_into(&self.conn, dest)
    }
    /// Substitui o conteúdo pelo de um backup já validado, com as migrations em falta e os ajustes de `prepare`.
    /// Tudo é feito primeiro em `tmp`: a base de dados em uso nunca chega a ter o conteúdo por ajustar.
    pub fn restore_from(&self, src: &Path, tmp: &Path, prepare: impl FnOnce(&Connection) -> Result<()>) -> Result<()> {
        let from = Connection::open_with_flags(src, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY)?;
        let v = version_of(&from)?;
        if v == 0 || v > schema_version() || !integrity_ok(&from) {
            return Err(AppError::code("backup_invalid"));
        }
        let run = || -> Result<()> {
            let mut t = Connection::open(tmp)?;
            rusqlite::backup::Backup::new(&from, &mut t)?.run_to_completion(512, Duration::ZERO, None)?;
            t.execute_batch("PRAGMA journal_mode=DELETE; PRAGMA foreign_keys=ON;")?;
            migrate(&mut t)?;
            prepare(&t)?;
            let mut c = self.lock();
            rusqlite::backup::Backup::new(&t, &mut c)?.run_to_completion(512, Duration::from_millis(1), None)?;
            Ok(c.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?)
        };
        let r = run();
        let _ = std::fs::remove_file(tmp);
        r
    }
}
