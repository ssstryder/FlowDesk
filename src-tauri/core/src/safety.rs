//! Proteções. As críticas não podem ser desativadas; as de perfil e do utilizador só acrescentam restrições.
use crate::domain::{Exclusion, Profile, Reason};
use crate::errors::{Result, err};
use crate::filesystem::names;
use crate::platform::{FileKind, FsMeta, Platform};
use parking_lot::Mutex;
use regex::Regex;
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};

/// Um projeto que apareça numa pasta a meio de uma execução é notado ao fim deste tempo.
const MARKER_MEMORY: Duration = Duration::from_secs(1);

const PACKAGES: &[&str] = &[
    "app",
    "bundle",
    "framework",
    "plugin",
    "kext",
    "prefpane",
    "saver",
    "qlgenerator",
    "mdimporter",
    "component",
    "vst",
    "vst3",
    "photoslibrary",
    "photolibrary",
    "aplibrary",
    "migratedphotolibrary",
    "musiclibrary",
    "tvlibrary",
    "imovielibrary",
    "fcpbundle",
    "logicx",
    "band",
    "garageband",
    "theater",
    "sparsebundle",
    "backupdb",
    "pkg",
    "mpkg",
    "rtfd",
    "pages",
    "numbers",
    "key",
    "xcodeproj",
    "xcworkspace",
    "playground",
    "xcarchive",
    "dsym",
    "appex",
    "xpc",
    "wdgt",
    "lrdata",
    "lrlibrary",
    "cocatalog",
    "utm",
    "pvm",
    "vmwarevm",
    "vbox",
    "dvdmedia",
    "scptd",
    "workflow",
    "action",
    "download",
    "sketch",
    "graffle",
    "scriv",
    "bdmv",
    "noindex",
];
const INCOMPLETE: &[&str] = &["crdownload", "part", "partial", "download", "opdownload", "aria2", "!ut", "filepart", "bc!", "icloud"];
const TEMPORARY: &[&str] = &["tmp", "temp", "swp", "swo", "lock", "lck", "pid"];
const DATABASES: &[&str] = &[
    "db",
    "sqlite",
    "sqlite3",
    "db3",
    "db-wal",
    "db-shm",
    "sqlite-wal",
    "sqlite-shm",
    "sqlite-journal",
    "db-journal",
    "mdb",
    "accdb",
    "realm",
    "fdb",
    "mdf",
    "ldf",
    "ibd",
    "myd",
    "myi",
    "kdbx",
    "pst",
    "ost",
];
const VMS: &[&str] = &["vmdk", "vdi", "vhd", "vhdx", "qcow", "qcow2", "hdd", "nvram", "vmem", "vmss", "vmsn", "ova", "ovf"];
const MARKERS: &[&str] = &[
    "package.json",
    "cargo.toml",
    "pyproject.toml",
    "requirements.txt",
    "go.mod",
    "pom.xml",
    "build.gradle",
    "build.gradle.kts",
    "gemfile",
    "composer.json",
    "pubspec.yaml",
    "package.swift",
    "cmakelists.txt",
    "makefile",
    "deno.json",
    "mix.exs",
    "setup.py",
    "podfile",
    "docker-compose.yml",
    "dockerfile",
];
const DEV_DIRS: &[&str] =
    &["node_modules", ".venv", "venv", "target", ".cargo", ".idea", ".vscode", ".next", ".git", ".github", "build", "dist", "__pycache__", "deriveddata", ".gradle"];
const RAW: &[&str] = &[
    "cr2",
    "cr3",
    "crw",
    "nef",
    "nrw",
    "arw",
    "srf",
    "sr2",
    "raf",
    "orf",
    "rw2",
    "dng",
    "pef",
    "raw",
    "3fr",
    "iiq",
    "xmp",
    "aae",
    "lrcat",
    "lrcat-data",
    "lrprev",
    "cosessiondb",
    "thm",
    "dop",
    "pp3",
];

