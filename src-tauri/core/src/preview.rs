//! Pré-visualização só de leitura. O texto segue como texto simples; o resto usa miniaturas do Quick Look.
use crate::archives;
use crate::classifier::{categories, content};
use crate::domain::fmt_time;
use crate::engine::Engine;
use crate::errors::{AppError, Result};
use crate::filesystem::names;
use base64::Engine as _;
use std::collections::BTreeMap;

crate::ipc! {
    struct Preview { kind: String, name: String, path: String, size: u64, mime: Option<String>, created_at: Option<String>, modified_at: Option<String>, text: Option<String>, truncated: bool, data_url: Option<String>, metadata: BTreeMap<String, String> }
}

impl Engine {
    pub fn preview(&self, path: &str) -> Result<Preview> {
        let p = self.authorize(path)?;
        let m = self.platform.metadata(&p)?;
        if m.dataless {
            return Err(AppError::new("unsupported", "o ficheiro só existe na nuvem"));
        }
        let name = p.file_name().unwrap_or_default().to_string_lossy().to_string();
        let ext = names::extension(&name);
        let mut out = Preview {
            kind: "none".into(),
            path: p.to_string_lossy().into(),
            size: m.size,
            mime: categories::mime(&ext),
            created_at: m.created.map(|t| fmt_time(t.into())),
            modified_at: m.modified.map(|t| fmt_time(t.into())),
            text: None,
            truncated: false,
            data_url: None,
            metadata: BTreeMap::new(),
            name,
        };
        if content::is_text(&ext) {
            if let Some((t, cut)) = content::read_text(&p, 64 * 1024) {
                out.kind = "text".into();
                out.text = Some(t);
                out.truncated = cut;
                return Ok(out);
            }
        } else if categories::by_extension(&ext).is_some_and(|(c, _)| c == "archives") {
            if let Ok(i) = archives::info(&p) {
                out.kind = "archive".into();
                out.metadata.insert("entries".into(), i.entry_count.to_string());
                out.metadata.insert("uncompressedSize".into(), i.uncompressed_size.to_string());
                out.metadata.insert("encrypted".into(), i.encrypted.to_string());
                return Ok(out);
            }
        } else if let Some(x) = content::extract(&p, &ext, m.size) {
            out.metadata = x.meta;
        }
        if let Some(png) = self.platform.thumbnail(&p, &self.data_dir.join("tmp")) {
            out.kind = "image".into();
            out.data_url = Some(format!("data:image/png;base64,{}", base64::engine::general_purpose::STANDARD.encode(png)));
        }
        Ok(out)
    }
    pub fn open_file(&self, path: &str) -> Result<()> {
        let p = self.authorize(path)?;
        // Só se abrem tipos de documento conhecidos. O resto pode executar algo, por isso apenas se revela no Finder.
        if !OPENABLE.contains(&names::extension(&p.to_string_lossy()).as_str()) {
            return self.platform.reveal(&p);
        }
        self.platform.open(&p)
    }
    pub fn reveal_file(&self, path: &str) -> Result<()> {
        self.platform.reveal(&self.authorize(path)?)
    }
    pub fn quick_look(&self, path: &str) -> Result<()> {
        self.platform.quick_look(&self.authorize(path)?)
    }
}
const OPENABLE: &[&str] = &[
    "pdf", "doc", "docx", "odt", "rtf", "pages", "txt", "md", "markdown", "log", "xls", "xlsx", "ods", "csv", "tsv", "numbers", "ppt", "pptx", "odp", "key", "pps", "ppsx", "epub",
    "mobi", "azw3", "fb2", "cbz", "cbr", "jpg", "jpeg", "png", "gif", "webp", "bmp", "tif", "tiff", "heic", "heif", "avif", "ico", "cr2", "cr3", "nef", "arw", "raf", "orf", "rw2",
    "dng", "pef", "psd", "ai", "eps", "indd", "fig", "sketch", "xcf", "stl", "obj", "mp4", "mov", "m4v", "avi", "mkv", "webm", "wmv", "flv", "mpg", "mpeg", "3gp", "mts", "m2ts",
    "mp3", "wav", "aac", "m4a", "flac", "ogg", "opus", "aiff", "aif", "wma", "mid", "midi", "caf",
];
