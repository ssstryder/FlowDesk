//! Mapa do espaço em disco: percorre uma pasta, a pasta pessoal ou o disco inteiro e mostra o que ocupa espaço.
//! Só lê nomes e tamanhos, fica apenas em memória e nunca elimina: o utilizador escolhe o que vai para o Lixo.
use crate::classifier::categories;
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::filesystem::names;
use crate::platform::{FileKind, VolumeInfo};
use crate::safety::is_package;
use crate::tasks::{TaskCtx, TaskManager};
use parking_lot::{Condvar, Mutex};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::Arc;

crate::ipc! {
    struct SpaceItem { id: u32, name: String, path: String, kind: String, size: u64, files: u64, modified_at: Option<String>, /** Motivo para não se poder enviar para o Lixo. */ blocked: Option<String> }
    struct SpaceTile { id: Option<u32>, name: String, size: u64, kind: String, group: String, children: Vec<SpaceTile> }
    struct SpaceCrumb { id: u32, name: String }
    struct SpaceLevel { id: u32, path: String, size: u64, files: u64, crumbs: Vec<SpaceCrumb>, items: Vec<SpaceItem>, map: Vec<SpaceTile> }
    struct SpaceType { extension: String, group: String, size: u64, count: u64 }
    /// `level`: `safe` volta a ser criado sozinho, `rebuild` exige reinstalar ou recompilar, `review` só o utilizador sabe.
    struct SpaceSuggestion { kind: String, level: String, size: u64, count: u64, items: Vec<SpaceItem> }
    struct SpaceFailure { name: String, error: AppError }
    struct SpaceTrashOutcome { moved: u64, size: u64, failed: Vec<SpaceFailure> }
}
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpaceOverview {
    pub scan_id: String,
    pub root_path: String,
    pub scanned_at: String,
    pub size: u64,
    pub files: u64,
    pub folders: u64,
    pub unreadable: u64,
    pub volume: Option<VolumeInfo>,
    pub types: Vec<SpaceType>,
    pub largest: Vec<SpaceItem>,
    pub suggestions: Vec<SpaceSuggestion>,
}

/// Abaixo disto os ficheiros de uma pasta aparecem somados.
const SMALL: u64 = 1 << 20;
const DAY: i64 = 86_400;
const THREADS: usize = 6;

#[derive(Clone, Copy, PartialEq)]
enum Kind {
    File,
    Dir,
    Rest,
}
struct Node {
    name: Box<str>,
    parent: u32,
    kind: Kind,
    size: u64,
    logical: u64,
    files: u64,
    mtime_ns: i64,
    dev: u64,
    ino: u64,
    removed: bool,
}
pub struct Scan {
    id: String,
    root: PathBuf,
    at: String,
    folders: u64,
    unreadable: u64,
    nodes: Vec<Node>,
    children: Vec<Vec<u32>>,
    types: Vec<SpaceType>,
    largest: Vec<u32>,
    suggestions: Vec<(&'static str, &'static str, Vec<u32>)>,
}
#[derive(Default)]
struct Shared {
    queue: Vec<(u32, PathBuf)>,
    active: usize,
    nodes: Vec<Node>,
    links: HashSet<(u64, u64)>,
    types: HashMap<String, (u64, u64)>,
    unreadable: u64,
    files: u64,
    failed: Option<AppError>,
}

fn node(name: &str, parent: u32, kind: Kind) -> Node {
    Node { name: name.into(), parent, kind, size: 0, logical: 0, files: 0, mtime_ns: 0, dev: 0, ino: 0, removed: false }
}
fn group_of(name: &str) -> String {
    categories::by_extension(&names::extension(name)).map_or("other", |(c, _)| c.split('.').next().unwrap_or(c)).into()
}

