//! Análise de armazenamento a partir do índice. Hard links contam uma só vez.
use crate::engine::Engine;
use crate::errors::Result;
use crate::index::below;
use crate::platform::VolumeInfo;
use std::collections::{BTreeMap, HashSet};
use std::path::{Path, PathBuf};

crate::ipc! {
    struct ByCategory { category_id: String, size: i64, count: i64 }
    struct ByExtension { extension: String, size: i64, count: i64 }
    struct ByLocation { location_id: String, size: i64, count: i64 }
    struct StorageNode { name: String, path: String, size: i64, allocated: i64, file_count: i64, is_dir: bool }
}
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageOverview {
    pub volumes: Vec<VolumeInfo>,
    pub indexed_size: i64,
    pub indexed_allocated: i64,
    pub indexed_files: i64,
    pub by_category: Vec<ByCategory>,
    pub by_extension: Vec<ByExtension>,
    pub by_location: Vec<ByLocation>,
    pub last_indexed_at: Option<String>,
}
/// Uma linha por ficheiro físico.
const UNIQUE: &str = "(SELECT size,allocated,kind,category_id,extension,location_id FROM file_index GROUP BY dev,ino)";

impl Engine {
    pub fn volumes(&self) -> Result<Vec<VolumeInfo>> {
        let mut seen = HashSet::new();
        Ok(self.location_paths()?.iter().filter_map(|(_, p)| self.platform.volume(p).ok()).filter(|v| seen.insert(v.mount_point.clone())).collect())
    }
    pub fn storage(&self) -> Result<StorageOverview> {
        let volumes = self.volumes()?;
        let c = self.db.lock();
        let group = |col: &str, extra: &str| -> Result<Vec<(String, i64, i64)>> {
            let mut q = c.prepare(&format!("SELECT {col},SUM(size),COUNT(*) FROM {UNIQUE} {extra} GROUP BY {col} ORDER BY 2 DESC LIMIT 60"))?;
            let v = q.query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?.collect::<rusqlite::Result<_>>()?;
            Ok(v)
        };
        let (indexed_size, indexed_allocated, indexed_files) =
            c.query_row(&format!("SELECT COALESCE(SUM(size),0),COALESCE(SUM(allocated),0),COUNT(*) FROM {UNIQUE}"), [], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?;
        Ok(StorageOverview {
            volumes,
            indexed_size,
            indexed_allocated,
            indexed_files,
            by_category: group("category_id", "")?.into_iter().map(|(category_id, size, count)| ByCategory { category_id, size, count }).collect(),
            by_extension: group("extension", "WHERE kind='file'")?.into_iter().map(|(extension, size, count)| ByExtension { extension, size, count }).collect(),
            by_location: group("location_id", "")?.into_iter().map(|(location_id, size, count)| ByLocation { location_id, size, count }).collect(),
            last_indexed_at: c.query_row("SELECT MAX(last_scan_at) FROM locations", [], |r| r.get(0))?,
        })
    }
    /// Um nível da estrutura; `None` devolve as localizações de topo.
    pub fn storage_children(&self, path: Option<&str>) -> Result<Vec<StorageNode>> {
        let bases: Vec<PathBuf> = match path {
            Some(p) => {
                self.authorize(p)?;
                return self.level(p);
            }
            None => self.location_paths()?.into_iter().map(|x| x.1).collect(),
        };
        let names: BTreeMap<String, String> = self.locations()?.into_iter().map(|l| (l.path, l.name)).collect();
        let mut out = vec![];
        for b in bases.iter().filter(|b| !bases.iter().any(|o| o != *b && b.starts_with(o))) {
            let p = b.to_string_lossy().to_string();
            let (lo, hi) = below(&p);
            let (size, allocated, file_count) = self.db.lock().query_row(
                "SELECT COALESCE(SUM(size),0),COALESCE(SUM(allocated),0),COUNT(*) FROM (SELECT size,allocated FROM file_index WHERE path>=?1 AND path<?2 GROUP BY dev,ino)",
                [lo, hi],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )?;
            out.push(StorageNode { name: names.get(&p).cloned().unwrap_or_else(|| p.clone()), path: p, size, allocated, file_count, is_dir: true });
        }
        out.sort_by_key(|n| std::cmp::Reverse(n.size));
        Ok(out)
    }
    fn level(&self, dir: &str) -> Result<Vec<StorageNode>> {
        let (lo, hi) = below(dir);
        let c = self.db.lock();
        let mut q = c.prepare("SELECT path,size,allocated,kind FROM file_index WHERE path>=?1 AND path<?2 GROUP BY dev,ino")?;
        let mut m: BTreeMap<String, StorageNode> = BTreeMap::new();
        for r in q.query_map([&lo, &hi], |r| Ok((r.get::<_, String>(0)?, r.get::<_, i64>(1)?, r.get::<_, i64>(2)?)))? {
            let (p, size, alloc) = r?;
            let rest = &p[lo.len()..];
            let (first, deeper) = rest.split_once('/').map_or((rest, false), |(f, _)| (f, true));
            let n = m.entry(first.into()).or_insert_with(|| StorageNode {
                name: first.into(),
                path: Path::new(dir).join(first).to_string_lossy().into(),
                size: 0,
                allocated: 0,
                file_count: 0,
                is_dir: deeper,
            });
            n.size += size;
            n.allocated += alloc;
            n.file_count += 1;
        }
        let mut v: Vec<_> = m.into_values().collect();
        v.sort_by_key(|n| std::cmp::Reverse(n.size));
        Ok(v)
    }
}
