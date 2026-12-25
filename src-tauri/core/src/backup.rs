//! Backups da base de dados e exportação/importação de configuração. Nunca incluem a API key.
use crate::config::Settings;
use crate::database;
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use rusqlite::{Connection, OpenFlags, params};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

const FORMAT: u32 = 1;

crate::ipc! {
    struct BackupInfo { id: String, path: String, created_at: String, size: u64, valid: bool, schema_version: i64, automatic: bool }
    struct ImportPreview { token: String, format_version: u32, rules: usize, categories: usize, profiles: usize, locations: usize, has_settings: bool, warnings: Vec<String> }
    struct ExportedLocation { name: String, path: String, icon: String, settings: LocationSettings, #[serde(default)] id: String }
    struct ExportedMapping { extension: String, category_id: String, ignored: bool, protected: bool, local_content: bool, ai_allowed: bool }
}
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Export {
    app: String,
    format_version: u32,
    exported_at: String,
    settings: Option<Settings>,
    #[serde(default)]
    categories: Vec<Category>,
    #[serde(default)]
    extensions: Vec<ExportedMapping>,
    #[serde(default)]
    rules: Vec<RuleInput>,
    #[serde(default)]
    profiles: Vec<Profile>,
    #[serde(default)]
    locations: Vec<ExportedLocation>,
    #[serde(default)]
    destinations: Vec<Destination>,
    dashboard: Option<serde_json::Value>,
}

impl Engine {
    fn backup_dir(&self) -> PathBuf {
        self.data_dir.join("backups")
    }
    fn backup_path(&self, id: &str) -> Result<PathBuf> {
        if !id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') {
            return err("path_invalid", "backup");
        }
        let p = self.backup_dir().join(format!("{id}.db"));
        if p.is_file() { Ok(p) } else { Err(AppError::code("not_found")) }
    }
    pub fn backup_now(&self, kind: &str) -> Result<BackupInfo> {
        let id = format!("{}-{kind}", chrono::Utc::now().format("%Y%m%dT%H%M%S%3f"));
        let p = self.backup_dir().join(format!("{id}.db"));
        self.db.backup_to(&p)?;
        let i = inspect(&p)?;
        if !i.valid {
            return Err(AppError::code("backup_invalid"));
        }
        self.changed("backups");
        Ok(i)
    }
    pub fn backups(&self) -> Result<Vec<BackupInfo>> {
        let mut v: Vec<BackupInfo> = std::fs::read_dir(self.backup_dir())?.flatten().filter(|f| f.path().extension().is_some_and(|x| x == "db")).filter_map(|f| inspect(&f.path()).ok()).collect();
        v.sort_by(|a, b| b.id.cmp(&a.id));
        Ok(v)
    }
    pub fn delete_backup(&self, id: &str) -> Result<()> {
        std::fs::remove_file(self.backup_path(id)?)?;
        self.changed("backups");
        Ok(())
    }
    /// Repõe um backup, guardando antes o estado atual. A monitorização fica suspensa até o utilizador a retomar.
    pub fn restore_backup(&self, id: &str) -> Result<()> {
        if self.tasks.active() > 0 {
            return Err(AppError::code("task_busy"));
        }
        let p = self.backup_path(id)?;
        if !inspect(&p)?.valid {
            return Err(AppError::code("backup_invalid"));
        }
        self.backup_now("prerestore")?;
        self.db.restore_from(&p)?;
        self.db.set_setting("monitoring_paused", &true)?;
        self.seed_catalog()?;
        self.reload_settings()?;
        crate::recovery::reconcile(self)?;
        self.changed_all();
        Ok(())
    }
    pub(crate) fn changed_all(&self) {
        for x in ["locations", "rules", "categories", "files", "sessions", "duplicates", "notifications", "ai", "backups", "settings", "monitoring", "recovery", "reports"] {
            self.changed(x);
        }
    }
    pub(crate) fn scheduled_backup(&self) -> Result<()> {
        let s = self.settings().data;
        let days = match s.backup_frequency.as_str() {
            "daily" => 1,
            "weekly" => 7,
            _ => return Ok(()),
        };
        let all = self.backups()?;
        let auto: Vec<_> = all.iter().filter(|b| b.automatic).collect();
        if auto.first().is_some_and(|b| b.created_at > fmt_time(chrono::Utc::now() - chrono::Duration::days(days))) {
            return Ok(());
        }
        self.backup_now("auto")?;
        // A retenção só se aplica a backups automáticos.
        for old in auto.iter().skip(s.backup_retention.saturating_sub(1)) {
            self.delete_backup(&old.id)?;
        }
        Ok(())
    }

    pub fn export_config(&self) -> Result<Vec<u8>> {
        let e = Export {
            app: "FlowDesk".into(), format_version: FORMAT, exported_at: now(), settings: Some(self.settings()), categories: self.categories()?.into_iter().filter(|c| !c.builtin || c.custom_name.is_some()).collect(),
            extensions: self.mappings()?.into_iter().map(|(extension, m)| ExportedMapping { extension, category_id: m.category, ignored: m.ignored, protected: m.protected, local_content: m.local_content, ai_allowed: m.ai_allowed }).collect(),
            rules: self.rules()?.into_iter().map(input).collect(), profiles: self.profiles()?.into_iter().filter(|p| !p.builtin).collect(),
            locations: self.locations()?.into_iter().map(|l| ExportedLocation { name: l.name, path: l.path, icon: l.icon, settings: l.settings, id: l.id }).collect(), destinations: self.destinations()?, dashboard: self.db.get_setting("dashboard_layout")?,
        };
        Ok(serde_json::to_vec_pretty(&e)?)
    }
    pub fn preview_import(&self, data: &[u8]) -> Result<ImportPreview> {
        let e: Export = serde_json::from_slice(data).map_err(|e| AppError::new("import_invalid", e))?;
        if e.app != "FlowDesk" {
            return err("import_invalid", "não é uma exportação da FlowDesk");
        }
        if e.format_version == 0 || e.format_version > FORMAT {
            return err("import_version", e.format_version);
        }
        if let Some(s) = e.settings.clone() {
            s.sanitized()?;
        }
        let mut warnings: Vec<String> = e.locations.iter().filter(|l| !Path::new(&l.path).is_dir()).map(|l| l.path.clone()).collect();
        warnings.extend(e.rules.iter().filter(|r| crate::rules::validate(r).is_err()).map(|r| r.name.clone()));
        let token = new_id();
        let p = ImportPreview { token: token.clone(), format_version: e.format_version, rules: e.rules.len(), categories: e.categories.len(), profiles: e.profiles.len(), locations: e.locations.len(), has_settings: e.settings.is_some(), warnings };
        let mut i = self.imports.lock();
        i.clear();
        i.insert(token, e);
        Ok(p)
    }
    /// Aplica uma importação já validada. Não executa regras; as localizações ficam com a monitorização desligada.
    pub fn apply_import(&self, token: &str) -> Result<()> {
        let e = self.imports.lock().remove(token).ok_or_else(|| AppError::code("plan_expired"))?;
        self.backup_now("preimport")?;
        let have = self.categories()?;
        self.db.tx(|t| {
            let mut cats = e.categories.clone();
            cats.sort_by_key(|c| c.id.matches('.').count());
            for c in &cats {
                let name = crate::filesystem::names::validate_component(c.custom_name.as_deref().unwrap_or(&c.name_pt))?;
                if have.iter().any(|h| h.id == c.id) {
                    t.execute("UPDATE categories SET custom_name=?2 WHERE id=?1", params![c.id, name])?;
                } else {
                    t.execute("INSERT INTO categories(id,parent_id,name_pt,name_en,custom_name,icon,color) VALUES (?1,?2,?3,?3,?3,?4,?5)", params![c.id, c.parent_id, name, c.icon, c.color])?;
                }
            }
            Ok(())
        })?;
        for m in e.extensions {
            let _ = self.save_extension(ExtensionInput { extension: m.extension, category_id: m.category_id, ignored: m.ignored, protected: m.protected, local_content: m.local_content, ai_allowed: m.ai_allowed });
        }
        let known = self.profiles()?;
        for p in e.profiles {
            if !known.iter().any(|k| k.id == p.id) {
                crate::safety::ExclusionSet::new(&p.entries)?;
                self.db.lock().execute("INSERT INTO protection_profiles VALUES (?1,?2)", params![p.id, serde_json::to_string(&Profile { builtin: false, ..p.clone() })?])?;
            }
        }
        // Destinos e localizações voltam a passar pela validação completa; os inválidos são ignorados.
        let mut dest = std::collections::HashMap::new();
        for d in e.destinations {
            if let Ok(n) = self.add_destination(Path::new(&d.path), &d.kind) {
                dest.insert(d.id, n.id);
            }
        }
        let mut locs = std::collections::HashMap::new();
        for l in e.locations {
            let added = match self.add_location(Path::new(&l.path), "custom") {
                Err(x) if x.is("location_exists") => self.locations()?.into_iter().find(|h| h.path == l.path),
                r => r.ok(),
            };
            let Some(a) = added else { continue };
            let mut s = l.settings;
            s.watch.mode = "off".into();
            s.central_destination_id = s.central_destination_id.and_then(|i| dest.get(&i).cloned());
            s.custom_destinations = s.custom_destinations.into_iter().filter_map(|c| Some(CustomDestination { destination_id: dest.get(&c.destination_id)?.clone(), ..c })).collect();
            if s.destination_mode == "central" && s.central_destination_id.is_none() {
                s.destination_mode = "internal".into();
            }
            let patch = LocationPatch { name: Some(l.name), icon: Some(l.icon), settings: Some(s), ..Default::default() };
            if let Err(x) = self.update_location(&a.id, patch) {
                tracing::warn!(code = %x.code, "definições de localização não importadas");
            }
            locs.insert(l.id, a.id);
        }
        self.import_rules(e.rules, &dest, &locs)?;
        if let Some(mut s) = e.settings {
            s.general.onboarding_done = self.settings().general.onboarding_done;
            self.update_settings(s)?;
        }
        if let Some(d) = e.dashboard {
            self.db.set_setting("dashboard_layout", &d)?;
        }
        self.changed_all();
        Ok(())
    }
    fn import_rules(&self, rules: Vec<RuleInput>, dest: &std::collections::HashMap<String, String>, locs: &std::collections::HashMap<String, String>) -> Result<usize> {
        let mut n = 0;
        for mut r in rules {
            let had = !r.location_ids.is_empty();
            r.id = None;
            r.location_ids = r.location_ids.iter().filter_map(|l| locs.get(l).cloned()).collect();
            // Sem as localizações originais, a regra ficaria global: importa-se desativada.
            if had && r.location_ids.is_empty() {
                r.enabled = false;
            }
            for a in &mut r.actions {
                if let Action::MoveToFolder { destination_id, .. } = a
                    && let Some(d) = dest.get(destination_id)
                {
                    destination_id.clone_from(d);
                }
            }
            match self.save_rule(r) {
                Ok(_) => n += 1,
                Err(x) => tracing::warn!(code = %x.code, "regra não importada"),
            }
        }
        Ok(n)
    }
    pub fn rules_json(&self) -> Result<Vec<u8>> {
        Ok(serde_json::to_vec_pretty(&serde_json::json!({ "app": "FlowDesk", "formatVersion": FORMAT, "rules": self.rules()?.into_iter().map(input).collect::<Vec<_>>() }))?)
    }
    pub fn import_rules_json(&self, data: &[u8]) -> Result<usize> {
        let v: serde_json::Value = serde_json::from_slice(data).map_err(|e| AppError::new("import_invalid", e))?;
        if v["app"] != "FlowDesk" {
            return err("import_invalid", "não é uma exportação da FlowDesk");
        }
        if v["formatVersion"].as_u64().is_none_or(|f| f == 0 || f > FORMAT.into()) {
            return Err(AppError::code("import_version"));
        }
        let rules: Vec<RuleInput> = serde_json::from_value(v["rules"].clone()).map_err(|e| AppError::new("import_invalid", e))?;
        let ids = self.location_paths()?.into_iter().map(|(i, _)| (i.clone(), i)).collect();
        self.import_rules(rules, &Default::default(), &ids)
    }

    /// Limpa apenas dados internos. Nunca toca em ficheiros do utilizador.
    pub fn clear_data(&self, target: &str) -> Result<()> {
        if ["index", "history", "factory"].contains(&target) && self.tasks.active() > 0 {
            return Err(AppError::code("task_busy"));
        }
        const HISTORY: &str = "DELETE FROM operation_journal; DELETE FROM file_operations; DELETE FROM organization_sessions;";
        const INDEX: &str = "DELETE FROM file_index; DELETE FROM duplicate_entries; DELETE FROM duplicate_groups; UPDATE locations SET file_count=0,total_size=0,last_scan_at=NULL;";
        let run = |sql: &str| self.db.tx(|t| Ok(t.execute_batch(sql)?));
        match target {
            "cache" => run("DELETE FROM classification_cache; DELETE FROM search_history;")?,
            "aiCache" => run("DELETE FROM classification_cache;")?,
            "index" => run(INDEX)?,
            "logs" => crate::diagnostics::clear_logs(&self.log_dir)?,
            "appearance" => {
                let mut s = self.settings();
                s.appearance = Default::default();
                self.update_settings(s)?;
            }
            "history" => {
                self.backup_now("prehistory")?;
                run(HISTORY)?;
            }
            "factory" => {
                self.backup_now("prefactory")?;
                run(&format!("{HISTORY}{INDEX} DELETE FROM classification_cache; DELETE FROM search_history; DELETE FROM rules; DELETE FROM locations; DELETE FROM authorized_destinations; DELETE FROM protection_profiles;
                    DELETE FROM managed_folders; DELETE FROM extension_mappings; DELETE FROM notifications; DELETE FROM reports; DELETE FROM ai_usage; DELETE FROM ai_request_metadata; DELETE FROM app_settings;
                    UPDATE categories SET parent_id=NULL WHERE builtin=0; DELETE FROM categories WHERE builtin=0; UPDATE categories SET custom_name=NULL;"))?;
                self.ai.delete_key(self)?;
                self.reload_settings()?;
            }
            t => return err("invalid_input", t),
        }
        self.changed_all();
        Ok(())
    }
}
fn input(r: Rule) -> RuleInput {
    RuleInput { id: Some(r.id), name: r.name, description: r.description, enabled: r.enabled, location_ids: r.location_ids, match_mode: r.match_mode, conditions: r.conditions, actions: r.actions }
}
fn inspect(p: &Path) -> Result<BackupInfo> {
    let id = p.file_stem().unwrap_or_default().to_string_lossy().to_string();
    let m = std::fs::metadata(p)?;
    let c = Connection::open_with_flags(p, OpenFlags::SQLITE_OPEN_READ_ONLY);
    let v = c.as_ref().ok().and_then(|c| database::version_of(c).ok()).unwrap_or(0);
    let valid = v > 0 && v <= database::schema_version() && c.is_ok_and(|c| database::integrity_ok(&c));
    Ok(BackupInfo { path: p.to_string_lossy().into(), created_at: m.modified().map(|t| fmt_time(t.into())).unwrap_or_default(), size: m.len(), valid, schema_version: v, automatic: id.ends_with("-auto"), id })
}
