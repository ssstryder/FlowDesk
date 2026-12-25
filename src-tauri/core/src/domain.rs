//! Modelo partilhado com o frontend. Espelha src/types/ipc.ts.
use crate::errors::AppError;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub fn now() -> String {
    fmt_time(chrono::Utc::now())
}
pub fn fmt_time(t: chrono::DateTime<chrono::Utc>) -> String {
    t.format("%Y-%m-%dT%H:%M:%S%.3fZ").to_string()
}
/// Dia local (AAAA-MM-DD) de um instante guardado em UTC.
pub fn local_day(s: &str) -> String {
    chrono::DateTime::parse_from_rfc3339(s).map_or_else(|_| s.get(..10).unwrap_or(s).into(), |d| d.with_timezone(&chrono::Local).format("%Y-%m-%d").to_string())
}
pub fn new_id() -> String {
    uuid::Uuid::new_v4().to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Page<T> {
    pub items: Vec<T>,
    pub total: i64,
}

/// Declara uma estrutura IPC (serde camelCase).
#[macro_export]
macro_rules! ipc {
    ($($(#[$m:meta])* struct $name:ident { $($(#[$fm:meta])* $field:ident : $ty:ty),* $(,)? })*) => {$(
        #[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
        #[serde(rename_all = "camelCase")]
        $(#[$m])*
        pub struct $name { $($(#[$fm])* pub $field: $ty),* }
    )*};
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
pub struct Reason {
    pub code: String,
    pub params: BTreeMap<String, String>,
}
impl Reason {
    pub fn new(code: &str) -> Self {
        Self { code: code.into(), params: BTreeMap::new() }
    }
    pub fn with(code: &str, key: &str, value: impl Into<String>) -> Self {
        Self { code: code.into(), params: BTreeMap::from([(key.to_string(), value.into())]) }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Exclusion {
    pub kind: String,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct WatchSettings {
    pub mode: String,
    pub interval_minutes: u32,
    pub times: Vec<String>,
    pub weekdays: Vec<u32>,
    pub stability_secs: u64,
    pub max_files_per_run: usize,
    pub pause_on_battery: bool,
}
impl Default for WatchSettings {
    fn default() -> Self {
        Self {
            mode: "off".into(),
            interval_minutes: 60,
            times: vec!["18:00".into()],
            weekdays: (0..7).collect(),
            stability_secs: 10,
            max_files_per_run: 500,
            pause_on_battery: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct CustomDestination {
    pub category_id: String,
    pub destination_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct LocationSettings {
    pub destination_mode: String,
    pub central_destination_id: Option<String>,
    pub custom_destinations: Vec<CustomDestination>,
    pub scan_depth: usize,
    pub profile_id: String,
    pub date_grouping: Option<String>,
    pub ai_allowed: bool,
    pub notifications: bool,
    pub exclusions: Vec<Exclusion>,
    pub watch: WatchSettings,
}
impl Default for LocationSettings {
    fn default() -> Self {
        Self {
            destination_mode: "internal".into(),
            central_destination_id: None,
            custom_destinations: vec![],
            scan_depth: 1,
            profile_id: "default".into(),
            date_grouping: None,
            ai_allowed: true,
            notifications: true,
            exclusions: vec![],
            watch: WatchSettings::default(),
        }
    }
}

ipc! {
    struct Location {
        id: String, name: String, path: String, icon: String, kind: String, enabled: bool, favorite: bool, status: String, status_detail: Option<String>,
        file_count: i64, total_size: i64, last_scan_at: Option<String>, last_organized_at: Option<String>, next_run_at: Option<String>, overlaps: Vec<String>, settings: LocationSettings,
    }
    #[serde(default)]
    #[derive(Default)]
    struct LocationPatch { name: Option<String>, icon: Option<String>, enabled: Option<bool>, favorite: Option<bool>, settings: Option<LocationSettings> }
    struct StandardLocation { kind: String, path: String, exists: bool, added: bool }
    /// `unconfirmed`: veio de um backup reposto e espera que o utilizador volte a escolher a pasta.
    struct Destination { id: String, path: String, label: String, kind: String, exists: bool, #[serde(default)] unconfirmed: bool }
    struct Profile { id: String, name: String, builtin: bool, entries: Vec<Exclusion>, protected_categories: Vec<String>, ai_excluded: bool }
    struct Category { id: String, parent_id: Option<String>, name_pt: String, name_en: String, custom_name: Option<String>, icon: String, color: String, builtin: bool, file_count: i64, total_size: i64 }
    struct CategoryInput { id: Option<String>, parent_id: Option<String>, name: String, icon: String, color: String }
    struct ExtensionInfo {
        extension: String, mime: Option<String>, category_id: String, default_category_id: String, overridden: bool, ignored: bool, protected: bool, local_content: bool, ai_allowed: bool,
        file_count: i64, total_size: i64, rule_count: usize,
    }
    struct ExtensionInput { extension: String, category_id: String, ignored: bool, protected: bool, local_content: bool, ai_allowed: bool }
    struct RuleInput { id: Option<String>, name: String, description: String, enabled: bool, location_ids: Vec<String>, #[serde(rename = "match")] match_mode: String, conditions: Vec<Condition>, actions: Vec<Action> }
    struct Rule {
        id: String, name: String, description: String, enabled: bool, priority: i64, location_ids: Vec<String>, #[serde(rename = "match")] match_mode: String,
        conditions: Vec<Condition>, actions: Vec<Action>, created_at: String, last_run_at: Option<String>, affected_count: i64,
    }
    struct RuleConflict { rule_a: String, rule_b: String, file_count: usize, sample: Vec<String> }
    struct SampleFile { name: String, path: String }
    struct RuleTestResult { matched: usize, total: usize, sample: Vec<SampleFile> }
    struct PlanItem {
        id: u64, source_path: String, name: String, size: u64, status: String, dest_path: Option<String>, category_id: Option<String>, confidence: Option<f64>, source: Option<String>,
        reason: Reason, rule_id: Option<String>, renamed: bool, low_confidence: bool, unknown: bool,
    }
    #[derive(Default)]
    struct PlanSummary { total: usize, to_move: usize, protected: usize, skipped: usize, organized: usize, unknown: usize, low_confidence: usize, conflicts: usize, bytes: u64 }
    struct Plan {
        id: String, location_id: String, created_at: String, items: Vec<PlanItem>, folders_to_create: Vec<String>, summary: PlanSummary, ai_requests: u32, ai_candidates: usize, estimated_ms: Option<u64>,
    }
    struct Session {
        id: String, kind: String, location_id: Option<String>, location_name: String, started_at: String, finished_at: Option<String>, state: String, analyzed: i64, moved: i64, skipped: i64,
        errors: i64, duration_ms: i64, rules_version: String, undoable: i64,
    }
    struct Operation {
        id: String, session_id: String, source_path: String, dest_path: String, original_name: String, final_name: String, size: i64, hash: Option<String>, category_id: Option<String>,
        confidence: Option<f64>, source: Option<String>, rule_id: Option<String>, created_at: String, state: String, error: Option<AppError>, reverts_op_id: Option<String>,
    }
    struct UndoSkip { operation_id: String, name: String, error: AppError }
    struct UndoOutcome { reverted: usize, skipped: Vec<UndoSkip>, session_id: Option<String> }
    struct RecoveryItem { operation: Operation, source_exists: bool, dest_exists: bool, temp_exists: bool, identical: Option<bool>, actions: Vec<String> }
    struct FileEntry {
        id: i64, location_id: String, path: String, name: String, extension: String, kind: String, size: i64, allocated: i64, created_at: Option<String>, modified_at: Option<String>,
        accessed_at: Option<String>, category_id: String, protected: bool, protected_reason: Option<String>,
    }
    struct Notification {
        id: String, kind: String, severity: String, title_key: String, params: BTreeMap<String, String>, location_id: Option<String>, route: Option<String>, read: bool, count: i64, created_at: String,
    }
    struct LogLine { timestamp: String, level: String, target: String, message: String }
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct OperationFilter {
    pub session_id: Option<String>,
    pub query: Option<String>,
    pub state: Option<String>,
    pub category_id: Option<String>,
    pub sort: Option<String>,
    pub desc: Option<bool>,
    pub offset: i64,
    pub limit: i64,
}
#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct FileFilter {
    pub location_id: Option<String>,
    pub category_id: Option<String>,
    pub extension: Option<String>,
    pub min_size: Option<i64>,
    pub max_size: Option<i64>,
    pub older_than_days: Option<i64>,
    pub newer_than_days: Option<i64>,
    pub date_field: Option<String>,
    pub query: Option<String>,
    pub kind: Option<String>,
    pub sort: Option<String>,
    pub desc: Option<bool>,
    pub offset: i64,
    pub limit: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum Condition {
    Condition {
        field: String,
        op: String,
        value: String,
    },
    Group {
        #[serde(rename = "match")]
        match_mode: String,
        conditions: Vec<Condition>,
    },
}
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "camelCase", rename_all_fields = "camelCase")]
pub enum Action {
    MoveToCategory { category_id: String },
    MoveToFolder { destination_id: String, subfolder: String },
    GroupByDate { by: String },
    Ignore,
    ExcludeAi,
    Protect,
    AssignCategory { category_id: String },
}

/// Falhas simuladas, só disponíveis em modo de desenvolvimento e nos testes.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", default)]
pub struct Faults {
    pub ai: String,
    pub permission_denied: bool,
    pub interrupt_before_move: bool,
    pub interrupt_after_move: bool,
}
impl Default for Faults {
    fn default() -> Self {
        Self { ai: "none".into(), permission_denied: false, interrupt_before_move: false, interrupt_after_move: false }
    }
}