/// Perfis integrados. As entradas do perfil padrão são apenas as proteções críticas, sempre ativas.
pub fn builtin_profiles() -> Vec<Profile> {
    let e = |kind: &str, vals: &[&str]| vals.iter().map(|v| Exclusion { kind: kind.into(), value: v.to_string() }).collect::<Vec<_>>();
    let p = |id: &str, name: &str, entries, cats: &[&str], ai| Profile {
        id: id.into(),
        name: name.into(),
        builtin: true,
        entries,
        protected_categories: cats.iter().map(|c| c.to_string()).collect(),
        ai_excluded: ai,
    };
    vec![
        p("default", "Padrão", vec![], &[], false),
        p(
            "developer",
            "Programador",
            [e("folder", DEV_DIRS), e("extension", &["env", "pem", "key", "p12", "mobileprovision", "lock"]), e("pattern", &["Dockerfile*", "Makefile", "docker-compose*"])]
                .concat(),
            &["projects.code"],
            false,
        ),
        p(
            "student",
            "Estudante",
            [e("pattern", &["*em curso*", "*wip*", "*rascunho*", "*draft*"]), e("folder", &["Faculdade", "Universidade", "University", "School", "Escola", "Tese", "Thesis"])]
                .concat(),
            &[],
            false,
        ),
        p("photographer", "Fotógrafo", [e("extension", RAW), e("folder", &["Lightroom", "Capture One", "Captures", "RAW"])].concat(), &[], false),
        p(
            "professional",
            "Profissional",
            [
                e("pattern", &["*confidencial*", "*confidential*"]),
                e("regex", &[r"(?i)\bnda\b"]),
                e("folder", &["Clientes", "Clients", "Projetos", "Projects", "Contabilidade", "Accounting"]),
                e("extension", &["pfx", "p12", "pem"]),
            ]
            .concat(),
            &["documents.contracts"],
            true,
        ),
    ]
}

enum Matcher {
    Folder(String),
    File(String),
    Ext(String),
    Re(Regex),
}

/// Converte um padrão com `*` e `?` numa expressão ancorada.
fn glob(p: &str) -> String {
    let body: String = p
        .chars()
        .map(|c| match c {
            '*' => ".*".to_string(),
            '?' => ".".to_string(),
            c => regex::escape(&c.to_string()),
        })
        .collect();
    format!("(?i)^{body}$")
}
pub fn compile_regex(p: &str) -> Result<Regex> {
    if p.len() > 500 {
        return err("invalid_input", "expressão demasiado longa");
    }
    regex::RegexBuilder::new(p).size_limit(1 << 20).build().or_else(|e| err("invalid_input", format!("expressão regular: {e}")))
}

pub struct ExclusionSet(Vec<(Matcher, String)>);
impl ExclusionSet {
    pub fn new(list: &[Exclusion]) -> Result<Self> {
        let mut v = Vec::new();
        for e in list {
            let raw = e.value.trim();
            if raw.is_empty() {
                return err("invalid_input", "exclusão vazia");
            }
            let m = match e.kind.as_str() {
                "folder" => Matcher::Folder(names::fold(raw.trim_end_matches('/'))),
                "file" => Matcher::File(names::fold(raw)),
                "extension" => Matcher::Ext(raw.trim_start_matches('.').to_lowercase()),
                "pattern" => Matcher::Re(compile_regex(&glob(raw))?),
                "regex" => Matcher::Re(compile_regex(raw)?),
                k => return err("invalid_input", k),
            };
            v.push((m, raw.to_string()));
        }
        Ok(Self(v))
    }
    /// Valor da exclusão que se aplica, se existir. Pastas e ficheiros aceitam nome ou caminho absoluto.
    pub fn find(&self, path: &Path, is_dir: bool) -> Option<&str> {
        let name = names::fold(&path.file_name().unwrap_or_default().to_string_lossy());
        let full = names::fold(&path.to_string_lossy());
        let ext = names::extension(&name);
        self.0
            .iter()
            .find(|(m, _)| match m {
                Matcher::Folder(f) => {
                    if f.starts_with('/') {
                        Path::new(&full).starts_with(f)
                    } else {
                        is_dir && &name == f
                    }
                }
                Matcher::File(f) => {
                    if f.starts_with('/') {
                        &full == f
                    } else {
                        !is_dir && &name == f
                    }
                }
                Matcher::Ext(e) => !is_dir && &ext == e,
                Matcher::Re(r) => r.is_match(&path.file_name().unwrap_or_default().to_string_lossy()),
            })
            .map(|(_, v)| v.as_str())
    }
}

