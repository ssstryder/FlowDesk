//! Movimentação segura.
//!
//! Garantias:
//! - o caminho é percorrido componente a componente com `O_NOFOLLOW` a partir da raiz autorizada, por isso um symlink
//!   introduzido a meio não desvia a operação;
//! - o destino é criado com `RENAME_EXCL`: nunca se substitui um ficheiro, mesmo com processos concorrentes;
//! - entre volumes, a origem só é removida depois de a cópia estar persistida e verificada por hash.
use crate::errors::Result;
use crate::platform::Identity;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Point {
    BeforeMove,
    DuringCopy,
    AfterMove,
    BeforeVerify,
    BeforeRemoveSource,
}

/// Intenções comunicadas antes de tocar no disco. Um erro `interrupted` simula uma falha abrupta: não há limpeza.
pub trait Hooks {
    /// Destino (e temporário) que vai ser usado a seguir. Tem de ficar persistido antes de a função devolver.
    fn intent(&self, dest: &Path, temp: Option<&Path>) -> Result<()>;
    fn verifying(&self) -> Result<()> {
        Ok(())
    }
    fn checkpoint(&self, _p: Point) -> Result<()> {
        Ok(())
    }
    fn folder_created(&self, _path: &Path) {}
    /// Bytes já tratados numa cópia entre volumes (cópia e verificação). Um erro interrompe-a, com a origem intacta.
    fn copied(&self, _done: u64, _total: u64) -> Result<()> {
        Ok(())
    }
}

#[derive(Debug, Clone)]
pub struct MoveRequest {
    pub source_root: PathBuf,
    pub source: PathBuf,
    pub dest_root: PathBuf,
    pub dest_dir: PathBuf,
    pub name: String,
    pub expected: Identity,
    /// Usa o caminho entre volumes mesmo no mesmo volume (testes).
    pub force_copy: bool,
}
#[derive(Debug, Clone)]
pub struct MoveOutcome {
    pub dest: PathBuf,
    pub identity: Identity,
    pub hash: Option<String>,
    pub renamed: bool,
}

#[cfg(unix)]
const MAX_ATTEMPTS: u32 = 10_000;

#[cfg(unix)]
pub use imp::{exclusive_rename, move_file, remove_verified};

#[cfg(unix)]
mod imp {
    use super::*;
    use crate::errors::{AppError, err};
    use crate::filesystem::{hashing, names, paths};
    use rustix::fd::{AsFd, OwnedFd};
    use rustix::fs::{AtFlags, FileType, Mode, OFlags, RenameFlags, Stat};
    use rustix::io::Errno;
    use std::ffi::OsStr;
    use std::io::{Seek, SeekFrom};

    fn identity(s: &Stat) -> Identity {
        #[allow(clippy::unnecessary_cast)]
        Identity { dev: s.st_dev as u64, ino: s.st_ino as u64, size: s.st_size as u64, mtime_ns: s.st_mtime as i64 * 1_000_000_000 + s.st_mtime_nsec as i64 }
    }
    const DIR: OFlags = OFlags::RDONLY.union(OFlags::DIRECTORY).union(OFlags::NOFOLLOW).union(OFlags::CLOEXEC);

