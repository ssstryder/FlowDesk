//! Centro de notificações interno, com agrupamento, períodos de silêncio e limite de frequência nas nativas.
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::Result;
use rusqlite::{OptionalExtension, Row, params};
use std::collections::BTreeMap;
use std::time::{Duration, Instant};

fn row(r: &Row) -> rusqlite::Result<Notification> {
    let kind: String = r.get(1)?;
    Ok(Notification {
        id: r.get(0)?,
        title_key: format!("notifications.kinds.{kind}"),
        kind,
        severity: r.get(2)?,
        params: serde_json::from_str(&r.get::<_, String>(3)?).unwrap_or_default(),
        location_id: r.get(4)?,
        route: r.get(5)?,
        read: r.get(6)?,
        count: r.get(7)?,
        created_at: r.get(8)?,
    })
}
const COLS: &str = "id,kind,severity,params,location_id,route,read,count,created_at";

fn in_quiet(start: &str, end: &str) -> bool {
    let n = chrono::Local::now().format("%H:%M").to_string();
    let n = n.as_str();
    if start <= end { (start..end).contains(&n) } else { n >= start || n < end }
}

impl Engine {
    pub fn notify(&self, kind: &str, severity: &str, params: &[(&str, String)], location: Option<&str>, route: Option<&str>) {
        if let Err(e) = self.try_notify(kind, severity, params, location, route) {
            tracing::warn!(code = %e.code, "notificação não registada");
        }
    }
    fn try_notify(&self, kind: &str, severity: &str, new: &[(&str, String)], location: Option<&str>, route: Option<&str>) -> Result<()> {
        let s = self.settings().notifications;
        if s.disabled_kinds.iter().any(|k| k == kind) {
            return Ok(());
        }
        let mut map: BTreeMap<String, String> = new.iter().map(|(k, v)| (k.to_string(), v.clone())).collect();
        let since = fmt_time(chrono::Utc::now() - chrono::Duration::minutes(10));
        let n = {
            let c = self.db.lock();
            let prev = c
                .query_row(
                    &format!("SELECT {COLS} FROM notifications WHERE kind=?1 AND location_id IS ?2 AND read=0 AND created_at>?3 ORDER BY created_at DESC LIMIT 1"),
                    params![kind, location, since],
                    row,
                )
                .optional()?;
            let id = match &prev {
                // Agrupa com a anterior, somando os contadores.
                Some(p) => {
                    for (k, v) in &mut map {
                        if let (Ok(a), Some(Ok(b))) = (v.parse::<i64>(), p.params.get(k).map(|x| x.parse::<i64>())) {
                            *v = (a + b).to_string();
                        }
                    }
                    c.execute("UPDATE notifications SET params=?2,count=count+1,created_at=?3 WHERE id=?1", params![p.id, serde_json::to_string(&map)?, now()])?;
                    p.id.clone()
                }
                None => {
                    let id = new_id();
                    c.execute(
                        "INSERT INTO notifications(id,kind,severity,params,location_id,route,created_at) VALUES (?1,?2,?3,?4,?5,?6,?7)",
                        params![id, kind, severity, serde_json::to_string(&map)?, location, route, now()],
                    )?;
                    c.execute("DELETE FROM notifications WHERE id NOT IN (SELECT id FROM notifications ORDER BY created_at DESC LIMIT 1000)", [])?;
                    id
                }
            };
            c.query_row(&format!("SELECT {COLS} FROM notifications WHERE id=?1"), [id], row)?
        };
        self.emit("notification:new", &n);
        self.changed("notifications");
        if s.native && !(s.quiet_enabled && in_quiet(&s.quiet_start, &s.quiet_end)) {
            let mut sent = self.native_sent.lock();
            sent.retain(|t| t.elapsed() < Duration::from_secs(3600));
            if sent.len() < s.max_native_per_hour {
                sent.push_back(Instant::now());
                let (t, b) = native_text(kind, &n.params, self.portuguese());
                self.sink.native(&t, &b);
            }
        }
        Ok(())
    }
    pub fn list_notifications(&self, offset: i64, limit: i64) -> Result<serde_json::Value> {
        let c = self.db.lock();
        let mut q = c.prepare_cached(&format!("SELECT {COLS} FROM notifications ORDER BY created_at DESC LIMIT ?1 OFFSET ?2"))?;
        let items: Vec<Notification> = q.query_map([limit.clamp(1, 500), offset.max(0)], row)?.collect::<rusqlite::Result<_>>()?;
        let (total, unread): (i64, i64) = c.query_row("SELECT COUNT(*),COALESCE(SUM(read=0),0) FROM notifications", [], |r| Ok((r.get(0)?, r.get(1)?)))?;
        Ok(serde_json::json!({ "items": items, "total": total, "unread": unread }))
    }
    pub fn mark_read(&self, ids: Option<Vec<String>>) -> Result<()> {
        self.db.tx(|t| {
            match ids {
                None => {
                    t.execute("UPDATE notifications SET read=1", [])?;
                }
                Some(v) => {
                    for i in v {
                        t.execute("UPDATE notifications SET read=1 WHERE id=?1", [i])?;
                    }
                }
            }
            Ok(())
        })?;
        self.changed("notifications");
        Ok(())
    }
    pub fn clear_notifications(&self) -> Result<()> {
        self.db.lock().execute("DELETE FROM notifications", [])?;
        self.changed("notifications");
        Ok(())
    }
}

