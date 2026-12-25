//! Índice de ficheiros das localizações autorizadas: só nomes e metadados, nunca conteúdo.
use crate::classifier::Classifier;
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result};
use crate::filesystem::names;
use crate::platform::{FileKind, FsMeta};
use crate::recovery::like;
use crate::safety::Guard;
use crate::tasks::{TaskCtx, TaskManager};
use rusqlite::{Row, params, types::Value};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;

const MAX_DEPTH: usize = 64;
const ARCHIVES: &str = "'zip','rar','7z','tar','gz','tgz','bz2','xz','zst','tar.gz','tar.bz2','tar.xz','tar.zst','cab'";
const COLS: &str = "id,location_id,path,name,extension,kind,size,allocated,created_at,modified_at,accessed_at,category_id,protected_reason";

pub(crate) fn file_row(r: &Row) -> rusqlite::Result<FileEntry> {
    let reason: Option<String> = r.get(12)?;
    Ok(FileEntry {
        id: r.get(0)?,
        location_id: r.get(1)?,
        path: r.get(2)?,
        name: r.get(3)?,
        extension: r.get(4)?,
        kind: r.get(5)?,
        size: r.get(6)?,
        allocated: r.get(7)?,
        created_at: r.get(8)?,
        modified_at: r.get(9)?,
        accessed_at: r.get(10)?,
        category_id: r.get(11)?,
        protected: reason.is_some(),
        protected_reason: reason,
    })
}
pub(crate) fn file_cols() -> &'static str {
    COLS
}
/// Limites para procurar tudo o que está abaixo de uma pasta usando o índice de `path`.
pub(crate) fn below(dir: &str) -> (String, String) {
    (format!("{dir}/"), format!("{dir}0"))
}

/// Tamanho agregado de uma pasta tratada como uma só entrada (pacote ou projeto).
fn tree_size(c: &TaskCtx, dir: &Path) -> Result<(u64, u64)> {
    let (mut size, mut alloc, mut n) = (0, 0, 0u32);
    let mut stack = vec![dir.to_path_buf()];
    while let Some(d) = stack.pop() {
        for f in std::fs::read_dir(&d).into_iter().flatten().flatten() {
            let Ok(m) = c.engine.platform.metadata(&f.path()) else { continue };
            match m.kind {
                FileKind::Dir => stack.push(f.path()),
                FileKind::File => {
                    size += m.size;
                    alloc += m.allocated;
                }
                _ => {}
            }
            n += 1;
            if n.is_multiple_of(512) {
                c.checkpoint()?;
            }
        }
    }
    Ok((size, alloc))
}

struct Entry {
    path: PathBuf,
    meta: FsMeta,
    kind: &'static str,
    reason: Option<String>,
}

fn walk(c: &TaskCtx, guard: &Guard, root: &Path, sink: &mut dyn FnMut(Entry) -> Result<()>) -> Result<()> {
    let mut stack = vec![(root.to_path_buf(), 0)];
    while let Some((dir, depth)) = stack.pop() {
        c.checkpoint()?;
        let rd = match std::fs::read_dir(&dir) {
            Ok(r) => r,
            Err(e) if dir == root => return Err(e.into()),
            Err(_) => {
                c.add_error();
                continue;
            }
        };
        for f in rd.flatten() {
            let path = f.path();
            let Ok(mut meta) = guard.platform.metadata(&path) else { continue };
            if meta.kind == FileKind::Dir {
                match guard.check_dir(&path, &meta) {
                    None if depth < MAX_DEPTH => stack.push((path, depth + 1)),
                    None => {}
                    Some(r) if ["package", "project", "git"].contains(&r.code.as_str()) => {
                        (meta.size, meta.allocated) = tree_size(c, &path)?;
                        sink(Entry { path, meta, kind: if r.code == "package" { "package" } else { "project" }, reason: Some(r.code) })?;
                    }
                    // Exclusões do utilizador, ocultos e localizações aninhadas ficam fora deste índice.
                    Some(_) => {}
                }
            } else if meta.kind == FileKind::File {
                let reason = guard.check_file(&path, &meta).map(|r| r.code);
                if reason.as_deref().is_some_and(|r| ["hidden", "user_exclusion", "flowdesk_data", "system"].contains(&r)) {
                    continue;
                }
                sink(Entry { path, meta, kind: "file", reason })?;
            }
        }
    }
    Ok(())
}