    /// Abre `dir` a partir de `root` sem seguir symlinks, criando as pastas em falta se `create`.
    fn open_beneath(root: &Path, dir: &Path, create: Option<&dyn Hooks>) -> Result<OwnedFd> {
        let rel = paths::relative(root, dir)?;
        let mut fd = rustix::fs::open(root, DIR, Mode::empty()).map_err(|e| if e == Errno::NOENT { AppError::code("location_missing") } else { e.into() })?;
        #[cfg(target_vendor = "apple")]
        {
            use std::os::unix::ffi::OsStrExt;
            let real = rustix::fs::getpath(&fd)?;
            if Path::new(OsStr::from_bytes(real.as_bytes())) != root {
                return err("symlink", "a raiz autorizada já não é o mesmo diretório");
            }
        }
        let mut walked = root.to_path_buf();
        for c in rel.components() {
            let c = c.as_os_str();
            walked.push(c);
            if let Some(h) = create {
                match rustix::fs::mkdirat(&fd, c, Mode::from_raw_mode(0o755)) {
                    Ok(()) => h.folder_created(&walked),
                    Err(Errno::EXIST) => {}
                    Err(e) => return Err(e.into()),
                }
            }
            fd = rustix::fs::openat(&fd, c, DIR, Mode::empty()).map_err(|e| match e {
                Errno::LOOP | Errno::NOTDIR => AppError::new("symlink", "componente do caminho não é uma pasta real"),
                e => e.into(),
            })?;
        }
        Ok(fd)
    }
    /// O volume garante `rename` sem substituir? Só pergunta ao sistema: não escreve nada.
    #[cfg(target_vendor = "apple")]
    pub fn exclusive_rename(dir: impl AsFd) -> bool {
        use std::os::fd::AsRawFd;
        #[repr(C, packed(4))]
        struct Reply {
            len: u32,
            caps: libc::vol_capabilities_attr_t,
        }
        // SAFETY: estruturas só com inteiros, para as quais zero é um valor válido.
        let (mut ask, mut got): (libc::attrlist, Reply) = unsafe { (std::mem::zeroed(), std::mem::zeroed()) };
        ask.bitmapcount = libc::ATTR_BIT_MAP_COUNT;
        ask.volattr = libc::ATTR_VOL_INFO | libc::ATTR_VOL_CAPABILITIES;
        // SAFETY: descritor válido durante a chamada e tamanho igual ao do buffer.
        let r = unsafe { libc::fgetattrlist(dir.as_fd().as_raw_fd(), (&raw mut ask).cast(), (&raw mut got).cast(), size_of::<Reply>(), 0) };
        let (caps, valid) = (got.caps.capabilities[libc::VOL_CAPABILITIES_INTERFACES], got.caps.valid[libc::VOL_CAPABILITIES_INTERFACES]);
        // Sem resposta, decide o próprio `rename`, que falha sem substituir nada.
        if r != 0 || valid & libc::VOL_CAP_INT_RENAME_EXCL == 0 || caps & libc::VOL_CAP_INT_RENAME_EXCL != 0 {
            return true;
        }
        // O FAT32 não o anuncia, mas cumpre-o.
        rustix::fs::fstatfs(dir).is_ok_and(|s| s.f_fstypename.iter().take_while(|c| **c != 0).map(|c| *c as u8).eq(*b"msdos"))
    }
    #[cfg(not(target_vendor = "apple"))]
    pub fn exclusive_rename(_: impl AsFd) -> bool {
        true
    }
    fn need_exclusive(dir: &OwnedFd) -> Result<()> {
        if exclusive_rename(dir) { Ok(()) } else { err("volume_unsupported", "o volume não garante movimentação sem substituição") }
    }
    fn stat(dir: &OwnedFd, name: &OsStr) -> Result<Stat> {
        Ok(rustix::fs::statat(dir, name, AtFlags::SYMLINK_NOFOLLOW)?)
    }
    fn exists(dir: &OwnedFd, name: &str) -> Result<bool> {
        match rustix::fs::statat(dir, name, AtFlags::SYMLINK_NOFOLLOW) {
            Ok(_) => Ok(true),
            Err(Errno::NOENT) => Ok(false),
            Err(e) => Err(e.into()),
        }
    }
    fn check(st: &Stat, expected: Identity) -> Result<()> {
        if FileType::from_raw_mode(st.st_mode) != FileType::RegularFile {
            return err("file_changed", "já não é um ficheiro normal");
        }
        if identity(st) != expected { err("file_changed", "o ficheiro mudou desde a análise") } else { Ok(()) }
    }
    fn split(path: &Path) -> Result<(&Path, &OsStr)> {
        match (path.parent(), path.file_name()) {
            (Some(p), Some(n)) => Ok((p, n)),
            _ => err("path_invalid", "sem nome"),
        }
    }

    pub fn move_file(req: &MoveRequest, hooks: &dyn Hooks) -> Result<MoveOutcome> {
        let (src_dir, src_name) = split(&req.source)?;
        if req.name.is_empty() || req.name.contains('/') || req.name == "." || req.name == ".." {
            return err("path_invalid", "nome de destino");
        }
        let sdir = open_beneath(&req.source_root, src_dir, None)?;
        let st = stat(&sdir, src_name)?;
        check(&st, req.expected)?;
        // Antes de criar pastas ou copiar o que quer que seja.
        need_exclusive(&open_beneath(&req.dest_root, &req.dest_root, None)?)?;
        let ddir = open_beneath(&req.dest_root, &req.dest_dir, Some(hooks))?;
        let same_volume = rustix::fs::fstat(&ddir)?.st_dev == st.st_dev;
        if same_volume && !req.force_copy { rename_in_volume(req, hooks, &sdir, src_name, &ddir) } else { copy_across(req, hooks, &sdir, src_name, &ddir) }
    }

    /// Tenta nomes sucessivos até um `rename` exclusivo ter sucesso.
    fn place(req: &MoveRequest, ddir: &OwnedFd, before: &dyn Fn(&Path) -> Result<()>, from_dir: &OwnedFd, from: &OsStr) -> Result<(String, u32)> {
        for n in 1..=MAX_ATTEMPTS {
            let name = names::numbered(&req.name, n);
            if exists(ddir, &name)? {
                continue;
            }
            before(&req.dest_dir.join(&name))?;
            match rustix::fs::renameat_with(from_dir, from, ddir, name.as_str(), RenameFlags::NOREPLACE) {
                Ok(()) => return Ok((name, n)),
                Err(Errno::EXIST) => continue,
                Err(Errno::NOTSUP | Errno::INVAL | Errno::NOSYS) => return err("volume_unsupported", "o volume não garante movimentação sem substituição"),
                Err(e) => return Err(e.into()),
            }
        }
        err("destination_exists", "demasiados conflitos de nome")
    }

