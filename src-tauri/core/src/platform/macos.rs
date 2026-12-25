use super::*;
use crate::errors::{AppError, err};
use crate::filesystem::mover;
use std::os::macos::fs::MetadataExt;
use std::os::unix::fs::FileTypeExt;
use std::process::{Command, Stdio};

const UF_HIDDEN: u32 = 0x8000;
const UF_IMMUTABLE: u32 = 0x2;
const UF_APPEND: u32 = 0x4;
const SF_IMMUTABLE: u32 = 0x20000;
const SF_APPEND: u32 = 0x40000;
const SF_DATALESS: u32 = 0x4000_0000;
const KEYCHAIN_SERVICE: &str = "com.flowdesk.app";

/// Ficheiros (volume, inode) abertos por outros processos do utilizador.
///
/// Uma leitura de todos os processos demora o mesmo que perguntar por um só caminho; por isso é partilhada durante um
/// segundo. A janela é inofensiva: um `rename` não afeta quem já tem o ficheiro aberto e a identidade é sempre reverificada.
mod open_files {
    use std::collections::HashSet;
    use std::mem::{size_of, zeroed};
    use std::sync::Mutex;
    use std::time::{Duration, Instant};

    const PROC_PIDFDVNODEINFO: i32 = 1;
    #[repr(C)]
    struct VnodeFdInfo {
        file: [u64; 3],
        vnode: libc::vnode_info,
    }
    type Set = HashSet<(u32, u64)>;
    static CACHE: Mutex<Option<(Instant, Set)>> = Mutex::new(None);

    fn scan() -> Option<Set> {
        let mut set = Set::new();
        let mut pids = vec![0i32; 16_384];
        // SAFETY: o tamanho passado corresponde ao buffer.
        let n = unsafe { libc::proc_listallpids(pids.as_mut_ptr().cast(), (pids.len() * 4) as i32) };
        if n <= 0 {
            return None;
        }
        let me = std::process::id() as i32;
        for pid in pids[..(n as usize).min(pids.len())].iter().filter(|p| **p > 0 && **p != me) {
            // SAFETY: buffer nulo pede apenas o tamanho necessário.
            let need = unsafe { libc::proc_pidinfo(*pid, libc::PROC_PIDLISTFDS, 0, std::ptr::null_mut(), 0) };
            if need <= 0 {
                continue;
            }
            // SAFETY: proc_fdinfo só contém inteiros.
            let mut fds: Vec<libc::proc_fdinfo> = vec![unsafe { zeroed() }; need as usize / size_of::<libc::proc_fdinfo>() + 16];
            let bytes = (fds.len() * size_of::<libc::proc_fdinfo>()) as i32;
            // SAFETY: idem; `bytes` é a capacidade real.
            let got = unsafe { libc::proc_pidinfo(*pid, libc::PROC_PIDLISTFDS, 0, fds.as_mut_ptr().cast(), bytes) };
            for f in fds.iter().take(got.max(0) as usize / size_of::<libc::proc_fdinfo>()).filter(|f| f.proc_fdtype == libc::PROX_FDTYPE_VNODE as u32) {
                // SAFETY: estrutura de inteiros, preenchida pelo kernel e só usada se o tamanho devolvido coincidir.
                let mut info: VnodeFdInfo = unsafe { zeroed() };
                let size = size_of::<VnodeFdInfo>() as i32;
                if unsafe { libc::proc_pidfdinfo(*pid, f.proc_fd, PROC_PIDFDVNODEINFO, (&raw mut info).cast(), size) } == size {
                    set.insert((info.vnode.vi_stat.vst_dev, info.vnode.vi_stat.vst_ino));
                }
            }
        }
        Some(set)
    }
    pub fn contains(dev: u64, ino: u64) -> Option<bool> {
        let mut c = CACHE.lock().unwrap_or_else(std::sync::PoisonError::into_inner);
        if c.as_ref().is_none_or(|x| x.0.elapsed() > Duration::from_secs(1)) {
            *c = scan().map(|s| (Instant::now(), s));
        }
        c.as_ref().map(|x| x.1.contains(&(dev as u32, ino)))
    }
}

pub struct MacOs;

