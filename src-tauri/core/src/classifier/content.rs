//! Leitura local de conteúdo e metadados, com limites de tamanho e tempo. Nunca executa macros nem scripts.
use std::collections::BTreeMap;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::sync::mpsc;
use std::time::Duration;

const TEXT_LIMIT: u64 = 64 * 1024;
const XML_LIMIT: u64 = 4 << 20;
const PDF_MAX: u64 = 25 << 20;
const TIMEOUT: Duration = Duration::from_secs(5);

#[derive(Debug, Default, Clone)]
pub struct Extracted {
    pub text: String,
    pub meta: BTreeMap<String, String>,
}

/// Corre a análise numa thread própria: um ficheiro malformado pode falhar ou demorar sem afetar a aplicação.
pub(crate) fn guarded<T: Send + 'static>(f: impl FnOnce() -> Option<T> + Send + 'static) -> Option<T> {
    let (tx, rx) = mpsc::channel();
    std::thread::Builder::new()
        .name("fd-extract".into())
        .stack_size(8 << 20)
        .spawn(move || {
            let _ = tx.send(std::panic::catch_unwind(std::panic::AssertUnwindSafe(f)).ok().flatten());
        })
        .ok()?;
    rx.recv_timeout(TIMEOUT).ok().flatten()
}

pub fn is_text(ext: &str) -> bool {
    matches!(ext, "txt" | "md" | "markdown" | "csv" | "tsv" | "log" | "rst" | "tex" | "json" | "xml" | "html" | "htm" | "yaml" | "yml" | "toml")
        || super::categories::by_extension(ext).is_some_and(|(c, _)| c == "projects.code")
}

pub fn read_text(path: &Path, limit: u64) -> Option<(String, bool)> {
    let f = std::fs::File::open(path).ok()?;
    let len = f.metadata().ok()?.len();
    let mut buf = Vec::new();
    f.take(limit).read_to_end(&mut buf).ok()?;
    if buf.iter().take(4096).any(|b| *b == 0) {
        return None;
    }
    Some((String::from_utf8_lossy(&buf).into_owned(), len > limit))
}

pub fn extract(path: &Path, ext: &str, size: u64) -> Option<Extracted> {
    let p: PathBuf = path.into();
    match ext {
        "pdf" if size <= PDF_MAX => guarded(move || pdf(&p)),
        "docx" => guarded(move || office(&p, &["word/document.xml"])),
        "pptx" => guarded(move || office(&p, &["ppt/slides/slide1.xml", "ppt/slides/slide2.xml", "ppt/slides/slide3.xml"])),
        "xlsx" => guarded(move || office(&p, &["xl/sharedStrings.xml"])),
        "odt" | "ods" | "odp" => guarded(move || office(&p, &["content.xml"])),
        "jpg" | "jpeg" | "tif" | "tiff" | "heic" | "heif" | "png" | "webp" => guarded(move || exif(&p)),
        "mp4" | "m4v" | "mov" | "m4a" | "3gp" | "mkv" | "webm" | "avi" => guarded(move || super::media::read(&p)),
        e if is_text(e) => read_text(path, TEXT_LIMIT).map(|(text, _)| Extracted { text, ..Default::default() }),
        _ => None,
    }
}

fn pdf(path: &Path) -> Option<Extracted> {
    let doc = lopdf::Document::load(path).ok()?;
    let mut meta = BTreeMap::new();
    if let Ok(info) = doc.trailer.get(b"Info").and_then(|o| o.as_reference()).and_then(|r| doc.get_dictionary(r)) {
        for (key, label) in [(b"Title".as_slice(), "title"), (b"Author", "author"), (b"Subject", "subject"), (b"Creator", "application")] {
            if let Ok(v) = info.get(key).and_then(lopdf::decode_text_string)
                && !v.trim().is_empty()
            {
                meta.insert(label.into(), clip(&v, 200));
            }
        }
    }
    let pages: Vec<u32> = doc.get_pages().keys().take(3).copied().collect();
    let text = doc.extract_text_with_limit(&pages, 8 << 20).unwrap_or_default();
    Some(Extracted { text: clip(&text, TEXT_LIMIT as usize), meta })
}

fn office(path: &Path, parts: &[&str]) -> Option<Extracted> {
    let mut zip = zip::ZipArchive::new(std::io::BufReader::new(std::fs::File::open(path).ok()?)).ok()?;
    let mut read = |name: &str| -> Option<String> {
        let mut s = Vec::new();
        zip.by_name(name).ok()?.take(XML_LIMIT).read_to_end(&mut s).ok()?;
        Some(String::from_utf8_lossy(&s).into_owned())
    };
    let mut out = Extracted::default();
    for p in parts {
        if let Some(x) = read(p) {
            out.text.push_str(&strip_xml(&x));
            out.text.push('\n');
        }
    }
    out.text = clip(&out.text, TEXT_LIMIT as usize);
    if let Some(core) = read("docProps/core.xml") {
        for (tag, label) in [("dc:title", "title"), ("dc:creator", "author"), ("dc:subject", "subject")] {
            if let Some(v) = core.split_once(&format!("<{tag}>")).and_then(|(_, r)| r.split_once("</")).map(|(v, _)| v.trim())
                && !v.is_empty()
            {
                out.meta.insert(label.into(), clip(v, 200));
            }
        }
    }
    Some(out)
}

fn strip_xml(x: &str) -> String {
    let mut out = String::with_capacity(x.len() / 4);
    let mut tag = false;
    for c in x.chars() {
        match c {
            '<' => {
                tag = true;
                if !out.ends_with(' ') {
                    out.push(' ');
                }
            }
            '>' => tag = false,
            c if !tag => out.push(c),
            _ => {}
        }
    }
    out
}

fn exif(path: &Path) -> Option<Extracted> {
    let mut r = std::io::BufReader::new(std::fs::File::open(path).ok()?);
    let data = exif::Reader::new().read_from_container(&mut r).ok()?;
    let mut meta = BTreeMap::new();
    for (tag, label) in [
        (exif::Tag::Make, "cameraMake"),
        (exif::Tag::Model, "camera"),
        (exif::Tag::DateTimeOriginal, "taken"),
        (exif::Tag::Software, "application"),
        (exif::Tag::PixelXDimension, "width"),
        (exif::Tag::PixelYDimension, "height"),
        (exif::Tag::UserComment, "comment"),
    ] {
        if let Some(f) = data.get_field(tag, exif::In::PRIMARY) {
            meta.insert(label.into(), clip(f.display_value().to_string().trim_matches('"').trim(), 120));
        }
    }
    Some(Extracted { text: String::new(), meta })
}

/// Corta em `max` bytes sem partir caracteres.
pub fn clip(s: &str, max: usize) -> String {
    let mut end = s.len().min(max);
    while !s.is_char_boundary(end) {
        end -= 1;
    }
    s[..end].to_string()
}
