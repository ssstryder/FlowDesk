//! Relatórios por período e exportação. Os caminhos só são incluídos a pedido.
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use rusqlite::params;
use std::io::Write;
use std::path::Path;

crate::ipc! {
    struct CategoryCount { category_id: String, count: i64 }
    struct Report {
        id: String, from: String, to: String, created_at: String, session_ids: Vec<String>, locations: Vec<String>, analyzed: i64, moved: i64, skipped: i64, errors: i64, conflicts: i64, categories: Vec<CategoryCount>,
        duplicate_groups: i64, ai_requests: i64, duration_ms: i64, sessions: Vec<Session>,
    }
}

/// Escreve um ficheiro escolhido pelo utilizador num diálogo nativo, sem deixar resultados parciais.
pub fn write_file(path: &Path, data: &[u8]) -> Result<()> {
    let tmp = path.with_file_name(format!(".flowdesk-{}.tmp", new_id()));
    let r = (|| {
        let mut f = std::fs::OpenOptions::new().write(true).create_new(true).open(&tmp)?;
        f.write_all(data)?;
        f.sync_all()?;
        std::fs::rename(&tmp, path)
    })();
    if r.is_err() {
        let _ = std::fs::remove_file(&tmp);
    }
    Ok(r?)
}
/// Neutraliza fórmulas ao abrir o CSV numa folha de cálculo.
fn cell(s: &str) -> String {
    if s.starts_with(['=', '+', '-', '@', '\t', '\r']) { format!("'{s}") } else { s.into() }
}
fn to_csv(rows: Vec<Vec<String>>) -> Result<Vec<u8>> {
    let mut w = csv::WriterBuilder::new().flexible(true).from_writer(vec![]);
    for r in rows {
        w.write_record(r.iter().map(|c| cell(c))).map_err(|e| AppError::new("io_error", e))?;
    }
    w.into_inner().map_err(|e| AppError::new("io_error", e.to_string()))
}
fn op_csv(o: &Operation, paths: bool) -> Vec<String> {
    let mut v = vec![
        o.created_at.clone(),
        o.original_name.clone(),
        o.final_name.clone(),
        o.size.to_string(),
        o.category_id.clone().unwrap_or_default(),
        o.state.clone(),
        o.error.as_ref().map(|e| e.code.clone()).unwrap_or_default(),
    ];
    if paths {
        v.extend([o.source_path.clone(), o.dest_path.clone()]);
    }
    v
}
fn op_head(paths: bool) -> Vec<String> {
    let mut v = vec!["date", "original_name", "final_name", "size", "category", "state", "error"];
    if paths {
        v.extend(["source_path", "dest_path"]);
    }
    v.into_iter().map(String::from).collect()
}