fn index_one(c: &TaskCtx, l: &Location, cl: &Classifier, placed: &HashMap<String, String>, done: &mut u64) -> Result<()> {
    let e = &c.engine;
    let guard = e.guard(l)?;
    let scan = new_id();
    let mut batch: Vec<Entry> = vec![];
    let flush = |batch: &mut Vec<Entry>| -> Result<()> {
        e.db.tx(|t| {
            // Um ficheiro inalterado mantém o hash já calculado.
            let mut q = t.prepare_cached("INSERT INTO file_index(location_id,path,parent,name,extension,kind,size,allocated,created_at,modified_at,accessed_at,dev,ino,nlink,mtime_ns,category_id,protected_reason,scan_id)
              VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?18)
              ON CONFLICT(path) DO UPDATE SET hash=CASE WHEN size=excluded.size AND mtime_ns=excluded.mtime_ns AND ino=excluded.ino THEN hash ELSE NULL END,
              location_id=excluded.location_id,name=excluded.name,extension=excluded.extension,kind=excluded.kind,size=excluded.size,allocated=excluded.allocated,created_at=excluded.created_at,modified_at=excluded.modified_at,
              accessed_at=excluded.accessed_at,dev=excluded.dev,ino=excluded.ino,nlink=excluded.nlink,mtime_ns=excluded.mtime_ns,category_id=excluded.category_id,protected_reason=excluded.protected_reason,scan_id=excluded.scan_id")?;
            for f in batch.drain(..) {
                let name = f.path.file_name().unwrap_or_default().to_string_lossy().into_owned();
                let path = f.path.to_string_lossy();
                let cat = match f.kind {
                    "project" => "projects.code".to_string(),
                    "package" if name.ends_with(".app") => "installers".into(),
                    _ => placed.get(path.as_ref()).cloned().unwrap_or_else(|| cl.quick(&name).category),
                };
                let ts = |t: Option<std::time::SystemTime>| t.map(|t| fmt_time(t.into()));
                q.execute(params![
                    l.id, path, f.path.parent().unwrap_or(&f.path).to_string_lossy(), name, names::extension(&name), f.kind, f.meta.size as i64, f.meta.allocated as i64, ts(f.meta.created), ts(f.meta.modified), ts(f.meta.accessed),
                    f.meta.dev as i64, f.meta.ino as i64, f.meta.nlink as i64, f.meta.mtime_ns, cat, f.reason, scan
                ])?;
            }
            Ok(())
        })
    };
    walk(c, &guard, Path::new(&l.path), &mut |f| {
        batch.push(f);
        *done += 1;
        if batch.len() >= 500 {
            flush(&mut batch)?;
            c.progress(*done);
        }
        Ok(())
    })?;
    flush(&mut batch)?;
    e.db.tx(|t| {
        t.execute("DELETE FROM file_index WHERE location_id=?1 AND scan_id<>?2", params![l.id, scan])?;
        t.execute("UPDATE locations SET last_scan_at=?2,file_count=(SELECT COUNT(*) FROM file_index WHERE location_id=?1),total_size=(SELECT COALESCE(SUM(size),0) FROM file_index WHERE location_id=?1) WHERE id=?1", params![l.id, now()])?;
        Ok(())
    })
}

pub(crate) fn run(c: &TaskCtx) -> Result<()> {
    let e = &c.engine;
    c.stage("indexing", None);
    let cl = e.classifier()?;
    let placed: HashMap<String, String> = {
        let db = e.db.lock();
        let mut q = db.prepare("SELECT dest_path,category_id FROM file_operations WHERE state='completed' AND category_id IS NOT NULL ORDER BY updated_at")?;
        q.query_map([], |r| Ok((r.get(0)?, r.get(1)?)))?.collect::<rusqlite::Result<_>>()?
    };
    let mut done = 0;
    for l in e.locations()?.into_iter().filter(|l| l.enabled && l.status != "missing") {
        match index_one(c, &l, &cl, &placed, &mut done) {
            Err(x) if x.is("permission_denied") || x.is("file_missing") => c.add_error(),
            r => r?,
        }
    }
    c.progress(done);
    for x in ["files", "locations", "categories"] {
        e.changed(x);
    }
    Ok(())
}

