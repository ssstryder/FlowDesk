//! Movimentação segura ao nível do sistema de ficheiros, incluindo falhas em cada ponto crítico.
use flowdesk_core::errors::{AppError, Result};
use flowdesk_core::filesystem::mover::{Hooks, MoveOutcome, MoveRequest, Point};
use flowdesk_core::platform::{self, Identity};
use parking_lot::Mutex;
use std::path::{Path, PathBuf};

type Action = Box<dyn Fn()>;
#[derive(Default)]
struct H {
    fail: Option<(Point, &'static str)>,
    act: Option<(Point, Action)>,
    intents: Mutex<Vec<(PathBuf, Option<PathBuf>)>>,
    created: Mutex<Vec<PathBuf>>,
}
impl Hooks for H {
    fn intent(&self, d: &Path, t: Option<&Path>) -> Result<()> {
        // A intenção chega sempre antes de o destino existir.
        assert!(d.symlink_metadata().is_err());
        self.intents.lock().push((d.into(), t.map(Into::into)));
        Ok(())
    }
    fn checkpoint(&self, p: Point) -> Result<()> {
        if let Some((_, f)) = self.act.as_ref().filter(|a| a.0 == p) {
            f();
        }
        match self.fail {
            Some((x, code)) if x == p => Err(AppError::new(code, "teste")),
            _ => Ok(()),
        }
    }
    fn folder_created(&self, p: &Path) {
        self.created.lock().push(p.into());
    }
}
struct T {
    _d: tempfile::TempDir,
    root: PathBuf,
}
impl T {
    fn new() -> Self {
        let d = tempfile::tempdir().unwrap();
        let root = std::fs::canonicalize(d.path()).unwrap();
        std::fs::create_dir_all(root.join("src")).unwrap();
        std::fs::create_dir_all(root.join("dst")).unwrap();
        std::fs::write(root.join("src/a.txt"), "original").unwrap();
        Self { _d: d, root }
    }
    fn p(&self, s: &str) -> PathBuf {
        self.root.join(s)
    }
    fn id(&self, s: &str) -> Identity {
        platform::current().metadata(&self.p(s)).unwrap().identity()
    }
    fn req(&self, copy: bool) -> MoveRequest {
        MoveRequest {
            source_root: self.p("src"),
            source: self.p("src/a.txt"),
            dest_root: self.p("dst"),
            dest_dir: self.p("dst/Documentos/Faturas"),
            name: "a.txt".into(),
            expected: self.id("src/a.txt"),
            force_copy: copy,
        }
    }
    fn go(&self, r: &MoveRequest, h: &H) -> Result<MoveOutcome> {
        platform::current().move_file(r, h)
    }
    fn read(&self, s: &str) -> String {
        std::fs::read_to_string(self.p(s)).unwrap()
    }
    fn files(&self, s: &str) -> Vec<String> {
        let mut v: Vec<_> = std::fs::read_dir(self.p(s)).map(|r| r.flatten().map(|e| e.file_name().to_string_lossy().into()).collect()).unwrap_or_default();
        v.sort();
        v
    }
}
const DEST: &str = "dst/Documentos/Faturas";

#[test]
fn moves_and_preserves_identity_in_volume() {
    let t = T::new();
    let r = t.req(false);
    let h = H::default();
    let o = t.go(&r, &h).unwrap();
    assert_eq!(o.identity.ino, r.expected.ino);
    assert_eq!(t.read("dst/Documentos/Faturas/a.txt"), "original");
    assert!(!t.p("src/a.txt").exists());
    assert_eq!(*h.created.lock(), [t.p("dst/Documentos"), t.p(DEST)]);
}

#[test]
#[cfg(unix)]
fn copy_path_preserves_content_dates_permissions_and_xattrs() {
    use std::os::unix::fs::PermissionsExt;
    let t = T::new();
    let src = t.p("src/a.txt");
    std::fs::set_permissions(&src, std::fs::Permissions::from_mode(0o640)).unwrap();
    xattr::set(&src, "com.apple.metadata:_kMDItemUserTags", b"etiqueta").unwrap();
    let before = std::fs::metadata(&src).unwrap();
    let r = t.req(true);
    let o = t.go(&r, &H::default()).unwrap();
    let after = std::fs::metadata(&o.dest).unwrap();
    assert_ne!(o.identity.ino, r.expected.ino);
    assert!(o.hash.is_some() && !src.exists());
    assert_eq!(after.modified().unwrap(), before.modified().unwrap());
    assert_eq!(after.permissions().mode() & 0o777, 0o640);
    assert_eq!(xattr::get(&o.dest, "com.apple.metadata:_kMDItemUserTags").unwrap().unwrap(), b"etiqueta");
    assert_eq!(t.files(DEST), ["a.txt"]);
}

#[test]
fn never_overwrites() {
    for copy in [false, true] {
        let t = T::new();
        std::fs::create_dir_all(t.p(DEST)).unwrap();
        std::fs::write(t.p("dst/Documentos/Faturas/a.txt"), "existente").unwrap();
        std::fs::write(t.p("dst/Documentos/Faturas/a (2).txt"), "outro").unwrap();
        let o = t.go(&t.req(copy), &H::default()).unwrap();
        assert!(o.renamed && o.dest.ends_with("a (3).txt"));
        assert_eq!((t.read("dst/Documentos/Faturas/a.txt"), t.read("dst/Documentos/Faturas/a (2).txt")), ("existente".into(), "outro".into()));
        assert_eq!(t.read("dst/Documentos/Faturas/a (3).txt"), "original");
    }
}

#[test]
fn file_appearing_at_destination_during_the_move_is_kept() {
    let t = T::new();
    let d = t.p("dst/Documentos/Faturas/a.txt");
    let once = std::sync::Once::new();
    let h = H { act: Some((Point::BeforeMove, Box::new(move || once.call_once(|| std::fs::write(&d, "intruso").unwrap())))), ..Default::default() };
    let o = t.go(&t.req(false), &h).unwrap();
    assert!(o.dest.ends_with("a (2).txt"));
    assert_eq!(t.read("dst/Documentos/Faturas/a.txt"), "intruso");
}

#[test]
fn source_changed_since_analysis_is_refused() {
    for copy in [false, true] {
        let t = T::new();
        let r = t.req(copy);
        std::fs::write(t.p("src/a.txt"), "conteúdo novo").unwrap();
        assert!(t.go(&r, &H::default()).unwrap_err().is("file_changed"));
        assert_eq!(t.read("src/a.txt"), "conteúdo novo");
        assert!(t.files(DEST).is_empty());
    }
}

#[test]
fn source_changed_during_copy_keeps_both_versions() {
    let t = T::new();
    let s = t.p("src/a.txt");
    let h = H { act: Some((Point::BeforeRemoveSource, Box::new(move || std::fs::write(&s, "editado entretanto").unwrap()))), ..Default::default() };
    assert!(t.go(&t.req(true), &h).unwrap_err().is("file_changed"));
    assert_eq!(t.read("src/a.txt"), "editado entretanto");
    assert_eq!(t.read("dst/Documentos/Faturas/a.txt"), "original");
}

#[test]
fn corrupted_copy_never_removes_the_source() {
    let t = T::new();
    let dir = t.p(DEST);
    let h = H {
        act: Some((
            Point::BeforeVerify,
            Box::new(move || {
                let tmp = std::fs::read_dir(&dir).unwrap().flatten().next().unwrap().path();
                std::fs::write(tmp, "corromp!").unwrap();
            }),
        )),
        ..Default::default()
    };
    assert!(t.go(&t.req(true), &h).unwrap_err().is("integrity_failed"));
    assert_eq!(t.read("src/a.txt"), "original");
    assert!(t.files(DEST).is_empty(), "o temporário tem de ser removido");
}

#[test]
fn crash_at_any_point_never_loses_the_file() {
    for copy in [false, true] {
        for p in [Point::BeforeMove, Point::DuringCopy, Point::BeforeVerify, Point::AfterMove, Point::BeforeRemoveSource] {
            let t = T::new();
            let h = H { fail: Some((p, "interrupted")), ..Default::default() };
            let r = t.go(&t.req(copy), &h);
            let all: Vec<String> =
                [t.p("src"), t.p(DEST)].iter().flat_map(std::fs::read_dir).flat_map(|d| d.flatten()).map(|e| std::fs::read_to_string(e.path()).unwrap()).collect();
            assert!(all.iter().any(|c| c == "original"), "perdido em {p:?} copy={copy}");
            if r.is_err() {
                assert!(!h.intents.lock().is_empty(), "sem intenção registada em {p:?}");
            }
        }
    }
}

#[test]
fn ordinary_failure_cleans_only_its_own_temp() {
    let t = T::new();
    std::fs::create_dir_all(t.p(DEST)).unwrap();
    std::fs::write(t.p("dst/Documentos/Faturas/.flowdesk-alheio.partial"), "x").unwrap();
    let h = H { fail: Some((Point::DuringCopy, "io_error")), ..Default::default() };
    assert!(t.go(&t.req(true), &h).is_err());
    assert_eq!(t.files(DEST), [".flowdesk-alheio.partial"]);
    assert_eq!(t.read("src/a.txt"), "original");
}

#[test]
#[cfg(unix)]
fn symlinks_are_never_followed() {
    use std::os::unix::fs::symlink;
    let t = T::new();
    std::fs::create_dir_all(t.p("fora")).unwrap();
    symlink(t.p("fora"), t.p("dst/Documentos")).unwrap();
    assert!(t.go(&t.req(false), &H::default()).unwrap_err().is("symlink"));
    assert!(t.files("fora").is_empty());
    // Origem que é um symlink.
    let t = T::new();
    std::fs::write(t.p("segredo"), "s").unwrap();
    symlink(t.p("segredo"), t.p("src/l.txt")).unwrap();
    let r = MoveRequest { source: t.p("src/l.txt"), expected: t.id("src/l.txt"), ..t.req(false) };
    assert!(t.go(&r, &H::default()).is_err());
    // Raiz substituída por um symlink depois de autorizada.
    let r = t.req(false);
    std::fs::rename(t.p("dst"), t.p("dst-antigo")).unwrap();
    symlink(t.p("src"), t.p("dst")).unwrap();
    assert!(t.go(&r, &H::default()).is_err());
    assert_eq!(t.read("src/a.txt"), "original");
}

#[test]
fn destination_outside_root_is_refused() {
    let t = T::new();
    for d in ["src", "dst/../src", "dst/Documentos/../../src"] {
        let r = MoveRequest { dest_dir: t.p(d), ..t.req(false) };
        assert!(t.go(&r, &H::default()).is_err(), "{d}");
    }
    for n in ["", ".", "..", "x/y", "../a.txt"] {
        assert!(t.go(&MoveRequest { name: n.into(), ..t.req(false) }, &H::default()).is_err(), "{n}");
    }
    assert_eq!(t.read("src/a.txt"), "original");
}

#[test]
#[cfg(unix)]
fn unwritable_destination_leaves_source() {
    use std::os::unix::fs::PermissionsExt;
    let t = T::new();
    std::fs::set_permissions(t.p("dst"), std::fs::Permissions::from_mode(0o555)).unwrap();
    let e = t.go(&t.req(false), &H::default()).unwrap_err();
    std::fs::set_permissions(t.p("dst"), std::fs::Permissions::from_mode(0o755)).unwrap();
    assert!(e.is("permission_denied"), "{e:?}");
    assert_eq!(t.read("src/a.txt"), "original");
}

#[test]
#[cfg(target_os = "macos")]
fn detects_files_open_in_other_processes() {
    let t = T::new();
    let p = platform::current();
    std::fs::write(t.p("src/livre.txt"), "x").unwrap();
    let mut c = std::process::Command::new("/usr/bin/tail").arg("-f").arg(t.p("src/a.txt")).stdout(std::process::Stdio::null()).spawn().unwrap();
    std::thread::sleep(std::time::Duration::from_millis(1300));
    let r = (p.in_use(&t.p("src/a.txt")), p.in_use(&t.p("src/livre.txt")));
    c.kill().unwrap();
    c.wait().unwrap();
    assert_eq!(r, (Some(true), Some(false)));
}

/// Dois volumes reais: cria uma imagem de disco pequena dentro da pasta temporária.
#[test]
#[cfg(target_os = "macos")]
fn real_cross_volume_move_and_full_disk() {
    use std::process::Command;
    let t = T::new();
    let (img, mnt) = (t.p("vol.dmg"), t.p("vol"));
    std::fs::create_dir(&mnt).unwrap();
    let run = |a: &[&str]| Command::new("/usr/bin/hdiutil").args(a).output().unwrap();
    let o = run(&["create", "-size", "24m", "-fs", "HFS+", "-volname", "FDTest", "-layout", "NONE", img.to_str().unwrap()]);
    assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
    let o = run(&["attach", "-nobrowse", "-noautoopen", "-mountpoint", mnt.to_str().unwrap(), img.to_str().unwrap()]);
    assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
        let r = MoveRequest { dest_root: mnt.clone(), dest_dir: mnt.join("Docs"), ..t.req(false) };
        let o = t.go(&r, &H::default()).unwrap();
        assert_ne!(o.identity.dev, r.expected.dev);
        assert_eq!(std::fs::read_to_string(&o.dest).unwrap(), "original");
        assert!(!t.p("src/a.txt").exists());
        std::fs::write(t.p("src/grande.bin"), vec![7u8; 30 << 20]).unwrap();
        let r = MoveRequest { source: t.p("src/grande.bin"), name: "grande.bin".into(), expected: t.id("src/grande.bin"), ..r };
        assert!(t.go(&r, &H::default()).unwrap_err().is("no_space"));
        assert!(t.p("src/grande.bin").exists() && !mnt.join("Docs/grande.bin").exists());
    }));
    let d = run(&["detach", "-force", mnt.to_str().unwrap()]);
    assert!(d.status.success());
    if let Err(e) = result {
        std::panic::resume_unwind(e);
    }
}