struct Keychain;
const ERR_ITEM_NOT_FOUND: i32 = -25300;
impl SecretStore for Keychain {
    fn has(&self, account: &str) -> Result<bool> {
        use security_framework::item::{ItemClass, ItemSearchOptions};
        match ItemSearchOptions::new().class(ItemClass::generic_password()).service(KEYCHAIN_SERVICE).account(account).load_attributes(true).search() {
            Ok(v) => Ok(!v.is_empty()),
            Err(e) if e.code() == ERR_ITEM_NOT_FOUND => Ok(false),
            Err(e) => err("keychain_error", e),
        }
    }
    fn get(&self, account: &str) -> Result<Option<String>> {
        match security_framework::passwords::get_generic_password(KEYCHAIN_SERVICE, account) {
            Ok(b) => Ok(String::from_utf8(b).ok()),
            Err(e) if e.code() == ERR_ITEM_NOT_FOUND => Ok(None),
            Err(e) => err("keychain_error", e),
        }
    }
    fn set(&self, account: &str, secret: &str) -> Result<()> {
        security_framework::passwords::set_generic_password(KEYCHAIN_SERVICE, account, secret.as_bytes()).map_err(|e| AppError::new("keychain_error", e))
    }
    fn delete(&self, account: &str) -> Result<()> {
        match security_framework::passwords::delete_generic_password(KEYCHAIN_SERVICE, account) {
            Err(e) if e.code() != ERR_ITEM_NOT_FOUND => err("keychain_error", e),
            _ => Ok(()),
        }
    }
}

/// Executa um utilitário fixo do sistema; os argumentos nunca passam por uma shell.
fn run(bin: &str, args: &[&std::ffi::OsStr]) -> Result<()> {
    let ok = Command::new(bin).args(args).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).status()?.success();
    if ok { Ok(()) } else { err("io_error", format!("{bin} falhou")) }
}
fn output(bin: &str, args: &[&str]) -> Option<String> {
    let o = Command::new(bin).args(args).stdin(Stdio::null()).output().ok()?;
    String::from_utf8(o.stdout).ok()
}