impl Engine {
    pub fn create_report(&self, from: &str, to: &str) -> Result<Report> {
        let parse = |s: &str| chrono::DateTime::parse_from_rfc3339(s).map(|d| fmt_time(d.to_utc())).map_err(|_| AppError::new("invalid_input", "data"));
        let (from, to) = (parse(from)?, parse(to)?);
        if from >= to {
            return err("invalid_input", "intervalo vazio");
        }
        let sessions: Vec<Session> = self.sessions_between(&from, &to)?.into_iter().filter(|s| s.kind != "undo").collect();
        let mut locations: Vec<String> = sessions.iter().map(|s| s.location_name.clone()).collect();
        locations.sort();
        locations.dedup();
        let sum = |f: fn(&Session) -> i64| sessions.iter().map(f).sum::<i64>();
        let c = self.db.lock();
        const SCOPE: &str = "FROM file_operations o JOIN organization_sessions s ON s.id=o.session_id WHERE s.kind<>'undo' AND s.started_at>=?1 AND s.started_at<?2";
        let categories = c
            .prepare(&format!("SELECT o.category_id,COUNT(*) {SCOPE} AND o.state IN ('completed','reverted') AND o.category_id IS NOT NULL GROUP BY 1 ORDER BY 2 DESC"))?
            .query_map([&from, &to], |r| Ok(CategoryCount { category_id: r.get(0)?, count: r.get(1)? }))?
            .collect::<rusqlite::Result<_>>()?;
        let r = Report {
            id: new_id(),
            created_at: now(),
            session_ids: sessions.iter().map(|s| s.id.clone()).collect(),
            locations,
            analyzed: sum(|s| s.analyzed),
            moved: sum(|s| s.moved),
            skipped: sum(|s| s.skipped),
            errors: sum(|s| s.errors),
            conflicts: c.query_row(&format!("SELECT COUNT(*) {SCOPE} AND o.renamed=1"), [&from, &to], |r| r.get(0))?,
            categories,
            duplicate_groups: c.query_row("SELECT COUNT(*) FROM duplicate_groups", [], |r| r.get(0))?,
            ai_requests: c.query_row("SELECT COUNT(*) FROM ai_request_metadata WHERE at>=?1 AND at<?2", [&from, &to], |r| r.get(0))?,
            duration_ms: sum(|s| s.duration_ms),
            sessions,
            from,
            to,
        };
        c.execute("INSERT INTO reports VALUES (?1,?2,?3)", params![r.id, r.created_at, serde_json::to_string(&r)?])?;
        drop(c);
        self.changed("reports");
        Ok(r)
    }
    pub fn reports(&self) -> Result<Vec<Report>> {
        let c = self.db.lock();
        let v: Vec<String> = c.prepare_cached("SELECT value FROM reports ORDER BY created_at DESC LIMIT 200")?.query_map([], |r| r.get(0))?.collect::<rusqlite::Result<_>>()?;
        Ok(v.iter().filter_map(|s| serde_json::from_str(s).ok()).collect())
    }
    pub fn delete_report(&self, id: &str) -> Result<()> {
        self.db.lock().execute("DELETE FROM reports WHERE id=?1", [id])?;
        self.changed("reports");
        Ok(())
    }
    pub fn render_report(&self, id: &str, format: &str, paths: bool) -> Result<Vec<u8>> {
        let r = self.reports()?.into_iter().find(|r| r.id == id).ok_or_else(|| AppError::code("not_found"))?;
        let mut ops = vec![];
        for s in &r.session_ids {
            ops.extend(self.operations(&OperationFilter { session_id: Some(s.clone()), desc: Some(false), limit: 100_000, ..Default::default() })?.items);
        }
        match format {
            "json" => {
                let mut v = serde_json::to_value(&r)?;
                v["operations"] = ops
                    .iter()
                    .map(|o| {
                        let mut x = serde_json::to_value(o).unwrap_or_default();
                        if !paths && let Some(m) = x.as_object_mut() {
                            m.remove("sourcePath");
                            m.remove("destPath");
                        }
                        x
                    })
                    .collect();
                Ok(serde_json::to_vec_pretty(&v)?)
            }
            "csv" => {
                let mut rows = vec![op_head(paths)];
                rows.extend(ops.iter().map(|o| op_csv(o, paths)));
                to_csv(rows)
            }
            "pdf" => pdf(&self.report_lines(&r, &ops, paths)?),
            f => err("invalid_input", f),
        }
    }
    pub fn render_history(&self, format: &str) -> Result<Vec<u8>> {
        let ops = self.operations(&OperationFilter { limit: 100_000, ..Default::default() })?.items;
        if format == "json" {
            return Ok(serde_json::to_vec_pretty(&ops)?);
        }
        let mut rows = vec![op_head(true)];
        rows.extend(ops.iter().map(|o| op_csv(o, true)));
        to_csv(rows)
    }
    fn report_lines(&self, r: &Report, ops: &[Operation], paths: bool) -> Result<Vec<(f32, String)>> {
        let pt = self.portuguese();
        let t = |a: &str, b: &str| if pt { a.to_string() } else { b.to_string() };
        let cats = self.categories()?;
        let cat = |id: &str| cats.iter().find(|c| c.id == id).map_or(id.to_string(), |c| c.custom_name.clone().unwrap_or(if pt { c.name_pt.clone() } else { c.name_en.clone() }));
        let mut v = vec![(20.0, t("Relatório FlowDesk", "FlowDesk report")), (10.0, format!("{} – {}", local_day(&r.from), local_day(&r.to))), (10.0, String::new())];
        for (k, x) in [
            (t("Localizações", "Locations"), r.locations.join(", ")),
            (t("Ficheiros analisados", "Files analysed"), r.analyzed.to_string()),
            (t("Ficheiros organizados", "Files organised"), r.moved.to_string()),
            (t("Ficheiros ignorados", "Files skipped"), r.skipped.to_string()),
            (t("Conflitos resolvidos", "Conflicts resolved"), r.conflicts.to_string()),
            (t("Erros", "Errors"), r.errors.to_string()),
            (t("Grupos de duplicados conhecidos", "Known duplicate groups"), r.duplicate_groups.to_string()),
            (t("Pedidos Gemini", "Gemini requests"), r.ai_requests.to_string()),
            (t("Duração", "Duration"), format!("{:.1} s", r.duration_ms as f64 / 1000.0)),
        ] {
            v.push((11.0, format!("{k}: {x}")));
        }
        v.extend([(10.0, String::new()), (14.0, t("Categorias", "Categories"))]);
        v.extend(r.categories.iter().map(|c| (10.0, format!("{}: {}", cat(&c.category_id), c.count))));
        v.extend([(10.0, String::new()), (14.0, t("Ficheiros", "Files"))]);
        for o in ops.iter().take(2000) {
            v.push((
                9.0,
                if paths {
                    format!("{}  ->  {}", o.source_path, o.dest_path)
                } else {
                    format!("{}  ->  {}", o.original_name, o.category_id.as_deref().map(cat).unwrap_or_default())
                },
            ));
        }
        if ops.len() > 2000 {
            v.push((9.0, format!("+{}", ops.len() - 2000)));
        }
        Ok(v)
    }
}

