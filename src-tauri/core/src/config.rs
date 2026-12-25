//! Definições persistidas. Campos em falta assumem o valor por omissão, para tolerar versões antigas.
use crate::errors::{Result, err};
use serde::{Deserialize, Serialize};

macro_rules! section {
    ($name:ident { $($field:ident : $ty:ty = $def:expr),* $(,)? }) => {
        #[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
        #[serde(rename_all = "camelCase", default)]
        pub struct $name { $(pub $field: $ty),* }
        impl Default for $name { fn default() -> Self { Self { $($field: $def),* } } }
    };
}

section!(General { language: String = "auto".into(), close_behavior: String = "background".into(), onboarding_done: bool = false, search_history: bool = false });
section!(Appearance {
    theme: String = "system".into(),
    accent: String = "#8B5CF6".into(),
    glass: u32 = 62,
    blur: u32 = 24,
    transparency: bool = true,
    animations: bool = true,
    reduced_motion: bool = false,
    high_contrast: bool = false,
    density: String = "comfortable".into(),
    sidebar: String = "expanded".into(),
});
section!(Organization {
    max_depth: usize = 3,
    min_files_for_subfolder: usize = 1,
    date_grouping: String = "none".into(),
    confidence_threshold: f64 = 0.6,
    unknown_behavior: String = "move".into(),
    content_analysis: bool = true,
});
section!(Ai {
    enabled: bool = false, model: String = "gemini-3.5-flash-lite".into(), privacy_level: u8 = 1, full_content_acknowledged: bool = false, daily_limit: u32 = 200, monthly_limit: u32 = 3000,
    per_minute_limit: u32 = 8, timeout_secs: u64 = 30, max_files_per_request: usize = 15, max_excerpt_bytes: usize = 1500, confidence_threshold: f64 = 0.7,
    excluded_extensions: Vec<String> = vec![], excluded_categories: Vec<String> = vec!["documents.contracts".into()],
});
section!(Performance { max_concurrent_tasks: usize = 2, on_battery: String = "reduce".into(), max_hash_size_mb: u64 = 20_480 });
section!(Notifications {
    native: bool = true, quiet_enabled: bool = false, quiet_start: String = "22:00".into(), quiet_end: String = "08:00".into(), disabled_kinds: Vec<String> = vec![], max_native_per_hour: usize = 12,
});
section!(Data {
    backup_frequency: String = "daily".into(),
    backup_retention: usize = 7,
    report_include_paths: bool = false,
    log_level: String = "info".into(),
    log_retention_days: u64 = 14,
});
section!(Settings {
    general: General = General::default(),
    appearance: Appearance = Appearance::default(),
    organization: Organization = Organization::default(),
    ai: Ai = Ai::default(),
    performance: Performance = Performance::default(),
    notifications: Notifications = Notifications::default(),
    data: Data = Data::default(),
});

fn one_of(v: &str, allowed: &[&str]) -> Result<()> {
    if allowed.contains(&v) { Ok(()) } else { err("invalid_input", format!("valor não suportado: {v}")) }
}
pub fn valid_time(v: &str) -> bool {
    chrono::NaiveTime::parse_from_str(v, "%H:%M").is_ok()
}

impl Settings {
    /// Valida enumerações e limita os números a intervalos seguros.
    pub fn sanitized(mut self) -> Result<Self> {
        one_of(&self.general.language, &["auto", "pt-PT", "en"])?;
        one_of(&self.general.close_behavior, &["background", "quit"])?;
        one_of(&self.appearance.theme, &["system", "light", "dark"])?;
        one_of(&self.appearance.density, &["comfortable", "compact"])?;
        one_of(&self.appearance.sidebar, &["expanded", "icons", "hidden"])?;
        one_of(&self.organization.date_grouping, &["none", "year", "month"])?;
        one_of(&self.organization.unknown_behavior, &["move", "leave"])?;
        one_of(&self.performance.on_battery, &["normal", "reduce", "pause"])?;
        one_of(&self.data.backup_frequency, &["off", "daily", "weekly"])?;
        one_of(&self.data.log_level, &["trace", "debug", "info", "warn", "error"])?;
        let hex = self.appearance.accent.strip_prefix('#').unwrap_or("");
        if hex.len() != 6 || !hex.bytes().all(|b| b.is_ascii_hexdigit()) {
            return err("invalid_input", "cor de destaque");
        }
        if !valid_time(&self.notifications.quiet_start) || !valid_time(&self.notifications.quiet_end) {
            return err("invalid_input", "hora");
        }
        let model_ok = !self.ai.model.is_empty() && self.ai.model.len() <= 80 && self.ai.model.bytes().all(|b| b.is_ascii_alphanumeric() || b"-._".contains(&b));
        if !model_ok || self.ai.privacy_level > 3 {
            return err("invalid_input", "configuração Gemini");
        }
        // O nível 3 exige sempre a autorização explícita.
        if self.ai.privacy_level == 3 && !self.ai.full_content_acknowledged {
            self.ai.privacy_level = 2;
        }
        self.appearance.glass = self.appearance.glass.min(100);
        self.appearance.blur = self.appearance.blur.min(40);
        let o = &mut self.organization;
        o.max_depth = o.max_depth.clamp(1, 6);
        o.min_files_for_subfolder = o.min_files_for_subfolder.clamp(1, 100);
        o.confidence_threshold = o.confidence_threshold.clamp(0.0, 1.0);
        let a = &mut self.ai;
        a.per_minute_limit = a.per_minute_limit.clamp(1, 1000);
        a.timeout_secs = a.timeout_secs.clamp(5, 120);
        a.max_files_per_request = a.max_files_per_request.clamp(1, 50);
        a.max_excerpt_bytes = a.max_excerpt_bytes.clamp(100, 20_000);
        a.confidence_threshold = a.confidence_threshold.clamp(0.0, 1.0);
        for e in &mut a.excluded_extensions {
            *e = e.trim_start_matches('.').to_lowercase();
        }
        self.performance.max_concurrent_tasks = self.performance.max_concurrent_tasks.clamp(1, 8);
        self.performance.max_hash_size_mb = self.performance.max_hash_size_mb.max(1);
        self.notifications.max_native_per_hour = self.notifications.max_native_per_hour.min(200);
        self.data.backup_retention = self.data.backup_retention.clamp(1, 60);
        self.data.log_retention_days = self.data.log_retention_days.clamp(1, 365);
        Ok(self)
    }
}