    fn rename_in_volume(req: &MoveRequest, hooks: &dyn Hooks, sdir: &OwnedFd, src_name: &OsStr, ddir: &OwnedFd) -> Result<MoveOutcome> {
        let before = |dest: &Path| {
            hooks.intent(dest, None)?;
            hooks.checkpoint(Point::BeforeMove)?;
            // O registo no journal demora: volta a confirmar a identidade imediatamente antes do rename.
            check(&stat(sdir, src_name)?, req.expected)
        };
        let (name, n) = place(req, ddir, &before, sdir, src_name)?;
        let verify = || -> Result<Identity> {
            hooks.checkpoint(Point::AfterMove)?;
            hooks.verifying()?;
            hooks.checkpoint(Point::BeforeVerify)?;
            let got = identity(&stat(ddir, OsStr::new(&name))?);
            // No FAT32, um ficheiro vazio muda de inode ao mudar de sítio.
            let empty = got.size == 0 && Identity { ino: req.expected.ino, ..got } == req.expected;
            // Alguém trocou o ficheiro entre a verificação e o rename.
            if (got.dev, got.ino) != (req.expected.dev, req.expected.ino) && !empty { err("file_changed", "o ficheiro foi trocado durante a movimentação") } else { Ok(got) }
        };
        let got = match verify() {
            Ok(g) => g,
            Err(e) if e.is("interrupted") => return Err(e),
            // O ficheiro já mudou de sítio: devolve-o sem substituir nada; se não for possível, o utilizador decide.
            Err(e) => {
                return match rustix::fs::renameat_with(ddir, name.as_str(), sdir, src_name, RenameFlags::NOREPLACE) {
                    Ok(()) => Err(e),
                    Err(_) => err("move_unconfirmed", e.code),
                };
            }
        };
        let _ = rustix::fs::fsync(ddir);
        Ok(MoveOutcome { dest: req.dest_dir.join(&name), identity: got, hash: None, renamed: n > 1 })
    }

    fn copy_across(req: &MoveRequest, hooks: &dyn Hooks, sdir: &OwnedFd, src_name: &OsStr, ddir: &OwnedFd) -> Result<MoveOutcome> {
        need_exclusive(ddir)?;
        let vfs = rustix::fs::fstatvfs(ddir)?;
        let free = vfs.f_bavail * vfs.f_frsize;
        if free < req.expected.size.saturating_add(16 << 20) {
            return err("no_space", "espaço insuficiente no destino");
        }
        let temp = format!(".flowdesk-{}.partial", uuid::Uuid::new_v4());
        let temp_path = req.dest_dir.join(&temp);
        // Enquanto só existe o temporário, o journal aponta para ele: um ficheiro alheio com o mesmo nome nunca é confundido com o nosso.
        hooks.intent(&temp_path, Some(&temp_path))?;
        hooks.checkpoint(Point::BeforeMove)?;
        let result = copy_verified(req, hooks, sdir, src_name, ddir, &temp);
        let hash = match result {
            Ok(h) => h,
            Err(e) => {
                if !e.is("interrupted") && !e.is("destination_exists") {
                    // O temporário foi criado por nós em modo exclusivo; a origem continua intacta.
                    let _ = rustix::fs::unlinkat(ddir, temp.as_str(), AtFlags::empty());
                }
                return Err(e);
            }
        };
        let placed = place(req, ddir, &|dest| hooks.intent(dest, Some(&temp_path)), ddir, OsStr::new(&temp));
        let (name, n) = match placed {
            Ok(v) => v,
            Err(e) => {
                if !e.is("interrupted") {
                    let _ = rustix::fs::unlinkat(ddir, temp.as_str(), AtFlags::empty());
                }
                return Err(e);
            }
        };
        rustix::fs::fsync(ddir)?;
        let dest_id = identity(&stat(ddir, OsStr::new(&name))?);
        hooks.checkpoint(Point::AfterMove)?;
        hooks.checkpoint(Point::BeforeRemoveSource)?;
        // Última verificação: a origem tem de ser exatamente o ficheiro que foi copiado e verificado.
        check(&stat(sdir, src_name)?, req.expected).map_err(|_| AppError::new("file_changed", "a origem mudou durante a cópia; ambas as versões foram mantidas"))?;
        rustix::fs::unlinkat(sdir, src_name, AtFlags::empty())?;
        let _ = rustix::fs::fsync(sdir);
        Ok(MoveOutcome { dest: req.dest_dir.join(&name), identity: dest_id, hash: Some(hash), renamed: n > 1 })
    }

