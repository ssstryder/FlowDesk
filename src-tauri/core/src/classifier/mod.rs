//! Classificador local em níveis: extensão, assinatura, nome, metadados e conteúdo.
pub mod categories;
pub mod content;
mod media;

use crate::domain::Reason;
use crate::filesystem::names;
use categories::UNKNOWN;
use content::Extracted;
use regex::Regex;
use std::collections::HashMap;
use std::path::Path;
use std::sync::LazyLock;

pub const VERSION: &str = "local-1";

#[derive(Debug, Clone, PartialEq)]
pub struct Classification {
    pub category: String,
    pub confidence: f64,
    pub source: &'static str,
    pub reason: Reason,
}

#[derive(Debug, Clone)]
pub struct ExtMapping {
    pub category: String,
    pub ignored: bool,
    pub protected: bool,
    pub local_content: bool,
    pub ai_allowed: bool,
}

struct NameRule {
    category: &'static str,
    label: &'static str,
    re: Regex,
    /// Famílias de extensão a que o padrão se aplica (vazio = qualquer uma já conhecida).
    families: &'static [&'static str],
    confidence: f64,
}
const DOCS: &[&str] = &["documents", "images"];

static NAME_RULES: LazyLock<Vec<NameRule>> = LazyLock::new(|| {
    // (categoria, rótulo, padrão sobre o nome normalizado com separadores convertidos em espaços, famílias, confiança)
    let r = |category, label, p: &str, families, confidence| NameRule { category, label, re: Regex::new(p).expect("padrão integrado"), families, confidence };
    vec![
        r(
            "images.screenshots",
            "screenshot",
            r"^(screenshot|screen shot|captura de ecra|captura de tela|screen recording|gravacao de ecra|cleanshot|simulator screenshot)\b",
            &["images", "videos"],
            0.97,
        ),
        r("documents.finance.invoices", "fatura", r"\b(faturas?|facturas?|invoices?|fatura recibo|fr \d{2,}|ft \d{2,}|nota de credito|credit note)\b", DOCS, 0.93),
        r("documents.finance.receipts", "recibo", r"\b(recibos?|receipts?|comprovativos?|comprovantes?|talao)\b", DOCS, 0.92),
        r("documents.contracts", "contrato", r"\b(contratos?|contracts?|agreement|acordo|nda|minuta|adenda|procuracao)\b", DOCS, 0.9),
        r("documents.cv", "curriculum", r"\b(cv|curriculum|curriculo|resume|europass)\b", DOCS, 0.9),
        r("documents.finance", "extrato", r"\b(extratos?|bank statement|irs|iva|iban|orcamento|budget|payslip|vencimento|recibo de vencimento|payroll|mb way)\b", DOCS, 0.86),
        r(
            "documents.university",
            "faculdade",
            r"\b(faculdade|universidade|university|tese|thesis|dissertacao|sebenta|frequencia|exame|exam|homework|syllabus|assignment|aula|lecture|apontamentos|ficha de exercicios|trabalho de grupo)\b",
            DOCS,
            0.86,
        ),
        r("documents.work", "relatório", r"\b(relatorios?|reports?|ata|minutes|reuniao|meeting|proposta|proposal|briefing|brief|cliente|client)\b", &["documents"], 0.78),
        r("archives.backups", "backup", r"\b(backups?|copia de seguranca|bkp)\b", &["archives", "documents"], 0.88),
        r("images.photos", "fotografia", r"^(img|dsc|dscn|dscf|pxl|p\d{7}|gopr|mvimg|whatsapp image)[ _-]?\d", &["images"], 0.84),
        r("projects", "projeto", r"\b(projeto|project|mockup|wireframe)\b", &["documents"], 0.65),
    ]
});