fn worker(c: &TaskCtx, shared: &Mutex<Shared>, wake: &Condvar, devs: &HashSet<u64>, skip: &[&str]) {
    loop {
        let (id, dir) = {
            let mut s = shared.lock();
            loop {
                if s.failed.is_some() {
                    return;
                }
                if let Some(x) = s.queue.pop() {
                    s.active += 1;
                    break x;
                }
                if s.active == 0 {
                    wake.notify_all();
                    return;
                }
                wake.wait(&mut s);
            }
        };
        let r = c.checkpoint();
        let mut found = vec![];
        let mut readable = true;
        if r.is_ok() {
            match std::fs::read_dir(&dir) {
                Ok(rd) => {
                    for f in rd.flatten() {
                        let path = f.path();
                        if let Ok(m) = c.engine.platform.metadata(&path) {
                            found.push((path, m));
                        }
                    }
                }
                Err(_) => readable = false,
            }
        }
        let mut s = shared.lock();
        if let Err(e) = r {
            s.failed = Some(e);
        }
        s.unreadable += u64::from(!readable);
        let mut rest = node("", id, Kind::Rest);
        for (path, m) in found {
            let name = path.file_name().unwrap_or_default().to_string_lossy().into_owned();
            match m.kind {
                // Outros volumes não são deste disco, e abrir uma pasta que só existe na nuvem iria transferi-la.
                FileKind::Dir if devs.contains(&m.dev) && !m.dataless && !skip.iter().any(|x| Path::new(x) == path) => {
                    let n = s.nodes.len() as u32;
                    s.nodes.push(Node { dev: m.dev, ino: m.ino, mtime_ns: m.mtime_ns, ..node(&name, id, Kind::Dir) });
                    s.queue.push((n, path));
                }
                FileKind::File if m.nlink < 2 || s.links.insert((m.dev, m.ino)) => {
                    s.files += 1;
                    let t = s.types.entry(names::extension(&name)).or_default();
                    t.0 += m.allocated;
                    t.1 += 1;
                    if m.allocated >= SMALL {
                        s.nodes.push(Node { size: m.allocated, logical: m.size, files: 1, dev: m.dev, ino: m.ino, mtime_ns: m.mtime_ns, ..node(&name, id, Kind::File) });
                    } else {
                        rest.size += m.allocated;
                        rest.files += 1;
                    }
                }
                _ => {}
            }
        }
        if rest.files > 0 {
            s.nodes.push(rest);
        }
        s.active -= 1;
        c.progress(s.files);
        wake.notify_all();
    }
}

fn run(c: &TaskCtx, root: PathBuf) -> Result<()> {
    let e = &c.engine;
    c.stage("scanning", None);
    let m = e.platform.metadata(&root)?;
    if m.kind != FileKind::Dir {
        return Err(AppError::code("path_invalid"));
    }
    let mut devs = HashSet::from([m.dev]);
    let mut skip: Vec<&str> = vec![];
    if root == Path::new("/") {
        // No macOS os dados vivem num volume próprio, ligado à raiz; /System/Volumes repetiria tudo.
        skip = vec!["/System/Volumes", "/Volumes", "/dev", "/net", "/home"];
        if let Ok(d) = e.platform.metadata(Path::new("/System/Volumes/Data")) {
            devs.insert(d.dev);
        }
    }
    let first = Node { dev: m.dev, ino: m.ino, ..node(&root.file_name().map_or("/".into(), |n| n.to_string_lossy()), 0, Kind::Dir) };
    let shared = Mutex::new(Shared { nodes: vec![first], queue: vec![(0, root.clone())], ..Default::default() });
    let wake = Condvar::new();
    std::thread::scope(|s| {
        for _ in 0..THREADS {
            s.spawn(|| worker(c, &shared, &wake, &devs, &skip));
        }
    });
    let s = shared.into_inner();
    if let Some(x) = s.failed {
        return Err(x);
    }
    let mut nodes = s.nodes;
    // Um filho tem sempre um índice maior do que o pai: basta somar de trás para a frente.
    let mut children = vec![vec![]; nodes.len()];
    for i in (1..nodes.len()).rev() {
        let (p, size, logical, files) = (nodes[i].parent as usize, nodes[i].size, nodes[i].logical, nodes[i].files);
        nodes[p].size += size;
        nodes[p].logical += logical;
        nodes[p].files += files;
        children[p].push(i as u32);
    }
    for v in &mut children {
        v.sort_by_key(|i| std::cmp::Reverse(nodes[*i as usize].size));
    }
    let mut types: Vec<SpaceType> = s.types.into_iter().map(|(x, (size, count))| SpaceType { group: group_of(&format!("a.{x}")), extension: x, size, count }).collect();
    types.sort_by_key(|t| std::cmp::Reverse(t.size));
    types.truncate(40);
    let mut largest: Vec<u32> = (0..nodes.len() as u32).filter(|i| nodes[*i as usize].kind == Kind::File).collect();
    largest.sort_by_key(|i| std::cmp::Reverse(nodes[*i as usize].size));
    largest.truncate(200);
    let folders = nodes.iter().filter(|n| n.kind == Kind::Dir).count() as u64;
    let id = new_id();
    let mut scan = Scan { id: id.clone(), root, at: now(), folders, unreadable: s.unreadable, nodes, children, types, largest, suggestions: vec![] };
    scan.suggestions = scan.suggest(e);
    *e.space.lock() = Some(scan);
    c.result(&id);
    e.changed("space");
    Ok(())
}

