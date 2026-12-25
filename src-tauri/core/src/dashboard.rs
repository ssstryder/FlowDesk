use crate::ai::AiStatus;
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::Result;
use crate::platform::VolumeInfo;
use crate::storage::{ByCategory, ByExtension};
use rusqlite::params;

const LARGE: i64 = 100 << 20;

crate::ipc! {
    struct Activity { day: String, moved: i64, local: i64, ai: i64 }
    struct NextRun { location_id: String, at: String }
    struct WidgetLayout { id: String, size: String, visible: bool }
}
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Dashboard {
    pub has_data: bool,
    pub analyzed_files: i64,
    pub organized_files: i64,
    pub monitored_locations: usize,
    pub total_locations: usize,
    pub reclaimable: i64,
    pub duplicate_groups: i64,
    pub old_files: i64,
    pub old_files_size: i64,
    pub large_files: i64,
    pub large_files_size: i64,
    pub indexed_size: i64,
    pub last_session: Option<Session>,
    pub next_run: Option<NextRun>,
    pub recent_operations: Vec<Operation>,
    pub recovery_pending: i64,
    pub by_category: Vec<ByCategory>,
    pub by_extension: Vec<ByExtension>,
    pub activity: Vec<Activity>,
    pub volumes: Vec<VolumeInfo>,
    pub ai: AiStatus,
    pub monitoring_paused: bool,
}

impl Engine {
    pub fn dashboard(&self) -> Result<Dashboard> {
        let s = self.storage()?;
        let locs = self.locations()?;
        let dup = self.duplicate_summary()?;
        let monitored = |l: &&Location| l.enabled && !["off", "manual"].contains(&l.settings.watch.mode.as_str());
        let last_session = {
            let v = self.sessions(0, 50)?.items;
            v.into_iter().find(|s| s.kind != "undo")
        };
        let recent_operations = self.operations(&OperationFilter { limit: 8, ..Default::default() })?.items;
        let year = fmt_time(chrono::Utc::now() - chrono::Duration::days(365));
        let since = fmt_time(chrono::Utc::now() - chrono::Duration::days(90));
        let c = self.db.lock();
        let pair = |sql: &str, a: &dyn rusqlite::ToSql| -> Result<(i64, i64)> { Ok(c.query_row(sql, [a], |r| Ok((r.get(0)?, r.get(1)?)))?) };
        let (old_files, old_files_size) = pair("SELECT COUNT(*),COALESCE(SUM(size),0) FROM file_index WHERE kind='file' AND modified_at<?1", &year)?;
        let (large_files, large_files_size) = pair("SELECT COUNT(*),COALESCE(SUM(size),0) FROM file_index WHERE kind='file' AND size>=?1", &LARGE)?;
        let organized_files = c.query_row("SELECT COUNT(*) FROM file_operations WHERE state='completed' AND reverts_op_id IS NULL", [], |r| r.get(0))?;
        let recovery_pending = c.query_row("SELECT COUNT(*) FROM file_operations WHERE state='recoveryRequired'", [], |r| r.get(0))?;
        let activity = c
            .prepare("SELECT date(updated_at,'localtime') d,COUNT(*),SUM(COALESCE(source,'')<>'ai'),SUM(COALESCE(source,'')='ai') FROM file_operations WHERE state='completed' AND reverts_op_id IS NULL AND updated_at>=?1 GROUP BY d ORDER BY d")?
            .query_map(params![since], |r| Ok(Activity { day: r.get(0)?, moved: r.get(1)?, local: r.get(2)?, ai: r.get(3)? }))?
            .collect::<rusqlite::Result<_>>()?;
        drop(c);
        let next_run = locs.iter().filter_map(|l| Some(NextRun { location_id: l.id.clone(), at: l.next_run_at.clone()? })).min_by(|a, b| a.at.cmp(&b.at));
        Ok(Dashboard {
            has_data: s.indexed_files > 0 || last_session.is_some(),
            analyzed_files: s.indexed_files,
            organized_files,
            monitored_locations: locs.iter().filter(monitored).count(),
            total_locations: locs.len(),
            reclaimable: dup.reclaimable,
            duplicate_groups: dup.groups,
            old_files,
            old_files_size,
            large_files,
            large_files_size,
            indexed_size: s.indexed_size,
            last_session,
            next_run,
            recent_operations,
            recovery_pending,
            by_category: s.by_category,
            by_extension: s.by_extension,
            activity,
            volumes: s.volumes,
            ai: self.ai.status(self)?,
            monitoring_paused: self.monitoring_paused(),
        })
    }
}