/// PDF de texto simples em Helvetica (WinAnsi cobre português e inglês).
fn pdf(lines: &[(f32, String)]) -> Result<Vec<u8>> {
    use lopdf::content::{Content, Operation as Op};
    use lopdf::{Document, Object, Stream, StringFormat, dictionary};
    let enc = |s: &str| {
        s.chars()
            .map(|c| match c {
                '–' => 0x96,
                '€' => 0x80,
                '’' => 0x92,
                c if (c as u32) < 256 => c as u32 as u8,
                _ => b'?',
            })
            .collect::<Vec<u8>>()
    };
    let mut doc = Document::with_version("1.5");
    let pages_id = doc.new_object_id();
    let font = doc.add_object(dictionary! { "Type" => "Font", "Subtype" => "Type1", "BaseFont" => "Helvetica", "Encoding" => "WinAnsiEncoding" });
    let res = doc.add_object(dictionary! { "Font" => dictionary! { "F1" => font } });
    // Quebra linhas longas com base na largura média da Helvetica.
    let mut wrapped = vec![];
    for (s, t) in lines {
        let max = (495.0 / (s * 0.5)) as usize;
        let ch: Vec<char> = t.nfc_chars();
        if ch.is_empty() {
            wrapped.push((*s, String::new()));
        }
        wrapped.extend(ch.chunks(max).map(|c| (*s, c.iter().collect::<String>())));
    }
    let mut kids: Vec<Object> = vec![];
    let mut it = wrapped.into_iter().peekable();
    while it.peek().is_some() {
        let mut ops = vec![];
        let mut y = 790.0f32;
        while let Some((s, t)) = it.next_if(|(s, _)| y - s * 1.5 > 40.0) {
            y -= s * 1.5;
            ops.extend([
                Op::new("BT", vec![]),
                Op::new("Tf", vec!["F1".into(), s.into()]),
                Op::new("Td", vec![50.into(), y.into()]),
                Op::new("Tj", vec![Object::String(enc(&t), StringFormat::Literal)]),
                Op::new("ET", vec![]),
            ]);
        }
        let data = Content { operations: ops }.encode().map_err(|e| AppError::new("internal", e))?;
        let content = doc.add_object(Stream::new(dictionary! {}, data));
        kids.push(doc.add_object(dictionary! { "Type" => "Page", "Parent" => pages_id, "Contents" => content }).into());
    }
    let count = kids.len() as i64;
    doc.objects.insert(
        pages_id,
        Object::Dictionary(dictionary! { "Type" => "Pages", "Kids" => kids, "Count" => count, "Resources" => res, "MediaBox" => vec![0.into(), 0.into(), 595.into(), 842.into()] }),
    );
    let cat = doc.add_object(dictionary! { "Type" => "Catalog", "Pages" => pages_id });
    doc.trailer.set("Root", cat);
    let mut out = vec![];
    doc.save_to(&mut out).map_err(|e| AppError::new("io_error", e))?;
    Ok(out)
}
trait Nfc {
    fn nfc_chars(&self) -> Vec<char>;
}
impl Nfc for String {
    fn nfc_chars(&self) -> Vec<char> {
        unicode_normalization::UnicodeNormalization::nfc(self.chars()).collect()
    }
}
