use crate::domain::Faults;
use crate::errors::{AppError, Result, err};
use parking_lot::RwLock;
use serde_json::{Value, json};
use std::sync::Arc;
use std::time::Duration;

pub trait Transport: Send + Sync {
    fn post(&self, url: &str, key: &str, body: &Value, timeout: Duration) -> Result<(u16, String)>;
    fn get(&self, url: &str, key: &str, timeout: Duration) -> Result<(u16, String)>;
}

/// Cliente HTTPS real, sem redirecionamentos.
#[derive(Default)]
pub struct Http(std::sync::OnceLock<reqwest::blocking::Client>);
impl Http {
    fn send(&self, f: impl FnOnce(&reqwest::blocking::Client) -> reqwest::blocking::RequestBuilder, key: &str, timeout: Duration) -> Result<(u16, String)> {
        let client = match self.0.get() {
            Some(c) => c,
            None => {
                let c = reqwest::blocking::Client::builder().https_only(true).redirect(reqwest::redirect::Policy::none()).connect_timeout(Duration::from_secs(10)).build();
                let c = c.map_err(|e| AppError::new("ai_offline", e.without_url()))?;
                self.0.get_or_init(|| c)
            }
        };
        let mut value = reqwest::header::HeaderValue::from_str(key).map_err(|_| AppError::code("ai_invalid_key"))?;
        value.set_sensitive(true);
        let map = |e: reqwest::Error| {
            let code = if e.is_timeout() { "ai_timeout" } else { "ai_offline" };
            AppError::new(code, e.without_url())
        };
        let r = f(client).header("x-goog-api-key", value).timeout(timeout).send().map_err(map)?;
        let code = r.status().as_u16();
        Ok((code, r.text().map_err(map)?))
    }
}
impl Transport for Http {
    fn post(&self, url: &str, key: &str, body: &Value, timeout: Duration) -> Result<(u16, String)> {
        self.send(|c| c.post(url).json(body), key, timeout)
    }
    fn get(&self, url: &str, key: &str, timeout: Duration) -> Result<(u16, String)> {
        self.send(|c| c.get(url), key, timeout)
    }
}

/// Transporte do modo de desenvolvimento: nunca contacta a rede.
pub struct Simulated(pub Arc<RwLock<Faults>>);
impl Transport for Simulated {
    fn post(&self, _: &str, _: &str, body: &Value, _: Duration) -> Result<(u16, String)> {
        let reply = |text: String| {
            Ok((200, json!({ "candidates": [{ "content": { "parts": [{ "text": text }] }, "finishReason": "STOP" }], "usageMetadata": { "promptTokenCount": 100, "candidatesTokenCount": 40 } }).to_string()))
        };
        let ids: Vec<String> = body["contents"][0]["parts"]
            .as_array()
            .into_iter()
            .flatten()
            .filter_map(|p| serde_json::from_str::<Value>(p["text"].as_str()?).ok()?["file_id"].as_str().map(String::from))
            .collect();
        match self.0.read().ai.as_str() {
            "timeout" => err("ai_timeout", "simulado"),
            "offline" => err("ai_offline", "simulado"),
            "rateLimited" => Ok((429, r#"{"error":{"status":"RESOURCE_EXHAUSTED"}}"#.into())),
            "invalidJson" => reply("{isto não é json".into()),
            "malicious" => {
                reply(json!(ids.iter().map(|i| json!({ "file_id": i, "category": "../../../etc", "confidence": 1, "reason": "rm -rf /" })).collect::<Vec<_>>()).to_string())
            }
            _ => reply(
                json!(ids.iter().map(|i| json!({ "file_id": i, "category": "documents.work", "confidence": 0.9, "reason": "Resposta simulada" })).collect::<Vec<_>>()).to_string(),
            ),
        }
    }
    fn get(&self, _: &str, _: &str, _: Duration) -> Result<(u16, String)> {
        Ok((200, json!({ "models": [{ "name": "models/simulado", "displayName": "Modelo simulado", "supportedGenerationMethods": ["generateContent"] }] }).to_string()))
    }
}
