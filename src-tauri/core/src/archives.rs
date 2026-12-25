//! Leitura e extração manual de arquivos, com limites contra Zip Slip, bombas e ligações maliciosas.
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::filesystem::names;
use std::fs::{File, OpenOptions};
use std::io::{BufReader, Read, Write};
use std::path::{Path, PathBuf};

const MAX_ENTRIES: usize = 50_000;
const MAX_LISTED: usize = 500;
const MAX_TOTAL: u64 = 20 << 30;
const MAX_RATIO: u64 = 200;
const MEMORY_KIB: usize = 512 * 1024;

crate::ipc! {
    struct ArchiveEntry { name: String, size: u64, is_dir: bool }
    struct ArchiveInfo { path: String, format: String, supported: bool, encrypted: bool, entry_count: usize, uncompressed_size: u64, entries: Vec<ArchiveEntry>, truncated: bool }
}

#[derive(Clone, Copy, PartialEq)]
enum Format {
    Zip,
    Tar,
    TarGz,
    Gz,
    SevenZ,
}
fn format(name: &str) -> Option<Format> {
    match names::extension(name).as_str() {
        "zip" => Some(Format::Zip),
        "tar" => Some(Format::Tar),
        "tar.gz" | "tgz" => Some(Format::TarGz),
        "gz" => Some(Format::Gz),
        "7z" => Some(Format::SevenZ),
        _ => None,
    }
}
fn corrupt(e: impl std::fmt::Display) -> AppError {
    AppError::new("archive_corrupt", e)
}

/// Caminho relativo seguro para uma entrada, ou erro se tentar sair da pasta.
fn safe(name: &str) -> Result<PathBuf> {
    let n = name.replace('\\', "/");
    if n.starts_with('/') || n.contains('\0') || n.get(1..2) == Some(":") {
        return err("archive_unsafe", "caminho absoluto");
    }
    let mut p = PathBuf::new();
    for c in n.split('/').filter(|c| !c.is_empty() && *c != ".") {
        if c == ".." || c.len() > 255 {
            return err("archive_unsafe", "travessia de diretórios");
        }
        p.push(c);
    }
    if p.as_os_str().is_empty() { err("archive_unsafe", "nome vazio") } else { Ok(p) }
}

enum Kind {
    File,
    Dir,
    Link,
}
type Visit<'a> = &'a mut dyn FnMut(&str, Kind, u64, &mut dyn Read) -> Result<()>;
fn tar(r: &mut dyn Read, f: Visit) -> Result<()> {
    let mut a = ::tar::Archive::new(r);
    for x in a.entries().map_err(corrupt)? {
        let mut x = x.map_err(corrupt)?;
        let t = x.header().entry_type();
        let kind = if t.is_dir() { Kind::Dir } else if t.is_file() || t.is_contiguous() || t.is_gnu_sparse() { Kind::File } else if t.is_pax_global_extensions() { continue } else { Kind::Link };
        let name = String::from_utf8_lossy(&x.path_bytes()).into_owned();
        let size = x.size();
        f(&name, kind, size, &mut x)?;
    }
    Ok(())
}
/// Percorre as entradas. `f` recebe nome, tipo, tamanho declarado e o leitor.
fn each(path: &Path, fmt: Format, f: Visit) -> Result<()> {
    let open = || -> Result<BufReader<File>> { Ok(BufReader::new(File::open(path)?)) };
    match fmt {
        Format::Zip => {
            let mut z = zip::ZipArchive::new(open()?).map_err(corrupt)?;
            for i in 0..z.len() {
                let mut x = z.by_index(i).map_err(|e| if e.to_string().to_lowercase().contains("password") { AppError::code("archive_encrypted") } else { corrupt(e) })?;
                let kind = if x.is_dir() { Kind::Dir } else if x.unix_mode().is_some_and(|m| m & 0o170_000 == 0o120_000) { Kind::Link } else { Kind::File };
                let (name, size) = (x.name().map_err(corrupt)?.to_string(), x.size());
                f(&name, kind, size, &mut x)?;
            }
            Ok(())
        }
        Format::Tar => tar(&mut open()?, f),
        Format::TarGz => tar(&mut flate2::read::MultiGzDecoder::new(open()?), f),
        Format::Gz => {
            let name = names::split_ext(&path.file_name().unwrap_or_default().to_string_lossy()).0.to_string();
            f(&name, Kind::File, 0, &mut flate2::read::MultiGzDecoder::new(open()?))
        }
        Format::SevenZ => {
            let mut a = sevenz_rust2::ArchiveReader::new_with_memory_limit(open()?, sevenz_rust2::Password::empty(), MEMORY_KIB).map_err(seven)?;
            let mut fail = None;
            let r = a.for_each_entries(|x, r| {
                let link = x.has_windows_attributes && (x.windows_attributes >> 16) & 0o170_000 == 0o120_000;
                let kind = if x.is_directory { Kind::Dir } else if link { Kind::Link } else { Kind::File };
                match f(&x.name, kind, x.size, r) {
                    Ok(()) => Ok(true),
                    Err(e) => {
                        fail = Some(e);
                        Ok(false)
                    }
                }
            });
            match fail {
                Some(e) => Err(e),
                None => r.map(|_| ()).map_err(seven),
            }
        }
    }
}
fn seven(e: sevenz_rust2::Error) -> AppError {
    let s = e.to_string();
    if s.to_lowercase().contains("password") { AppError::code("archive_encrypted") } else { corrupt(s) }
}

