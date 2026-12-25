//! Validação da resposta: tudo o que a Gemini devolve é tratado como não confiável.
use super::Verdict;
use crate::classifier::content::clip;
use crate::errors::{AppError, Result, err};
use serde_json::Value;
use std::collections::HashMap;

pub fn parse(v: &Value, sent: &[String], allowed: &[String]) -> Result<HashMap<String, Verdict>> {
    let bad = |m: &str| AppError::new("ai_invalid_response", m);
    let cand = v["candidates"].get(0).ok_or_else(|| bad("sem candidatos"))?;
    if let Some(r) = cand["finishReason"].as_str().filter(|r| *r != "STOP") {
        return err("ai_invalid_response", format!("terminou com {}", clip(r, 40)));
    }
    let text: String = cand["content"]["parts"].as_array().into_iter().flatten().filter_map(|p| p["text"].as_str()).collect();
    if text.len() > 1 << 20 {
        return Err(bad("resposta demasiado longa"));
    }
    let items: Vec<Value> = serde_json::from_str(&text).map_err(|_| bad("estrutura inesperada"))?;
    let mut out = HashMap::new();
    for i in items {
        let (Some(id), Some(cat), Some(conf)) = (i["file_id"].as_str(), i["category"].as_str(), i["confidence"].as_f64()) else { continue };
        // Só identificadores enviados e categorias existentes: um caminho ou categoria inventada é descartado.
        if !sent.iter().any(|s| s == id) || !allowed.iter().any(|a| a == cat) || !(0.0..=1.0).contains(&conf) || out.contains_key(id) {
            continue;
        }
        let reason: String = i["reason"].as_str().unwrap_or("").chars().filter(|c| !c.is_control()).take(160).collect();
        out.insert(id.to_string(), Verdict { category: cat.into(), confidence: conf, reason });
    }
    if out.is_empty() { Err(bad("nenhuma classificação válida")) } else { Ok(out) }
}
