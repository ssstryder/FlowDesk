//! Nomes de ficheiros: normalização, extensões compostas e nomes alternativos.
use crate::errors::{Result, err};
use unicode_normalization::UnicodeNormalization;

/// Limite de bytes de um nome na maioria dos sistemas de ficheiros.
const MAX_NAME: usize = 255;

/// Chave para comparar nomes como um volume insensível a maiúsculas e à forma Unicode.
pub fn fold(name: &str) -> String {
    name.nfc().collect::<String>().to_lowercase()
}
/// `fold` sem acentos, para reconhecer pastas equivalentes ("Musica" e "Música").
pub fn fold_loose(name: &str) -> String {
    name.nfd().filter(|c| !unicode_normalization::char::is_combining_mark(*c)).collect::<String>().to_lowercase()
}

/// Separa nome e extensão, tratando `.tar.gz` e semelhantes como uma só extensão.
pub fn split_ext(name: &str) -> (&str, &str) {
    let lower = name.to_ascii_lowercase();
    for c in [".tar.gz", ".tar.bz2", ".tar.xz", ".tar.zst"] {
        if lower.ends_with(c) && name.len() > c.len() {
            return name.split_at(name.len() - c.len());
        }
    }
    match name.rfind('.') {
        Some(i) if i > 0 && i + 1 < name.len() => name.split_at(i),
        _ => (name, ""),
    }
}
pub fn extension(name: &str) -> String {
    split_ext(name).1.trim_start_matches('.').to_lowercase()
}

/// `fatura.pdf` com n=2 dá `fatura (2).pdf`; trunca nomes longos sem partir caracteres.
pub fn numbered(name: &str, n: u32) -> String {
    if n < 2 {
        return name.to_string();
    }
    let (stem, ext) = split_ext(name);
    let suffix = format!(" ({n}){ext}");
    let mut end = stem.len().min(MAX_NAME.saturating_sub(suffix.len()));
    while !stem.is_char_boundary(end) {
        end -= 1;
    }
    format!("{}{suffix}", &stem[..end])
}

/// Valida um nome de pasta criado pela FlowDesk ou pelo utilizador (inclui nomes reservados do Windows).
pub fn validate_component(name: &str) -> Result<String> {
    let n: String = name.trim().trim_end_matches('.').nfc().collect();
    let bad = n.is_empty() || n.len() > 120 || n.starts_with('.') || n.chars().any(|c| c.is_control() || "/\\:*?\"<>|".contains(c));
    let base = n.split('.').next().unwrap_or("").to_uppercase();
    let reserved = matches!(base.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || (base.chars().count() == 4 && (base.starts_with("COM") || base.starts_with("LPT")) && base.ends_with(|c: char| c.is_ascii_digit()));
    if bad || reserved { err("path_invalid", format!("nome inválido: {name}")) } else { Ok(n) }
}
