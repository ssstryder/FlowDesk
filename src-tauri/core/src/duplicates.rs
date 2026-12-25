//! Deteção de duplicados exatos: tamanho, extremidades e hash completo. Nunca elimina nada.
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::Result;
use crate::filesystem::hashing;
use crate::tasks::{TaskCtx, TaskManager};
use rusqlite::params;
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::Arc;

crate::ipc! {
    struct DuplicateEntry { path: String, name: String, location_id: String, created_at: Option<String>, modified_at: Option<String>, hard_link: bool }
    struct DuplicateGroup { id: String, size: i64, hash: String, reclaimable: i64, entries: Vec<DuplicateEntry> }
    struct DuplicateSummary { groups: i64, files: i64, reclaimable: i64, last_run_at: Option<String>, skipped_large: i64 }
}
struct File {
    id: i64,
    path: String,
    location: String,
    size: i64,
    key: (i64, i64),
    mtime: i64,
    created: Option<String>,
    modified: Option<String>,
    hash: Option<String>,
}

fn run(c: &TaskCtx) -> Result<()> {
    crate::index::run(c)?;
    let e = &c.engine;
    let max = (e.settings().performance.max_hash_size_mb as i64).saturating_mul(1 << 20);
    let files: Vec<File> = {
        let db = e.db.lock();
        let mut q = db.prepare("SELECT id,path,location_id,size,dev,ino,mtime_ns,created_at,modified_at,hash FROM file_index f WHERE kind='file' AND size>0 AND COALESCE(protected_reason,'') NOT IN ('cloud_placeholder','incomplete_download','temporary')
            AND size IN (SELECT size FROM file_index WHERE kind='file' GROUP BY size HAVING COUNT(*)>1) ORDER BY size DESC,path")?;
        q.query_map([], |r| {
            Ok(File {
                id: r.get(0)?,
                path: r.get(1)?,
                location: r.get(2)?,
                size: r.get(3)?,
                key: (r.get(4)?, r.get(5)?),
                mtime: r.get(6)?,
                created: r.get(7)?,
                modified: r.get(8)?,
                hash: r.get(9)?,
            })
        })?
        .collect::<rusqlite::Result<_>>()?
    };
    let skipped = files.iter().filter(|f| f.size > max).count() as i64;
    let files: Vec<File> = files.into_iter().filter(|f| f.size <= max).collect();
    c.stage("comparing", Some(files.len() as u64));
    let mut quick: HashMap<(i64, String), Vec<File>> = HashMap::new();
    for (i, f) in files.into_iter().enumerate() {
        c.checkpoint()?;
        c.progress(i as u64);
        match hashing::edges(Path::new(&f.path), f.size as u64) {
            Ok(h) => quick.entry((f.size, h)).or_default().push(f),
            Err(_) => c.add_error(),
        }
    }
    // Só interessam grupos com pelo menos dois ficheiros fisicamente distintos.
    quick.retain(|_, v| v.iter().map(|f| f.key).collect::<HashSet<_>>().len() > 1);
    let total: i64 = quick.values().flatten().filter(|f| f.hash.is_none()).map(|f| f.size).sum();
    c.stage("hashing", Some(total as u64));
    let mut bytes = 0u64;
    let mut groups: HashMap<(i64, String), Vec<File>> = HashMap::new();
    for mut f in quick.into_values().flatten() {
        let p = Path::new(&f.path).to_path_buf();
        if f.hash.is_none() {
            let h = hashing::full_path(&p, &mut |n| {
                bytes += n;
                c.progress(bytes);
                c.checkpoint()
            });
            match h {
                Ok(h) => f.hash = Some(h),
                Err(x) if x.is("cancelled") => return Err(x),
                Err(_) => {
                    c.add_error();
                    continue;
                }
            }
            // Se mudou durante a leitura, o hash não é de confiança.
            if !e.platform.metadata(&p).is_ok_and(|m| m.mtime_ns == f.mtime && m.size as i64 == f.size) {
                continue;
            }
            e.db.lock().execute("UPDATE file_index SET hash=?2 WHERE id=?1", params![f.id, f.hash])?;
        }
        let h = f.hash.clone().unwrap_or_default();
        groups.entry((f.size, h)).or_default().push(f);
    }
    c.stage("saving", None);
    e.db.tx(|t| {
        t.execute("DELETE FROM duplicate_entries", [])?;
        t.execute("DELETE FROM duplicate_groups", [])?;
        for ((size, hash), mut v) in groups {
            let distinct = v.iter().map(|f| f.key).collect::<HashSet<_>>().len() as i64;
            if distinct < 2 {
                continue;
            }
            v.sort_by(|a, b| a.created.cmp(&b.created).then_with(|| a.path.cmp(&b.path)));
            let id = new_id();
            t.execute("INSERT INTO duplicate_groups VALUES (?1,?2,?3,?4)", params![id, size, hash, size * (distinct - 1)])?;
            for f in &v {
                let linked = v.iter().filter(|o| o.key == f.key).count() > 1;
                t.execute("INSERT INTO duplicate_entries VALUES (?1,?2,?3,?4,?5,?6)", params![id, f.path, f.location, f.created, f.modified, linked])?;
            }
        }
        Ok(())
    })?;
    e.db.set_setting("duplicates_run", &(now(), skipped))?;
    e.changed("duplicates");
    Ok(())
}

impl Engine {
    pub fn find_duplicates(self: &Arc<Self>) -> Result<String> {
        Ok(TaskManager::spawn(self, "duplicates", None, run))
    }
    pub fn duplicate_summary(&self) -> Result<DuplicateSummary> {
        let last: Option<(String, i64)> = self.db.get_setting("duplicates_run")?;
        let c = self.db.lock();
        let (groups, reclaimable) = c.query_row("SELECT COUNT(*),COALESCE(SUM(reclaimable),0) FROM duplicate_groups", [], |r| Ok((r.get(0)?, r.get(1)?)))?;
        let files = c.query_row("SELECT COUNT(*) FROM duplicate_entries", [], |r| r.get(0))?;
        Ok(DuplicateSummary { groups, files, reclaimable, skipped_large: last.as_ref().map_or(0, |l| l.1), last_run_at: last.map(|l| l.0) })
    }
    pub fn duplicate_groups(&self, offset: i64, limit: i64) -> Result<Page<DuplicateGroup>> {
        let c = self.db.lock();
        let mut q = c.prepare("SELECT id,size,hash,reclaimable FROM duplicate_groups ORDER BY reclaimable DESC,id LIMIT ?1 OFFSET ?2")?;
        let mut items: Vec<DuplicateGroup> = q
            .query_map([limit.clamp(1, 200), offset.max(0)], |r| Ok(DuplicateGroup { id: r.get(0)?, size: r.get(1)?, hash: r.get(2)?, reclaimable: r.get(3)?, entries: vec![] }))?
            .collect::<rusqlite::Result<_>>()?;
        let mut q = c.prepare("SELECT path,location_id,created_at,modified_at,hard_link FROM duplicate_entries WHERE group_id=?1")?;
        for g in &mut items {
            g.entries = q
                .query_map([&g.id], |r| {
                    let path: String = r.get(0)?;
                    Ok(DuplicateEntry {
                        name: Path::new(&path).file_name().unwrap_or_default().to_string_lossy().into(),
                        path,
                        location_id: r.get(1)?,
                        created_at: r.get(2)?,
                        modified_at: r.get(3)?,
                        hard_link: r.get(4)?,
                    })
                })?
                .collect::<rusqlite::Result<_>>()?;
        }
        Ok(Page { items, total: c.query_row("SELECT COUNT(*) FROM duplicate_groups", [], |r| r.get(0))? })
    }
}