impl Platform for MacOs {
    fn metadata(&self, path: &Path) -> Result<FsMeta> {
        let m = std::fs::symlink_metadata(path)?;
        let t = m.file_type();
        let kind = if t.is_symlink() {
            FileKind::Symlink
        } else if t.is_dir() {
            FileKind::Dir
        } else if t.is_fifo() || t.is_socket() || t.is_block_device() || t.is_char_device() {
            FileKind::Other
        } else {
            FileKind::File
        };
        let flags = m.st_flags();
        Ok(FsMeta {
            kind,
            size: m.len(),
            allocated: m.st_blocks() * 512,
            dev: m.st_dev(),
            ino: m.st_ino(),
            nlink: m.st_nlink(),
            mtime_ns: m.st_mtime() * 1_000_000_000 + m.st_mtime_nsec(),
            created: m.created().ok(),
            modified: m.modified().ok(),
            accessed: m.accessed().ok(),
            changed: u64::try_from(m.st_ctime()).ok().map(|s| std::time::UNIX_EPOCH + std::time::Duration::new(s, m.st_ctime_nsec() as u32)),
            hidden_flag: flags & UF_HIDDEN != 0,
            locked: flags & (UF_IMMUTABLE | UF_APPEND | SF_IMMUTABLE | SF_APPEND) != 0,
            dataless: flags & SF_DATALESS != 0,
        })
    }
    fn move_file(&self, req: &MoveRequest, hooks: &dyn Hooks) -> Result<MoveOutcome> {
        mover::move_file(req, hooks)
    }
    fn exclusive_rename(&self, dir: &Path) -> bool {
        std::fs::File::open(dir).is_ok_and(|d| mover::exclusive_rename(&d))
    }
    fn remove_verified(&self, root: &Path, path: &Path, expected: Identity) -> Result<()> {
        mover::remove_verified(root, path, expected)
    }
    fn in_use(&self, path: &Path) -> Option<bool> {
        let m = std::fs::symlink_metadata(path).ok()?;
        open_files::contains(m.st_dev(), m.st_ino())
    }
    fn is_alias(&self, path: &Path) -> bool {
        // Bit kIsAlias nas Finder flags (bytes 8-9 de com.apple.FinderInfo).
        matches!(xattr::get(path, "com.apple.FinderInfo"), Ok(Some(v)) if v.len() >= 10 && v[8] & 0x80 != 0)
    }
    fn special_dir(&self, kind: &str) -> Option<PathBuf> {
        let sub = match kind {
            "desktop" => "Desktop",
            "downloads" => "Downloads",
            "documents" => "Documents",
            "pictures" => "Pictures",
            "movies" => "Movies",
            "music" => "Music",
            _ => return None,
        };
        // No macOS estes nomes em disco são fixos (só a apresentação é traduzida); a canonicalização resolve redirecionamentos.
        self.home().map(|h| h.join(sub))
    }
    fn home(&self) -> Option<PathBuf> {
        std::env::home_dir()
    }
    fn critical_dirs(&self) -> Vec<PathBuf> {
        let mut v: Vec<PathBuf> =
            ["/System", "/Library", "/Applications", "/usr", "/bin", "/sbin", "/etc", "/private/etc", "/private/var/db", "/private/var/root", "/opt", "/cores", "/dev", "/Network"]
                .iter()
                .map(PathBuf::from)
                .collect();
        if let Some(h) = self.home() {
            v.extend([h.join("Library"), h.join("Applications"), h.join(".Trash")]);
        }
        v
    }
    fn volume(&self, path: &Path) -> Result<VolumeInfo> {
        let s = rustix::fs::statvfs(path)?;
        let mut mount = PathBuf::from("/");
        if let Ok(rest) = path.strip_prefix("/Volumes")
            && let Some(first) = rest.components().next()
        {
            mount = Path::new("/Volumes").join(first);
        }
        Ok(VolumeInfo { mount_point: mount.to_string_lossy().into(), total: s.f_blocks * s.f_frsize, available: s.f_bavail * s.f_frsize })
    }
    fn open(&self, path: &Path) -> Result<()> {
        run("/usr/bin/open", &["--".as_ref(), path.as_os_str()])
    }
    fn reveal(&self, path: &Path) -> Result<()> {
        run("/usr/bin/open", &["-R".as_ref(), "--".as_ref(), path.as_os_str()])
    }
    fn quick_look(&self, path: &Path) -> Result<()> {
        let mut child = Command::new("/usr/bin/qlmanage").arg("-p").arg(path).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn()?;
        std::thread::spawn(move || {
            let _ = child.wait();
        });
        Ok(())
    }
    fn thumbnail(&self, path: &Path, tmp: &Path) -> Option<Vec<u8>> {
        let dir = tmp.join(uuid::Uuid::new_v4().to_string());
        std::fs::create_dir_all(&dir).ok()?;
        let child = Command::new("/usr/bin/qlmanage").args(["-t", "-s", "900", "-o"]).arg(&dir).arg(path).stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn();
        let mut data = None;
        if let Ok(mut c) = child {
            let start = std::time::Instant::now();
            loop {
                match c.try_wait() {
                    Ok(Some(_)) => break,
                    Ok(None) if start.elapsed().as_secs() < 8 => std::thread::sleep(std::time::Duration::from_millis(30)),
                    _ => {
                        let _ = c.kill();
                        let _ = c.wait();
                        break;
                    }
                }
            }
            data = std::fs::read_dir(&dir).ok().and_then(|mut d| d.next()?.ok()).and_then(|e| std::fs::read(e.path()).ok());
        }
        // Pasta temporária criada por esta função, dentro dos dados internos.
        let _ = std::fs::remove_dir_all(&dir);
        data
    }
    fn trash(&self, path: &Path) -> Result<()> {
        use objc2_foundation::{NSFileManager, NSString, NSURL};
        let text = path.to_str().ok_or_else(|| AppError::code("path_invalid"))?;
        let url = NSURL::fileURLWithPath(&NSString::from_str(text));
        NSFileManager::defaultManager().trashItemAtURL_resultingItemURL_error(&url, None).map_err(|e| AppError::new("trash_failed", e.localizedDescription()))
    }
    fn open_privacy_settings(&self) -> Result<()> {
        run("/usr/bin/open", &["x-apple.systempreferences:com.apple.preference.security?Privacy_FilesAndFolders".as_ref()])
    }
    fn on_battery(&self) -> Option<bool> {
        output("/usr/bin/pmset", &["-g", "batt"]).map(|s| s.contains("'Battery Power'"))
    }
    fn os_version(&self) -> String {
        format!("macOS {}", output("/usr/bin/sw_vers", &["-productVersion"]).unwrap_or_default().trim())
    }
    fn locale(&self) -> String {
        let langs = output("/usr/bin/defaults", &["read", "-g", "AppleLanguages"]).unwrap_or_default();
        langs.split('"').nth(1).unwrap_or("en").to_string()
    }
    fn secrets(&self) -> Arc<dyn SecretStore> {
        Arc::new(Keychain)
    }
}