/// Texto das notificações nativas; as internas são traduzidas pela interface.
fn native_text(kind: &str, p: &BTreeMap<String, String>, pt: bool) -> (String, String) {
    let g = |k: &str| p.get(k).cloned().unwrap_or_default();
    let (moved, errors, loc) = (g("moved"), g("errors"), g("location"));
    let (t, b) = match (kind, pt) {
        ("organize_done", true) => ("Organização concluída", format!("{loc}: {moved} ficheiros organizados")),
        ("organize_done", false) => ("Organisation finished", format!("{loc}: {moved} files organised")),
        ("organize_partial", true) => ("Organização parcialmente concluída", format!("{loc}: {moved} ficheiros organizados, {errors} erros")),
        ("organize_partial", false) => ("Organisation partially finished", format!("{loc}: {moved} files organised, {errors} errors")),
        ("conflict_resolved", true) => ("Conflitos de nome resolvidos", format!("{loc}: {} ficheiros receberam um nome alternativo", g("conflicts"))),
        ("conflict_resolved", false) => ("Name conflicts resolved", format!("{loc}: {} files got an alternative name", g("conflicts"))),
        ("monitoring_started", true) => ("Monitorização ativa", String::new()),
        ("monitoring_started", false) => ("Monitoring active", String::new()),
        ("monitoring_paused", true) => ("Monitorização suspensa", String::new()),
        ("monitoring_paused", false) => ("Monitoring paused", String::new()),
        ("ai_limit", true) => ("Limite da Gemini atingido", "A organização continua com o motor local.".into()),
        ("ai_limit", false) => ("Gemini limit reached", "Organising continues with the local engine.".into()),
        ("ai_connection", true) => ("Falha de ligação à Gemini", "A organização continua com o motor local.".into()),
        ("ai_connection", false) => ("Gemini connection failed", "Organising continues with the local engine.".into()),
        ("recovery_needed", true) => ("Recuperação necessária", "Há operações interrompidas para rever.".into()),
        ("recovery_needed", false) => ("Recovery needed", "Some interrupted operations need review.".into()),
        ("backup_done", true) => ("Cópia de segurança concluída", String::new()),
        ("backup_done", false) => ("Backup finished", String::new()),
        (_, true) => ("Ocorreu um erro", String::new()),
        (_, false) => ("Something went wrong", String::new()),
    };
    (t.into(), b)
}