/// Pastas dentro da pasta pessoal cujo conteúdo o sistema ou as ferramentas voltam a criar.
const REGENERATED: &[(&str, &str)] = &[
    ("Library/Caches", "caches"),
    ("Library/Logs", "logs"),
    ("Library/Developer/Xcode/DerivedData", "developer"),
    ("Library/Developer/Xcode/iOS DeviceSupport", "developer"),
    (".cache", "developer"),
    (".npm", "developer"),
    (".gradle/caches", "developer"),
    (".cargo/registry", "developer"),
];
const PERSONAL: &[&str] = &["Desktop", "Documents", "Downloads", "Movies", "Music", "Pictures", "Public", "Applications"];

impl Scan {
    fn path(&self, mut i: u32) -> PathBuf {
        let mut parts = vec![];
        while i != 0 {
            parts.push(&*self.nodes[i as usize].name);
            i = self.nodes[i as usize].parent;
        }
        parts.iter().rev().fold(self.root.clone(), |p, n| if n.is_empty() { p } else { p.join(n) })
    }
    fn alive(&self, mut i: u32) -> bool {
        loop {
            if self.nodes[i as usize].removed {
                return false;
            }
            if i == 0 {
                return true;
            }
            i = self.nodes[i as usize].parent;
        }
    }
    fn item(&self, i: u32, g: &Limits) -> SpaceItem {
        let n = &self.nodes[i as usize];
        let path = self.path(i);
        SpaceItem {
            id: i,
            name: n.name.to_string(),
            kind: kind_name(n.kind).into(),
            size: n.size,
            files: n.files,
            modified_at: (n.mtime_ns > 0).then(|| fmt_time(chrono::DateTime::from_timestamp_nanos(n.mtime_ns))),
            blocked: if n.kind == Kind::Rest { Some("rest".into()) } else { g.blocked(&path).map(Into::into) },
            path: path.to_string_lossy().into(),
        }
    }
    fn tiles(&self, i: u32, min: u64, depth: u32) -> Vec<SpaceTile> {
        let (mut out, mut rest) = (vec![], 0);
        for c in &self.children[i as usize] {
            let n = &self.nodes[*c as usize];
            if n.removed {
                continue;
            }
            if n.size < min || n.kind == Kind::Rest {
                rest += n.size;
                continue;
            }
            let children = if n.kind == Kind::Dir && depth > 0 { self.tiles(*c, min, depth - 1) } else { vec![] };
            out.push(SpaceTile {
                id: Some(*c),
                name: n.name.to_string(),
                size: n.size,
                kind: kind_name(n.kind).into(),
                group: if n.kind == Kind::Dir { String::new() } else { group_of(&n.name) },
                children,
            });
        }
        if rest > 0 {
            out.push(SpaceTile { id: None, name: String::new(), size: rest, kind: "rest".into(), group: "other".into(), children: vec![] });
        }
        out.sort_by_key(|t| std::cmp::Reverse(t.size));
        out
    }
    fn suggest(&self, e: &Engine) -> Vec<(&'static str, &'static str, Vec<u32>)> {
        let Ok(g) = e.space_limits() else { return vec![] };
        let Some(home) = g.home.clone() else { return vec![] };
        let mut m: Vec<(&'static str, &'static str, Vec<u32>)> =
            [("caches", "safe"), ("logs", "safe"), ("developer", "safe"), ("trash", "review"), ("dependencies", "rebuild"), ("installers", "review"), ("oldLarge", "review")]
                .map(|(k, l)| (k, l, vec![]))
                .into();
        let mut put = |kind: &str, i: u32| m.iter_mut().find(|x| x.0 == kind).expect("tipo").2.push(i);
        let now = chrono::Utc::now().timestamp();
        let mut stack = vec![(0u32, self.root.clone())];
        while let Some((i, path)) = stack.pop() {
            for c in &self.children[i as usize] {
                let n = &self.nodes[*c as usize];
                if n.kind == Kind::Rest || n.size < 10 * SMALL {
                    continue;
                }
                let p = path.join(&*n.name);
                let Ok(rel) = p.strip_prefix(&home) else {
                    if n.kind == Kind::Dir && home.starts_with(&p) {
                        stack.push((*c, p));
                    }
                    continue;
                };
                if n.kind == Kind::Dir {
                    if rel == Path::new(".Trash") {
                        put("trash", *c);
                    } else if let Some((_, kind)) = REGENERATED.iter().find(|(d, _)| rel.parent() == Some(Path::new(d))) {
                        if g.blocked(&p).is_none() {
                            put(kind, *c);
                        }
                    } else if (&*n.name == "node_modules" && path.join("package.json").is_file()) || (&*n.name == "target" && path.join("Cargo.toml").is_file()) {
                        if g.blocked(&p).is_none() {
                            put("dependencies", *c);
                        }
                    } else if !is_package(&n.name) {
                        stack.push((*c, p));
                    }
                } else if g.blocked(&p).is_none() && !REGENERATED.iter().any(|(d, _)| rel.starts_with(d)) {
                    let days = (now - n.mtime_ns / 1_000_000_000) / DAY;
                    if ["dmg", "pkg", "iso", "xip"].contains(&names::extension(&n.name).as_str()) {
                        if days >= 30 {
                            put("installers", *c);
                        }
                    } else if n.size >= 200 * SMALL && days >= 180 {
                        put("oldLarge", *c);
                    }
                }
            }
        }
        m
    }
}
fn kind_name(k: Kind) -> &'static str {
    match k {
        Kind::File => "file",
        Kind::Dir => "folder",
        Kind::Rest => "rest",
    }
}