pub struct Guard {
    pub platform: Arc<dyn Platform>,
    critical: Vec<PathBuf>,
    app_dirs: Vec<PathBuf>,
    user: ExclusionSet,
    profile: ExclusionSet,
    pub profile_data: Profile,
    nested: Vec<PathBuf>,
    markers: Mutex<HashMap<PathBuf, (Instant, Option<String>)>>,
}

pub fn is_package(name: &str) -> bool {
    PACKAGES.contains(&names::extension(name).as_str())
}
/// Nome (em minúsculas) que identifica um projeto.
fn is_marker(l: &str) -> bool {
    l == ".git" || MARKERS.contains(&l) || [".xcodeproj", ".xcworkspace", ".sln", ".csproj"].iter().any(|x| l.ends_with(x))
}
/// Marcador de projeto presente numa pasta.
pub fn project_marker(dir: &Path) -> Option<String> {
    for e in std::fs::read_dir(dir).ok()?.flatten() {
        let n = e.file_name().to_string_lossy().to_string();
        if is_marker(&n.to_lowercase()) {
            return Some(n);
        }
    }
    None
}
/// Critério mais exigente, para não bloquear uma pasta de transferências só por conter um `package.json` solto.
fn is_project_root(dir: &Path) -> bool {
    let has = |n: &str| dir.join(n).symlink_metadata().is_ok();
    has(".git") || (["node_modules", "src", "target", ".venv", "venv"].iter().any(|d| has(d)) && project_marker(dir).is_some())
}

impl Guard {
    pub fn new(platform: Arc<dyn Platform>, app_dirs: Vec<PathBuf>, profile: Profile, exclusions: &[Exclusion], nested: Vec<PathBuf>) -> Result<Self> {
        Ok(Self {
            critical: platform.critical_dirs(),
            app_dirs,
            user: ExclusionSet::new(exclusions)?,
            profile: ExclusionSet::new(&profile.entries)?,
            profile_data: profile,
            nested,
            platform,
            markers: Mutex::default(),
        })
    }

    /// Valida uma raiz (localização ou destino) antes de a autorizar ou utilizar.
    pub fn check_root(platform: &dyn Platform, app_dirs: &[PathBuf], root: &Path) -> std::result::Result<(), Reason> {
        // Pasta sintética do modo de desenvolvimento, criada pela própria aplicação.
        if app_dirs.iter().any(|d| root.starts_with(d.join("sandbox"))) {
            return Ok(());
        }
        let home = platform.home().and_then(|h| std::fs::canonicalize(h).ok());
        let broad = root.parent().is_none()
            || root == Path::new("/Users")
            || root == Path::new("/Volumes")
            || root.parent() == Some(Path::new("/Volumes"))
            || home.as_deref().is_some_and(|h| h.starts_with(root));
        if broad {
            return Err(Reason::new("system"));
        }
        if platform.critical_dirs().iter().any(|c| root.starts_with(c)) {
            // iCloud Drive vive em ~/Library/Mobile Documents e é uma escolha legítima.
            let icloud = home.as_deref().is_some_and(|h| root.starts_with(h.join("Library/Mobile Documents/com~apple~CloudDocs")));
            if !icloud {
                return Err(Reason::new("system"));
            }
        }
        if app_dirs.iter().any(|d| root.starts_with(d) || d.starts_with(root)) {
            return Err(Reason::new("flowdesk_data"));
        }
        let mut cur = Some(root);
        while let Some(d) = cur {
            if home.as_deref() == Some(d) || d.parent().is_none() {
                break;
            }
            if is_package(&d.file_name().unwrap_or_default().to_string_lossy()) {
                return Err(Reason::new("package"));
            }
            if is_project_root(d) {
                return Err(Reason::new("inside_project"));
            }
            cur = d.parent();
        }
        Ok(())
    }