/// Palavras-chave de conteúdo: (categoria, termo sem acentos, peso).
const KEYWORDS: &[(&str, &str, u32)] = &[
    ("documents.finance.invoices", "fatura", 3),
    ("documents.finance.invoices", "invoice", 3),
    ("documents.finance.invoices", "nif", 1),
    ("documents.finance.invoices", "vat", 1),
    ("documents.finance.invoices", "atcud", 4),
    ("documents.finance.invoices", "data de vencimento", 2),
    ("documents.finance.invoices", "due date", 2),
    ("documents.finance.invoices", "subtotal", 1),
    ("documents.finance.invoices", "iva", 1),
    ("documents.finance.receipts", "recibo", 3),
    ("documents.finance.receipts", "receipt", 3),
    ("documents.finance.receipts", "valor recebido", 3),
    ("documents.finance.receipts", "payment received", 3),
    ("documents.contracts", "clausula", 3),
    ("documents.contracts", "outorgante", 4),
    ("documents.contracts", "contrato", 2),
    ("documents.contracts", "hereinafter", 3),
    ("documents.contracts", "this agreement", 4),
    ("documents.contracts", "governing law", 3),
    ("documents.cv", "experiencia profissional", 4),
    ("documents.cv", "work experience", 4),
    ("documents.cv", "formacao academica", 3),
    ("documents.cv", "curriculum vitae", 4),
    ("documents.cv", "skills", 1),
    ("documents.cv", "competencias", 1),
    ("documents.cv", "education", 1),
    ("documents.university", "docente", 3),
    ("documents.university", "unidade curricular", 4),
    ("documents.university", "bibliografia", 2),
    ("documents.university", "licenciatura", 2),
    ("documents.university", "professor", 1),
    ("documents.university", "bibliography", 2),
    ("documents.university", "abstract", 1),
    ("documents.university", "university", 1),
    ("documents.finance", "saldo", 2),
    ("documents.finance", "extrato", 3),
    ("documents.finance", "bank statement", 4),
    ("documents.finance", "account statement", 4),
    ("documents.finance", "iban", 1),
    ("documents.work", "ordem de trabalhos", 4),
    ("documents.work", "agenda", 1),
    ("documents.work", "stakeholders", 3),
    ("documents.work", "objetivos do projeto", 3),
    ("documents.work", "deliverables", 3),
];

/// Minúsculas, sem acentos e com separadores transformados em espaços.
fn normalize(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in names::fold_loose(s).chars() {
        let c = if c.is_alphanumeric() { c } else { ' ' };
        if c != ' ' || !out.ends_with(' ') {
            out.push(c);
        }
    }
    out.trim().to_string()
}
fn family(cat: &str) -> &str {
    cat.split('.').next().unwrap_or(cat)
}

pub struct Classifier {
    pub mappings: HashMap<String, ExtMapping>,
    pub content_enabled: bool,
}

impl Classifier {
    /// Extensão e nome apenas; não abre o ficheiro. Usado na indexação.
    pub fn quick(&self, name: &str) -> Classification {
        let ext = names::extension(name);
        let base = self.mappings.get(&ext).map(|m| m.category.as_str()).or_else(|| categories::by_extension(&ext).map(|(c, _)| c));
        let Some(base) = base else {
            return Classification { category: UNKNOWN.into(), confidence: 0.0, source: "fallback", reason: Reason::new("unknown_type") };
        };
        // Um mapeamento escolhido pelo utilizador prevalece sobre os padrões de nome.
        if !self.mappings.contains_key(&ext) {
            let n = normalize(names::split_ext(name).0);
            if let Some(r) = NAME_RULES.iter().find(|r| (r.families.contains(&family(base))) && r.re.is_match(&n)) {
                return Classification { category: r.category.into(), confidence: r.confidence, source: "name", reason: Reason::with("name_pattern", "pattern", r.label) };
            }
        }
        // "documents" e "images" sozinhos são genéricos: vale a pena analisar melhor.
        let confidence = match base {
            "documents" => 0.62,
            "images" => 0.7,
            _ => 0.92,
        };
        let confidence = if self.mappings.contains_key(&ext) { 1.0 } else { confidence };
        Classification { category: base.into(), confidence, source: "extension", reason: Reason::with("extension", "ext", ext) }
    }