/// O que o FlowDesk aceita enviar para o Lixo. O resto só se pode mostrar no Finder.
struct Limits {
    home: Option<PathBuf>,
    keep: Vec<PathBuf>,
}
impl Limits {
    fn blocked(&self, p: &Path) -> Option<&'static str> {
        if self.keep.iter().any(|k| k.starts_with(p)) || self.keep.iter().take(3).any(|k| p.starts_with(k)) {
            return Some("flowdesk");
        }
        let rel = match self.home.as_deref().map(|h| p.strip_prefix(h)) {
            Some(Ok(r)) => r,
            // Um disco externo não tem pastas do sistema, mas a sua raiz e o que está oculto ficam de fora.
            _ => match p.strip_prefix("/Volumes").ok().map(|r| r.components().skip(1).collect::<PathBuf>()) {
                Some(r) if r.components().next().is_some() => return if hidden(&r) { Some("hidden") } else { package(&r).then_some("package") },
                _ => return Some("system"),
            },
        };
        let mut parts = rel.components();
        let Some(first) = parts.next() else { return Some("system") };
        let first = first.as_os_str().to_string_lossy();
        if first == ".Trash" {
            return Some("trash");
        }
        if REGENERATED.iter().any(|(d, _)| rel.starts_with(d) && rel != Path::new(d)) {
            return None;
        }
        if first == "Library" || (parts.next().is_none() && PERSONAL.contains(&&*first)) {
            return Some("system");
        }
        if hidden(rel) {
            return Some("hidden");
        }
        package(rel).then_some("package")
    }
}
fn hidden(rel: &Path) -> bool {
    rel.components().any(|c| c.as_os_str().to_string_lossy().starts_with('.'))
}
fn package(rel: &Path) -> bool {
    rel.components().any(|c| is_package(&c.as_os_str().to_string_lossy()))
}