    /// Categoria (ou uma acima dela) que o perfil manda deixar onde está.
    pub fn protects_category(&self, category: &str) -> bool {
        self.profile_data.protected_categories.iter().any(|p| category == p || category.strip_prefix(p.as_str()).is_some_and(|r| r.starts_with('.')))
    }
    /// `project_marker` com memória curta: cada movimentação pergunta pela mesma pasta de destino, que pode ter milhares de ficheiros.
    fn marker(&self, dir: &Path) -> Option<String> {
        let mut known = self.markers.lock();
        match known.get(dir) {
            Some((t, m)) if t.elapsed() < MARKER_MEMORY => m.clone(),
            _ => {
                let m = project_marker(dir);
                known.insert(dir.into(), (Instant::now(), m.clone()));
                m
            }
        }
    }
    /// Regras comuns a ficheiros e pastas.
    fn common(&self, path: &Path, m: &FsMeta) -> Option<Reason> {
        let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
        match m.kind {
            FileKind::Symlink => return Some(Reason::new("symlink")),
            FileKind::Other => return Some(Reason::new("not_regular")),
            _ => {}
        }
        let in_sandbox = self.app_dirs.iter().any(|d| path.starts_with(d.join("sandbox")));
        if !in_sandbox && self.app_dirs.iter().any(|d| path.starts_with(d)) {
            return Some(Reason::new("flowdesk_data"));
        }
        let icloud = path.to_string_lossy().contains("/Library/Mobile Documents/com~apple~CloudDocs/");
        if !in_sandbox && !icloud && self.critical.iter().any(|c| path.starts_with(c)) {
            return Some(Reason::new("system"));
        }
        if name.to_lowercase().ends_with(".icloud") || m.dataless {
            return Some(Reason::new("cloud_placeholder"));
        }
        if name.starts_with('.') || m.hidden_flag {
            return Some(Reason::new(if name == ".git" { "git" } else { "hidden" }));
        }
        if m.locked {
            return Some(Reason::new("locked"));
        }
        if let Some(v) = self.user.find(path, m.kind == FileKind::Dir) {
            return Some(Reason::with("user_exclusion", "value", v));
        }
        if let Some(v) = self.profile.find(path, m.kind == FileKind::Dir) {
            return Some(Reason::with("profile", "value", v));
        }
        None
    }

    /// Motivo para não entrar numa pasta, ou `None` se puder ser percorrida.
    pub fn check_dir(&self, path: &Path, m: &FsMeta) -> Option<Reason> {
        if let Some(r) = self.common(path, m) {
            return Some(r);
        }
        if self.nested.iter().any(|n| n == path) {
            return Some(Reason::new("nested_location"));
        }
        if is_package(&path.file_name().unwrap_or_default().to_string_lossy()) {
            return Some(Reason::new("package"));
        }
        self.marker(path).map(|k| if k == ".git" { Reason::new("git") } else { Reason::with("project", "marker", k) })
    }

    /// Motivo para não tocar num ficheiro. Não inclui a verificação de utilização, que é feita imediatamente antes de mover.
    pub fn check_file(&self, path: &Path, m: &FsMeta) -> Option<Reason> {
        let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
        let lower = name.to_lowercase();
        let ext = names::extension(&name);
        if let Some(r) = self.common(path, m) {
            return Some(r);
        }
        let e = ext.as_str();
        if INCOMPLETE.contains(&e) {
            return Some(Reason::new("incomplete_download"));
        }
        if TEMPORARY.contains(&e) || lower.starts_with("~$") || lower.ends_with('~') || lower.starts_with(".~lock") {
            return Some(Reason::new("temporary"));
        }
        if DATABASES.contains(&e) {
            return Some(Reason::new("database"));
        }
        if VMS.contains(&e) {
            return Some(Reason::new("virtual_machine"));
        }
        if is_marker(&lower) {
            return Some(Reason::with("project", "marker", name));
        }
        // Um pacote ainda a ser transferido pode ter um ficheiro companheiro `.part`/`.crdownload`.
        if ["part", "crdownload", "download", "aria2"].iter().any(|s| path.with_file_name(format!("{name}.{s}")).symlink_metadata().is_ok()) {
            return Some(Reason::new("incomplete_download"));
        }
        if self.platform.is_alias(path) {
            return Some(Reason::new("alias"));
        }
        None
    }
}
