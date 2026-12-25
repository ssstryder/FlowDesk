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
            kind: "none".into(), path: p.to_string_lossy().into(), size: m.size, mime: categories::mime(&ext), created_at: m.created.map(|t| fmt_time(t.into())), modified_at: m.modified.map(|t| fmt_time(t.into())), text: None, truncated: false,
            data_url: None, metadata: BTreeMap::new(), name,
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
        // Abrir um executável seria executá-lo: nesse caso só se revela no Finder.
        let ext = names::extension(&p.to_string_lossy());
        if ["app", "command", "sh", "zsh", "bash", "tool", "scpt", "applescript", "workflow", "terminal", "jar", "py", "rb", "pl", "action", "pkg", "mpkg", "exe", "msi", "webloc", "inetloc", "fileloc"].contains(&ext.as_str()) || is_executable(&p) {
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
#[cfg(unix)]
fn is_executable(p: &std::path::Path) -> bool {
    use std::os::unix::fs::PermissionsExt;
    // Volumes externos marcam tudo como executável: só conta para ficheiros sem extensão.
    p.extension().is_none() && p.metadata().is_ok_and(|m| m.is_file() && m.permissions().mode() & 0o111 != 0)
}
#[cfg(not(unix))]
fn is_executable(_: &std::path::Path) -> bool {
    false
}