pub fn info(path: &Path) -> Result<ArchiveInfo> {
    let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
    let mut out = ArchiveInfo { path: path.to_string_lossy().into(), format: names::extension(&name), supported: false, encrypted: false, entry_count: 0, uncompressed_size: 0, entries: vec![], truncated: false };
    let Some(fmt) = format(&name) else { return Ok(out) };
    out.supported = true;
    let add = |out: &mut ArchiveInfo, name: String, size: u64, is_dir: bool| {
        out.entry_count += 1;
        out.uncompressed_size = out.uncompressed_size.saturating_add(size);
        if out.entries.len() < MAX_LISTED { out.entries.push(ArchiveEntry { name, size, is_dir }) } else { out.truncated = true }
    };
    match fmt {
        // Só lê os cabeçalhos: funciona mesmo com conteúdo cifrado.
        Format::Zip => {
            let mut z = zip::ZipArchive::new(BufReader::new(File::open(path)?)).map_err(corrupt)?;
            for i in 0..z.len().min(MAX_ENTRIES) {
                let x = z.by_index_raw(i).map_err(corrupt)?;
                out.encrypted |= x.encrypted();
                let (n, s, d) = (x.name().map_err(corrupt)?.to_string(), x.size(), x.is_dir());
                drop(x);
                add(&mut out, n, s, d);
            }
        }
        Format::SevenZ => match sevenz_rust2::Archive::open(path) {
            Ok(a) => {
                for (i, x) in a.files.iter().enumerate().take(MAX_ENTRIES) {
                    out.encrypted |= a.is_file_encrypted(i);
                    add(&mut out, x.name.clone(), x.size, x.is_directory);
                }
            }
            Err(e) => {
                let e = seven(e);
                if !e.is("archive_encrypted") {
                    return Err(e);
                }
                out.encrypted = true;
            }
        },
        _ => {
            let r = each(path, fmt, &mut |n, k, s, r| {
                // Num .gz simples o tamanho só se conhece lendo; fica limitado.
                let s = if fmt == Format::Gz { std::io::copy(&mut r.take(1 << 30), &mut std::io::sink()).map_err(corrupt)? } else { s };
                add(&mut out, n.into(), s, matches!(k, Kind::Dir));
                if out.entry_count >= MAX_ENTRIES { err("archive_too_large", "") } else { Ok(()) }
            });
            match r {
                Err(e) if e.is("archive_too_large") => out.truncated = true,
                r => r?,
            }
        }
    }
    Ok(out)
}

/// Extrai para uma pasta nova e exclusiva ao lado do arquivo. O original nunca é alterado.
pub fn extract(path: &Path) -> Result<PathBuf> {
    let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
    let fmt = format(&name).ok_or_else(|| AppError::code("archive_unsupported"))?;
    let i = info(path)?;
    if i.encrypted {
        return Err(AppError::code("archive_encrypted"));
    }
    let packed = std::fs::metadata(path)?.len().max(1);
    let budget = MAX_TOTAL.min(packed.saturating_mul(MAX_RATIO).max(64 << 20));
    if i.entry_count >= MAX_ENTRIES || i.uncompressed_size > budget {
        return Err(AppError::code("archive_too_large"));
    }
    let parent = path.parent().ok_or_else(|| AppError::code("path_invalid"))?;
    let stem = names::split_ext(&name).0.to_string();
    let dest = (1..1000).map(|n| parent.join(if n == 1 { stem.clone() } else { format!("{stem} ({n})") })).find_map(|p| match std::fs::create_dir(&p) {
        Ok(()) => Some(Ok(p)),
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => None,
        Err(e) => Some(Err(AppError::from(e))),
    }).ok_or_else(|| AppError::code("destination_exists"))??;
    let mut written = 0u64;
    let mut count = 0;
    let r = each(path, fmt, &mut |n, kind, _, r| {
        count += 1;
        if count > MAX_ENTRIES {
            return Err(AppError::code("archive_too_large"));
        }
        let target = dest.join(safe(n)?);
        match kind {
            Kind::Link => return err("archive_unsafe", "contém ligações simbólicas ou especiais"),
            Kind::Dir => std::fs::create_dir_all(&target)?,
            Kind::File => {
                if let Some(p) = target.parent() {
                    std::fs::create_dir_all(p)?;
                }
                // create_new impede substituir e seguir ligações já existentes.
                let mut f = OpenOptions::new().write(true).create_new(true).open(&target)?;
                let mut buf = vec![0; 1 << 17];
                loop {
                    let k = r.read(&mut buf).map_err(corrupt)?;
                    if k == 0 {
                        break;
                    }
                    // Conta o que é realmente escrito: o tamanho declarado pode ser falso.
                    written += k as u64;
                    if written > budget {
                        return Err(AppError::code("archive_too_large"));
                    }
                    f.write_all(&buf[..k])?;
                }
            }
        }
        Ok(())
    });
    if let Err(e) = r {
        // A pasta foi criada em exclusivo por esta extração e só contém o que ela escreveu.
        let _ = std::fs::remove_dir_all(&dest);
        return Err(e);
    }
    Ok(dest)
}

impl Engine {
    pub fn archive_info(&self, path: &str) -> Result<ArchiveInfo> {
        info(&self.authorize(path)?)
    }
    pub fn extract_archive(&self, path: &str) -> Result<String> {
        let p = self.authorize(path)?;
        let _lock = self.tasks.lock_trees(vec![p.parent().unwrap_or(&p).into()], None)?;
        let d = extract(&p)?;
        self.changed("files");
        Ok(d.to_string_lossy().into())
    }
}
