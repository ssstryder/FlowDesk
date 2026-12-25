//! Pesquisa global: índice FTS de trigramas, com aproximação por subsequência quando há poucos resultados.
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::Result;
use crate::filesystem::names::fold_loose;
use crate::index::{file_cols, file_row};
use crate::recovery::like;
use rusqlite::params;
use serde_json::{Value, json};
use std::collections::HashSet;

/// Pontuação 0..1; `None` se os caracteres não aparecerem por ordem.
fn score(q: &str, text: &str) -> Option<f64> {
    let t = fold_loose(text);
    if t == q {
        return Some(1.0);
    }
    if t.starts_with(q) {
        return Some(0.92);
    }
    if let Some(i) = t.find(q) {
        let boundary = t[..i].chars().next_back().is_none_or(|c| !c.is_alphanumeric());
        return Some(if boundary { 0.85 } else { 0.7 });
    }
    let (mut chars, mut gaps, mut started) = (q.chars().filter(|c| !c.is_whitespace()).peekable(), 0usize, false);
    for c in t.chars() {
        match chars.peek() {
            Some(x) if *x == c => {
                chars.next();
                started = true;
            }
            Some(_) if started => gaps += 1,
            Some(_) => {}
            None => break,
        }
    }
    let len = q.chars().count();
    (chars.peek().is_none() && gaps <= len * 2).then(|| 0.5 - 0.3 * gaps as f64 / (len * 2).max(1) as f64)
}

impl Engine {
    pub fn search(&self, query: &str, limit: usize) -> Result<Vec<Value>> {
        let q = fold_loose(query.trim());
        if q.is_empty() || q.len() > 200 {
            return Ok(vec![]);
        }
        let limit = limit.clamp(1, 200);
        let mut hits: Vec<(f64, Value)> = vec![];
        let mut other = |kind: &str, id: &str, title: &str, sub: String, route: &str| {
            if let Some(s) = score(&q, title) {
                hits.push((s + 0.03, json!({ "type": kind, "id": id, "title": title, "subtitle": sub, "route": route, "score": s })));
            }
        };
        for l in self.locations()? {
            other("location", &l.id, &l.name, l.path, "/locations");
        }
        for r in self.rules()? {
            other("rule", &r.id, &r.name, r.description, "/rules");
        }
        let pt = self.portuguese();
        for c in self.categories()? {
            let n = c.custom_name.unwrap_or(if pt { c.name_pt } else { c.name_en });
            other("category", &c.id, &n, c.file_count.to_string(), "/categories");
        }
        if q.len() <= 12 {
            for x in self.extensions()?.into_iter().filter(|x| x.extension == q.trim_start_matches('.')) {
                other("extension", &x.extension, &x.extension, x.mime.unwrap_or_default(), "/extensions");
            }
        }
        for r in self.reports()? {
            other("report", &r.id, &format!("{} – {}", local_day(&r.from), local_day(&r.to)), r.moved.to_string(), "/reports");
        }
        let c = self.db.lock();
        let mut seen = HashSet::new();
        let mut files: Vec<(f64, FileEntry)> = vec![];
        let mut take = |sql: &str, arg: String, base: f64| -> Result<()> {
            let mut st = c.prepare_cached(sql)?;
            for f in st.query_map(params![arg, limit as i64 * 4], file_row)? {
                let f = f?;
                if seen.insert(f.id) {
                    files.push((score(&q, &f.name).unwrap_or(base), f));
                }
            }
            Ok(())
        };
        if query.trim().chars().count() >= 3 {
            let m = query.split_whitespace().filter(|w| w.chars().count() >= 3).map(|w| format!("\"{}\"", w.replace('"', "\"\""))).collect::<Vec<_>>().join(" ");
            if !m.is_empty() {
                take(&format!("SELECT {} FROM file_index WHERE id IN (SELECT rowid FROM file_fts WHERE file_fts MATCH ?1 LIMIT ?2)", file_cols()), m, 0.5)?;
            }
        }
        take(&format!("SELECT {} FROM file_index WHERE name LIKE ?1 ESCAPE '\\' LIMIT ?2", file_cols()), like(query.trim()), 0.5)?;
        if files.len() < 5 && q.chars().count() >= 3 {
            let mut st = c.prepare_cached("SELECT id,name FROM file_index LIMIT 100000")?;
            let mut best: Vec<(f64, i64)> =
                st.query_map([], |r| Ok((r.get::<_, i64>(0)?, r.get::<_, String>(1)?)))?.filter_map(|r| r.ok()).filter_map(|(i, n)| score(&q, &n).map(|s| (s, i))).collect();
            best.sort_by(|a, b| b.0.total_cmp(&a.0));
            for (s, id) in best.into_iter().take(limit) {
                if seen.insert(id) {
                    files.push((s, c.query_row(&format!("SELECT {} FROM file_index WHERE id=?1", file_cols()), [id], file_row)?));
                }
            }
        }
        hits.extend(files.into_iter().map(|(s, f)| (s, json!({ "type": "file", "file": f, "score": s }))));
        let mut st = c.prepare_cached(
            "SELECT id,original_name,dest_path FROM file_operations WHERE original_name LIKE ?1 ESCAPE '\\' AND state='completed' ORDER BY updated_at DESC LIMIT 5",
        )?;
        for r in st.query_map([like(query.trim())], |r| Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?, r.get::<_, String>(2)?)))? {
            let (id, title, sub) = r?;
            hits.push((0.4, json!({ "type": "operation", "id": id, "title": title, "subtitle": sub, "route": "/history", "score": 0.4 })));
        }
        hits.sort_by(|a, b| b.0.total_cmp(&a.0));
        hits.truncate(limit);
        if self.settings().general.search_history && query.trim().len() > 2 {
            c.execute("INSERT INTO search_history VALUES (?1,?2) ON CONFLICT(query) DO UPDATE SET at=excluded.at", params![query.trim(), now()])?;
            c.execute("DELETE FROM search_history WHERE query NOT IN (SELECT query FROM search_history ORDER BY at DESC LIMIT 50)", [])?;
        }
        Ok(hits.into_iter().map(|h| h.1).collect())
    }
}