    /// Classificação completa. Devolve também o conteúdo extraído, para regras e para a Gemini.
    pub fn classify(&self, path: &Path, size: u64) -> (Classification, Option<Extracted>) {
        let name = path.file_name().unwrap_or_default().to_string_lossy().to_string();
        let ext = names::extension(&name);
        let mut c = self.quick(&name);
        let mapping = self.mappings.get(&ext);
        // Assinatura: identifica ficheiros sem extensão conhecida e deteta extensões enganadoras.
        let sig = infer::get_from_path(path).ok().flatten();
        if let Some(sig) = sig.filter(|_| mapping.is_none()) {
            let sig_cat = categories::by_extension(sig.extension()).map(|(k, _)| k);
            if c.category == UNKNOWN {
                if let Some(k) = sig_cat {
                    c = Classification { category: k.into(), confidence: 0.85, source: "signature", reason: Reason::with("signature", "mime", sig.mime_type()) };
                }
            } else if let Some(k) = sig_cat
                && ["images", "videos", "audio"].contains(&family(k))
                && family(k) != family(&c.category)
                && family(&c.category) != "projects"
            {
                c = Classification { category: k.into(), confidence: 0.8, source: "signature", reason: Reason::with("signature", "mime", sig.mime_type()) };
            }
        }
        if !self.content_enabled || mapping.is_some_and(|m| !m.local_content) {
            return (c, None);
        }
        let ex = content::extract(path, &ext, size);
        if mapping.is_some() || c.source == "name" {
            return (c, ex);
        }
        if let Some(ex) = &ex {
            if c.category == "images" {
                if let Some(cam) = ex.meta.get("camera") {
                    c = Classification { category: "images.photos".into(), confidence: 0.95, source: "metadata", reason: Reason::with("exif_camera", "camera", cam) };
                } else if ex.meta.get("comment").is_some_and(|x| x.to_lowercase().contains("screenshot")) {
                    c = Classification { category: "images.screenshots".into(), confidence: 0.95, source: "metadata", reason: Reason::with("document_meta", "term", "Screenshot") };
                }
            } else if c.category == "documents" {
                let title = normalize(&["title", "subject"].iter().filter_map(|k| ex.meta.get(*k)).cloned().collect::<Vec<_>>().join(" "));
                if let Some(r) = NAME_RULES.iter().find(|r| r.families.contains(&"documents") && r.re.is_match(&title)) {
                    c = Classification {
                        category: r.category.into(),
                        confidence: (r.confidence - 0.05).min(0.88),
                        source: "metadata",
                        reason: Reason::with("document_meta", "term", r.label),
                    };
                } else if let Some(k) = by_keywords(&ex.text) {
                    c = k;
                }
            }
        }
        (c, ex)
    }
}

fn by_keywords(text: &str) -> Option<Classification> {
    let t = format!(" {} ", normalize(text));
    let mut score: HashMap<&str, (u32, Vec<&str>)> = HashMap::new();
    for (cat, term, w) in KEYWORDS {
        if t.contains(&format!(" {term} ")) {
            let e = score.entry(cat).or_default();
            e.0 += w;
            e.1.push(term);
        }
    }
    let mut v: Vec<_> = score.into_iter().collect();
    v.sort_by(|a, b| b.1.0.cmp(&a.1.0).then(a.0.cmp(b.0)));
    let (cat, (s, terms)) = v.first()?;
    if *s < 4 {
        return None;
    }
    // Empate: mantém a categoria genérica, cuja confiança baixa permite o desempate pela Gemini.
    if v.get(1).is_some_and(|x| x.1.0 == *s) {
        return None;
    }
    let confidence = (0.66 + 0.04 * f64::from((*s).min(6))).min(0.9);
    Some(Classification { category: cat.to_string(), confidence, source: "content", reason: Reason::with("content_keywords", "terms", terms.join(", ")) })
}