impl Engine {
    pub fn index_locations(self: &Arc<Self>) -> Result<String> {
        if let Some(t) = self.tasks.list().into_iter().find(|t| t.kind == "index" && t.state == "queued") {
            return Ok(t.id);
        }
        Ok(TaskManager::spawn(self, "index", None, run))
    }
    /// Atualiza o índice de seis em seis horas, se houver localizações e energia.
    pub(crate) fn schedule_index(self: &Arc<Self>) -> Result<()> {
        let limit = fmt_time(chrono::Utc::now() - chrono::Duration::hours(6));
        let stale: bool =
            self.db.lock().query_row("SELECT EXISTS(SELECT 1 FROM locations WHERE enabled=1 AND (last_scan_at IS NULL OR last_scan_at<?1))", [limit], |r| r.get(0))?;
        // Localizações sem acesso nunca atualizam a data: não insistir continuamente.
        let tried = self.db.get_setting::<String>("last_auto_index")?.is_some_and(|t| t > fmt_time(chrono::Utc::now() - chrono::Duration::hours(1)));
        if stale && !tried && self.tasks.active() == 0 && !(self.on_battery() && self.settings().performance.on_battery == "pause") {
            self.db.set_setting("last_auto_index", &now())?;
            self.index_locations()?;
        }
        Ok(())
    }

    pub fn files(&self, f: &FileFilter) -> Result<Page<FileEntry>> {
        let mut w = vec!["1=1".to_string()];
        let mut a: Vec<Value> = vec![];
        let mut add = |sql: &str, v: Value| {
            a.push(v);
            w.push(sql.replace('?', &format!("?{}", a.len())));
        };
        if let Some(v) = &f.location_id {
            add("location_id=?", v.clone().into());
        }
        if let Some(v) = &f.category_id {
            add("(category_id=? OR category_id LIKE ?||'.%')", v.clone().into());
        }
        if let Some(v) = &f.extension {
            add("extension=?", v.trim_start_matches('.').to_lowercase().into());
        }
        if let Some(v) = f.min_size {
            add("size>=?", v.into());
        }
        if let Some(v) = f.max_size {
            add("size<=?", v.into());
        }
        let date = match f.date_field.as_deref() {
            Some("created") => "created_at",
            Some("accessed") => "accessed_at",
            _ => "modified_at",
        };
        let days = |d: i64| fmt_time(chrono::Utc::now() - chrono::Duration::days(d.clamp(0, 36_500)));
        if let Some(v) = f.older_than_days {
            add(&format!("{date}<?"), days(v).into());
        }
        if let Some(v) = f.newer_than_days {
            add(&format!("{date}>=?"), days(v).into());
        }
        if let Some(v) = f.query.as_ref().filter(|q| !q.trim().is_empty()) {
            add("name LIKE ? ESCAPE '\\'", like(v.trim()).into());
        }
        match f.kind.as_deref() {
            Some("archive") => w.push(format!("kind='file' AND extension IN ({ARCHIVES})")),
            Some("file") => w.push("kind='file'".into()),
            _ => {}
        }
        let sort = match f.sort.as_deref() {
            Some("name") => "name COLLATE NOCASE",
            Some("created") => "created_at",
            Some("modified") => "modified_at",
            Some("accessed") => "accessed_at",
            _ => "size",
        };
        let dir = if f.desc.unwrap_or(true) { "DESC" } else { "ASC" };
        let w = w.join(" AND ");
        let c = self.db.lock();
        let total = c.query_row(&format!("SELECT COUNT(*) FROM file_index WHERE {w}"), rusqlite::params_from_iter(&a), |r| r.get(0))?;
        let mut q = c.prepare(&format!("SELECT {COLS} FROM file_index WHERE {w} ORDER BY {sort} {dir},id LIMIT {} OFFSET {}", f.limit.clamp(1, 1000), f.offset.max(0)))?;
        let items = q.query_map(rusqlite::params_from_iter(&a), file_row)?.collect::<rusqlite::Result<_>>()?;
        Ok(Page { items, total })
    }
    /// Remove do índice uma entrada que já não existe.
    pub fn forget(&self, path: &str) -> Result<()> {
        self.db.lock().execute("DELETE FROM file_index WHERE path=?1", [path])?;
        self.changed("files");
        Err(AppError::code("file_missing"))
    }
}