impl Engine {
    fn space_limits(&self) -> Result<Limits> {
        // As pastas internas vêm primeiro: nelas nada se toca; das localizações só se protege a própria pasta.
        let mut keep = vec![self.data_dir.clone(), self.log_dir.clone(), self.custom_backup_dir().unwrap_or_else(|| self.data_dir.clone())];
        keep.extend(self.stored_roots()?);
        Ok(Limits { home: self.platform.home().and_then(|h| std::fs::canonicalize(h).ok()), keep })
    }
    /// `home` ou `disk`; uma pasta concreta só chega aqui através do seletor nativo.
    pub fn scan_space(self: &Arc<Self>, target: &str) -> Result<String> {
        let root = match target {
            "home" => self.platform.home().ok_or_else(|| AppError::code("unsupported"))?,
            "disk" => PathBuf::from("/"),
            _ => return err("invalid_input", target),
        };
        self.scan_space_at(&root)
    }
    pub fn scan_space_at(self: &Arc<Self>, root: &Path) -> Result<String> {
        if self.tasks.list().iter().any(|t| t.kind == "space" && ["queued", "running", "paused"].contains(&t.state.as_str())) {
            return Err(AppError::code("task_busy"));
        }
        let root = std::fs::canonicalize(root)?;
        Ok(TaskManager::spawn(self, "space", None, move |c| run(c, root.clone())))
    }
    pub fn space_overview(&self) -> Result<Option<SpaceOverview>> {
        let g = self.space_limits()?;
        let s = self.space.lock();
        let Some(s) = s.as_ref() else { return Ok(None) };
        let suggestions = s
            .suggestions
            .iter()
            .filter_map(|(kind, level, ids)| {
                let mut ids: Vec<u32> = ids.iter().copied().filter(|i| s.alive(*i)).collect();
                ids.sort_by_key(|i| std::cmp::Reverse(s.nodes[*i as usize].size));
                let size = ids.iter().map(|i| s.nodes[*i as usize].size).sum();
                (!ids.is_empty()).then(|| SpaceSuggestion {
                    kind: (*kind).into(),
                    level: (*level).into(),
                    size,
                    count: ids.len() as u64,
                    items: ids.iter().take(100).map(|i| s.item(*i, &g)).collect(),
                })
            })
            .collect();
        Ok(Some(SpaceOverview {
            scan_id: s.id.clone(),
            root_path: s.root.to_string_lossy().into(),
            scanned_at: s.at.clone(),
            size: s.nodes[0].size,
            files: s.nodes[0].files,
            folders: s.folders,
            unreadable: s.unreadable,
            volume: self.platform.volume(&s.root).ok(),
            types: s.types.clone(),
            largest: s.largest.iter().filter(|i| s.alive(**i)).take(100).map(|i| s.item(*i, &g)).collect(),
            suggestions,
        }))
    }
    pub fn space_level(&self, scan_id: &str, id: u32) -> Result<SpaceLevel> {
        let g = self.space_limits()?;
        self.with_scan(scan_id, |s| {
            let n = s.nodes.get(id as usize).filter(|n| n.kind == Kind::Dir).ok_or_else(|| AppError::code("not_found"))?;
            if !s.alive(id) {
                return Err(AppError::code("file_missing"));
            }
            let mut crumbs = vec![];
            let mut i = id;
            loop {
                crumbs.push(SpaceCrumb { id: i, name: s.nodes[i as usize].name.to_string() });
                if i == 0 {
                    break;
                }
                i = s.nodes[i as usize].parent;
            }
            crumbs.reverse();
            Ok(SpaceLevel {
                id,
                path: s.path(id).to_string_lossy().into(),
                size: n.size,
                files: n.files,
                crumbs,
                items: s.children[id as usize].iter().filter(|c| !s.nodes[**c as usize].removed).take(500).map(|c| s.item(*c, &g)).collect(),
                map: s.tiles(id, (n.size / 500).max(1), 5),
            })
        })
    }
    pub fn space_reveal(&self, scan_id: &str, id: u32) -> Result<()> {
        let p = self.with_scan(scan_id, |s| s.nodes.get(id as usize).map(|_| s.path(id)).ok_or_else(|| AppError::code("not_found")))?;
        p.symlink_metadata()?;
        self.platform.reveal(&p)
    }
    /// Envia para o Lixo os itens que o utilizador escolheu e confirmou. Cada um é validado de novo contra o disco.
    pub fn space_trash(&self, scan_id: &str, ids: &[u32]) -> Result<SpaceTrashOutcome> {
        if ids.is_empty() || ids.len() > 500 {
            return err("invalid_input", "seleção");
        }
        let _all = self.tasks.exclusive()?;
        let g = self.space_limits()?;
        let mut out = SpaceTrashOutcome { moved: 0, size: 0, failed: vec![] };
        for id in ids {
            let r = self.with_scan(scan_id, |s| {
                let n = s.nodes.get(*id as usize).ok_or_else(|| AppError::code("not_found"))?;
                if n.removed || !s.alive(*id) {
                    return Ok(None);
                }
                let path = s.path(*id);
                if *id == 0 || n.kind == Kind::Rest || g.blocked(&path).is_some() {
                    return err("path_forbidden", &n.name);
                }
                Ok(Some((path, n.name.to_string(), n.kind, n.dev, n.ino, n.logical, n.mtime_ns, n.size)))
            })?;
            let Some((path, name, kind, dev, ino, logical, mtime, size)) = r else { continue };
            let check = || -> Result<()> {
                let parent = path.parent().ok_or_else(|| AppError::code("path_invalid"))?;
                // Um symlink colocado no caminho depois da análise levaria a outra pasta.
                if std::fs::canonicalize(parent)? != parent {
                    return err("symlink", "caminho alterado");
                }
                let m = self.platform.metadata(&path)?;
                let same = m.dev == dev && m.ino == ino && (kind == Kind::Dir && m.kind == FileKind::Dir || m.kind == FileKind::File && m.size == logical && m.mtime_ns == mtime);
                if !same {
                    return Err(AppError::code("file_changed"));
                }
                if kind == Kind::File && self.platform.in_use(&path) == Some(true) {
                    return Err(AppError::code("file_in_use"));
                }
                self.platform.trash(&path)
            };
            match check() {
                Ok(()) => {
                    out.moved += 1;
                    out.size += size;
                    if let Some(s) = self.space.lock().as_mut().filter(|s| s.id == scan_id) {
                        s.remove(*id);
                    }
                }
                Err(error) => out.failed.push(SpaceFailure { name, error }),
            }
        }
        tracing::info!(moved = out.moved, failed = out.failed.len(), "itens enviados para o Lixo pelo utilizador");
        self.changed("space");
        Ok(out)
    }
    /// Título, texto e botões da confirmação nativa.
    pub fn space_trash_prompt(&self, scan_id: &str, ids: &[u32]) -> Result<(String, String, String, String)> {
        let (names, size) = self.with_scan(scan_id, |s| {
            let v: Vec<&Node> = ids.iter().filter_map(|i| s.nodes.get(*i as usize)).filter(|n| !n.removed).collect();
            Ok((v.iter().map(|n| n.name.to_string()).collect::<Vec<_>>(), v.iter().map(|n| n.size).sum::<u64>()))
        })?;
        if names.is_empty() {
            return Err(AppError::code("not_found"));
        }
        let pt = self.portuguese();
        let mut list = names.iter().take(6).map(|n| format!("• {}", n.chars().take(60).collect::<String>())).collect::<Vec<_>>().join("\n");
        if names.len() > 6 {
            list.push_str(&format!("\n{} {}", if pt { "e mais" } else { "and" }, if pt { format!("{}", names.len() - 6) } else { format!("{} more", names.len() - 6) }));
        }
        let size = format!("{:.1} MB", size as f64 / 1e6);
        let size = if pt { size.replace('.', ",") } else { size };
        let texts = if pt {
            (
                "Mover para o Lixo?".into(),
                format!(
                    "{list}\n\nTotal: {size}. O espaço só fica livre quando esvaziares o Lixo. Se a pasta sincroniza com o iCloud, os itens saem também dos outros dispositivos."
                ),
                "Mover para o Lixo".into(),
                "Cancelar".into(),
            )
        } else {
            (
                "Move to Trash?".into(),
                format!("{list}\n\nTotal: {size}. The space is only freed when you empty the Trash. If the folder syncs with iCloud, the items also leave your other devices."),
                "Move to Trash".into(),
                "Cancel".into(),
            )
        };
        Ok(texts)
    }
    fn with_scan<T>(&self, id: &str, f: impl FnOnce(&Scan) -> Result<T>) -> Result<T> {
        match self.space.lock().as_ref().filter(|s| s.id == id) {
            Some(s) => f(s),
            None => Err(AppError::code("scan_expired")),
        }
    }
}
impl Scan {
    fn remove(&mut self, id: u32) {
        let n = &mut self.nodes[id as usize];
        n.removed = true;
        let (size, logical, files, mut i) = (n.size, n.logical, n.files, n.parent);
        loop {
            let p = &mut self.nodes[i as usize];
            p.size -= size;
            p.logical -= logical;
            p.files -= files;
            if i == 0 {
                break;
            }
            i = p.parent;
        }
    }
}