    fn copy_verified(req: &MoveRequest, hooks: &dyn Hooks, sdir: &OwnedFd, src_name: &OsStr, ddir: &OwnedFd, temp: &str) -> Result<String> {
        let sfd = rustix::fs::openat(sdir, src_name, OFlags::RDONLY | OFlags::NOFOLLOW | OFlags::CLOEXEC, Mode::empty())?;
        check(&rustix::fs::fstat(&sfd)?, req.expected)?;
        let tfd = rustix::fs::openat(ddir, temp, OFlags::RDWR | OFlags::CREATE | OFlags::EXCL | OFlags::NOFOLLOW | OFlags::CLOEXEC, Mode::from_raw_mode(0o600))?;
        hooks.checkpoint(Point::DuringCopy)?;
        let (mut s, mut t) = (std::fs::File::from(sfd), std::fs::File::from(tfd));
        // Cada byte passa três vezes: a cópia e a leitura de verificação de cada lado.
        let (mut done, total) = (0, req.expected.size);
        let mut tick = |n: u64| {
            done += n;
            hooks.copied((done / 3).min(total), total)
        };
        copy_all(&mut s, &mut t, &mut tick)?;
        #[cfg(target_vendor = "apple")]
        if rustix::fs::fcntl_fullfsync(t.as_fd()).is_err() {
            t.sync_all()?;
        }
        #[cfg(not(target_vendor = "apple"))]
        t.sync_all()?;
        hooks.verifying()?;
        hooks.checkpoint(Point::BeforeVerify)?;
        s.seek(SeekFrom::Start(0))?;
        t.seek(SeekFrom::Start(0))?;
        let a = hashing::full(&mut s, &mut tick)?;
        let b = hashing::full(&mut t, &mut tick)?;
        if a != b || t.metadata()?.len() != req.expected.size {
            return err("integrity_failed", "a cópia não corresponde ao original");
        }
        check_metadata(&s, &t)?;
        check(&rustix::fs::fstat(s.as_fd())?, req.expected)?;
        Ok(a)
    }

    fn copy_all(s: &mut std::fs::File, t: &mut std::fs::File, tick: &mut dyn FnMut(u64) -> Result<()>) -> Result<()> {
        use std::io::{Read, Write};
        let mut buf = vec![0u8; 1 << 20];
        loop {
            let n = s.read(&mut buf)?;
            if n == 0 {
                break;
            }
            t.write_all(&buf[..n])?;
            tick(n as u64)?;
        }
        copy_metadata(s, t)
    }
    /// Permissões, datas, ACL e atributos estendidos, depois do conteúdo para a data de modificação ser a do original.
    #[cfg(target_os = "macos")]
    fn copy_metadata(s: &std::fs::File, t: &std::fs::File) -> Result<()> {
        use std::os::fd::AsRawFd;
        // SAFETY: descritores válidos durante a chamada; estado nulo é permitido por fcopyfile(3).
        let r = unsafe { libc::fcopyfile(s.as_raw_fd(), t.as_raw_fd(), std::ptr::null_mut(), libc::COPYFILE_METADATA) };
        if r == 0 { Ok(()) } else { Err(std::io::Error::last_os_error().into()) }
    }
    #[cfg(not(target_os = "macos"))]
    fn copy_metadata(_: &std::fs::File, _: &std::fs::File) -> Result<()> {
        Ok(())
    }

    /// Confirma atributos estendidos (inclui resource forks e etiquetas do Finder).
    #[cfg(target_os = "macos")]
    fn check_metadata(s: &std::fs::File, t: &std::fs::File) -> Result<()> {
        use xattr::FileExt;
        for name in s.list_xattr()? {
            let n = name.to_string_lossy();
            // Geridos pelo próprio sistema; não são informação do utilizador.
            if n.starts_with("com.apple.provenance") || n.starts_with("com.apple.macl") || n.starts_with("com.apple.lastuseddate") || n.starts_with("com.apple.quarantine") {
                continue;
            }
            if s.get_xattr(&name)? != t.get_xattr(&name)? {
                return err("metadata_not_preserved", n);
            }
        }
        Ok(())
    }
    #[cfg(not(target_os = "macos"))]
    fn check_metadata(_: &std::fs::File, _: &std::fs::File) -> Result<()> {
        Ok(())
    }

    pub fn remove_verified(root: &Path, path: &Path, expected: Identity) -> Result<()> {
        let (dir, name) = split(path)?;
        let fd = open_beneath(root, dir, None)?;
        check(&stat(&fd, name)?, expected)?;
        Ok(rustix::fs::unlinkat(&fd, name, AtFlags::empty())?)
    }
}
