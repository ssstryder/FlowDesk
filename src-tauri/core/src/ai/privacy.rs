//! O que pode ser enviado, em cada nível de privacidade. Verificado imediatamente antes de cada pedido.
use super::{Candidate, ext_of};
use crate::classifier::content;
use crate::config::Settings;
use crate::domain::{LocationSettings, Reason};
use crate::engine::Engine;
use base64::Engine as _;
use regex::Regex;
use serde_json::{Value, json};
use std::sync::LazyLock;

/// Texto máximo no nível 3 e tamanho máximo de imagem enviada.
const FULL_TEXT: usize = 200_000;
const IMAGE_MAX: u64 = 4 << 20;

static SECRETS: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)-----BEGIN [A-Z ]*PRIVATE KEY-----|\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){3,7}(?:[ ]?[A-Z0-9]{1,4})?\b|\b(?:\d[ -]?){13,19}\b|\bAIza[0-9A-Za-z_-]{30,}|\bsk-[A-Za-z0-9_-]{20,}|\bAKIA[0-9A-Z]{16}\b|\b(?:password|palavra-passe|senha)\s*[:=]\s*\S+").expect("padrão integrado")
});
static PERSONAL: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"[\w.+-]+@[\w-]+\.[\w.]+|\+?\d[\d ]{7,}\d").expect("padrão integrado"));

pub fn has_secrets(t: &str) -> bool {
    SECRETS.is_match(t)
}
pub fn redact(t: &str) -> String {
    PERSONAL.replace_all(&SECRETS.replace_all(t, "[removido]"), "[removido]").into_owned()
}

/// Confirma todas as exclusões configuradas.
pub fn allowed(e: &Engine, s: &Settings, loc: &LocationSettings, f: &Candidate) -> std::result::Result<(), Reason> {
    let ext = ext_of(f);
    let in_cat = |c: &String| f.local_category == *c || f.local_category.starts_with(&format!("{c}."));
    // Na dúvida (erro a ler as permissões), não se envia.
    let mapping_blocks = e.mappings().map_or(true, |m| m.get(&ext).is_some_and(|m| !m.ai_allowed || m.protected));
    let blocked = !s.ai.enabled
        || s.ai.privacy_level == 0
        || !loc.ai_allowed
        || mapping_blocks
        || s.ai.excluded_extensions.contains(&ext)
        || s.ai.excluded_categories.iter().any(in_cat)
        || e.profile(&loc.profile_id).map_or(true, |p| p.ai_excluded);
    if blocked { Err(Reason::new("user_exclusion")) } else { Ok(()) }
}

/// Lê a imagem só se ainda for exatamente o ficheiro analisado, sem seguir ligações simbólicas.
fn read_same(f: &Candidate) -> Option<Vec<u8>> {
    use std::io::Read;
    let mut o = std::fs::OpenOptions::new();
    o.read(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::custom_flags(&mut o, rustix::fs::OFlags::NOFOLLOW.bits() as i32);
    let h = o.open(&f.path).ok()?;
    let m = h.metadata().ok()?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if (m.dev(), m.ino()) != (f.identity.dev, f.identity.ino) {
            return None;
        }
    }
    if !m.is_file() || m.len() != f.size {
        return None;
    }
    let mut b = Vec::new();
    h.take(IMAGE_MAX).read_to_end(&mut b).ok()?;
    Some(b)
}

/// Partes do pedido para um ficheiro. Nunca inclui caminhos.
pub fn parts(s: &Settings, id: &str, f: &Candidate) -> Vec<Value> {
    let level = s.ai.privacy_level;
    let mut info = json!({ "file_id": id, "name": redact(&f.name), "size_bytes": f.size, "modified": f.modified.as_deref().and_then(|m| m.get(..10)) });
    let ex = f.extracted.as_ref();
    if let Some(ex) = ex {
        for k in ["title", "subject", "width", "height", "application"] {
            if let Some(v) = ex.meta.get(k) {
                info[k] = json!(redact(v));
            }
        }
    }
    let mut out = vec![];
    let text = ex.map(|x| x.text.trim()).unwrap_or_default();
    // Perante credenciais, IBAN ou cartões, o conteúdo não sai do Mac, seja qual for o nível.
    if level >= 2 && !text.is_empty() && !has_secrets(text) {
        let max = if level == 3 { FULL_TEXT } else { s.ai.max_excerpt_bytes };
        let body = content::clip(text, max);
        info["content"] = json!(if level == 3 { body } else { redact(&body) });
    }
    if level == 3 && f.size <= IMAGE_MAX {
        let mime = match ext_of(f).as_str() {
            "jpg" | "jpeg" => Some("image/jpeg"),
            "png" => Some("image/png"),
            "webp" => Some("image/webp"),
            "heic" => Some("image/heic"),
            _ => None,
        };
        if let Some((m, b)) = mime.zip(read_same(f)) {
            out.push(json!({ "inlineData": { "mimeType": m, "data": base64::engine::general_purpose::STANDARD.encode(b) } }));
        }
    }
    out.insert(0, json!({ "text": info.to_string() }));
    out
}
