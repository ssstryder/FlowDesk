//! Backups da base de dados e exportação/importação de configuração. Nunca incluem a API key.
use crate::config::Settings;
use crate::database;
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use rusqlite::{Connection, OpenFlags, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};

const FORMAT: u32 = 1;

crate::ipc! {
    struct BackupInfo { id: String, path: String, created_at: String, size: u64, valid: bool, schema_version: i64, automatic: bool, other_mac: bool }
    /// `available` é falso quando a pasta escolhida desapareceu, por exemplo com um disco externo desligado.
    struct BackupFolder { path: String, custom: bool, available: bool }
    struct ImportPreview { token: String, format_version: u32, rules: usize, categories: usize, profiles: usize, locations: usize, has_settings: bool, new_locations: Vec<String>, kept_locations: Vec<String>, new_destinations: Vec<String>, warnings: Vec<String> }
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
    /// Pasta escolhida no seletor nativo. Fica fora das definições exportáveis: um ficheiro importado não a pode mudar.
    pub(crate) fn custom_backup_dir(&self) -> Option<PathBuf> {
        self.db.get_setting::<String>("backup_dir").ok().flatten().map(PathBuf::from)
    }
    pub fn backup_folder(&self) -> BackupFolder {
        match self.custom_backup_dir() {
            Some(p) => BackupFolder { available: real_dir(&p), path: p.to_string_lossy().into(), custom: true },
            None => BackupFolder { path: self.backup_dir().to_string_lossy().into(), custom: false, available: true },
        }
    }
    /// Os backups manuais e automáticos passam a ser criados numa subpasta própria da pasta escolhida. Os anteriores ficam onde estão.
    pub fn set_backup_folder(&self, picked: Option<&Path>) -> Result<BackupFolder> {
        let Some(picked) = picked else {
            self.db.lock().execute("DELETE FROM app_settings WHERE key='backup_dir'", [])?;
            self.changed("backups");
            return Ok(self.backup_folder());
        };
        let real = std::fs::canonicalize(picked)?;
        let own = [&self.data_dir, &self.log_dir].iter().any(|d| real.starts_with(d));
        let system = self.platform.critical_dirs().iter().any(|c| real.starts_with(c)) && !real.to_string_lossy().contains("/Library/Mobile Documents/com~apple~CloudDocs");
        if !real.is_dir() || own || system {
            return err("path_forbidden", "pasta de backups");
        }
        let dir = if real.file_name().is_some_and(|n| n == BACKUP_FOLDER) { real } else { real.join(BACKUP_FOLDER) };
        #[cfg_attr(not(unix), allow(unused_mut))]
        let mut new = std::fs::DirBuilder::new();
        #[cfg(unix)]
        std::os::unix::fs::DirBuilderExt::mode(&mut new, 0o700);
        match new.create(&dir) {
            Err(e) if e.kind() != std::io::ErrorKind::AlreadyExists => return Err(e.into()),
            _ if !real_dir(&dir) => return err("path_forbidden", "pasta de backups"),
            _ => {}
        }
        // Confirma já que é possível escrever ali, em vez de falhar no primeiro backup.
        let probe = dir.join(format!(".flowdesk-{}", new_id()));
        std::fs::OpenOptions::new().write(true).create_new(true).open(&probe)?;
        std::fs::remove_file(&probe)?;
        self.db.set_setting("backup_dir", &dir.to_string_lossy())?;
        self.changed("backups");
        Ok(self.backup_folder())
    }
    fn backup_path(&self, id: &str) -> Result<PathBuf> {
        if !id.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-') {
            return err("path_invalid", "backup");
        }
        let inside = self.backup_dir().join(format!("{id}.db"));
        let custom = self.custom_backup_dir().filter(|d| ours(id) && real_dir(d)).map(|d| d.join(format!("{id}.db")));
        [Some(inside), custom].into_iter().flatten().find(|p| p.symlink_metadata().is_ok_and(|m| m.is_file())).ok_or_else(|| AppError::code("not_found"))
    }
    pub fn backup_now(&self, kind: &str) -> Result<BackupInfo> {
        // Uma pasta partilhada pode ter cópias automáticas de vários Macs: o nome diz de qual é cada uma.
        let id = if kind == "auto" { format!("{}-{}-auto", stamp(chrono::Utc::now()), self.install_id()?) } else { format!("{}-{kind}", stamp(chrono::Utc::now())) };
        // As cópias de segurança internas (antes de restaurar, importar ou limpar) nunca dependem de um disco externo.
        let dir = match self.custom_backup_dir() {
            Some(d) if kind == "manual" || kind == "auto" => match real_dir(&d) {
                true => d,
                false if kind == "manual" => return err("backup_folder_missing", d.display()),
                false => {
                    tracing::warn!("pasta de backups indisponível: a cópia automática fica na pasta interna");
                    self.backup_dir()
                }
            },
            _ => self.backup_dir(),
        };
        clean_partials(&dir);
        let p = dir.join(format!("{id}.db"));
        self.db.backup_to(&p)?;
        let i = inspect(&p)?;
        if !i.valid {
            return Err(AppError::code("backup_invalid"));
        }
        self.changed("backups");
        Ok(i)
    }
    /// Identifica esta instalação nos nomes das cópias automáticas.
    fn install_id(&self) -> Result<String> {
        if let Some(i) = self.db.get_setting::<String>(INSTALL_KEY)? {
            return Ok(i);
        }
        let i = new_id()[..8].to_string();
        self.db.set_setting(INSTALL_KEY, &i)?;
        Ok(i)
    }
    /// As cópias automáticas de outro Mac vêm assinaladas: são precisas para mudar de Mac.
    pub fn backups(&self) -> Result<Vec<BackupInfo>> {
        let me = self.install_id()?;
        let is_db = |f: &std::fs::DirEntry| f.path().extension().is_some_and(|x| x == "db") && f.file_type().is_ok_and(|t| t.is_file());
        let mut files: Vec<PathBuf> = std::fs::read_dir(self.backup_dir())?.flatten().filter(is_db).map(|f| f.path()).collect();
        // Na pasta do utilizador só contam os ficheiros com o nome que o FlowDesk dá aos seus backups.
        if let Some(d) = self.custom_backup_dir().filter(|d| real_dir(d)) {
            let found = std::fs::read_dir(d).into_iter().flatten().flatten().filter(is_db).map(|f| f.path());
            files.extend(found.filter(|p| p.file_stem().is_some_and(|s| ours(&s.to_string_lossy()))));
        }
        let mut v: Vec<BackupInfo> = files.iter().filter_map(|p| inspect(p).ok()).collect();
        for b in &mut v {
            b.other_mac = origin(&b.id).is_some_and(|o| o != me);
        }
        v.sort_by(|a, b| b.id.cmp(&a.id));
        Ok(v)
    }
    pub fn reveal_backup(&self, id: &str) -> Result<()> {
        self.platform.reveal(&self.backup_path(id)?)
    }
    pub fn delete_backup(&self, id: &str) -> Result<()> {
        std::fs::remove_file(self.backup_path(id)?)?;
        self.changed("backups");
        Ok(())
    }
    /// Repõe um backup, guardando antes o estado atual. A monitorização fica suspensa até o utilizador a retomar.
    pub fn restore_backup(&self, id: &str) -> Result<()> {
        let _all = self.tasks.exclusive()?;
        let p = self.backup_path(id)?;
        if !inspect(&p)?.valid {
            return Err(AppError::code("backup_invalid"));
        }
        self.backup_now("prerestore")?;
        let trust = Trust {
            install: self.install_id()?,
            folder: self.db.get_setting("backup_dir")?,
            ai: self.settings().ai,
            locations: self.locations()?.into_iter().map(|l| (l.path, l.settings.ai_allowed)).collect(),
            destinations: self.destinations()?.into_iter().map(|d| d.path).collect(),
            unconfirmed: self.unconfirmed()?,
        };
        self.db.restore_from(&p, &self.data_dir.join("tmp").join(format!("{}.db", new_id())), |c| trust.keep(c))?;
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
    pub fn scheduled_backup(&self) -> Result<()> {
        let s = self.settings().data;
        let days = match s.backup_frequency.as_str() {
            "daily" => 1,
            "weekly" => 7,
            _ => return Ok(()),
        };
        // Corre a cada minuto: decide só pelo nome, sem abrir nem verificar os backups.
        let auto = self.auto_backups()?;
        let (now, limit) = (chrono::Utc::now(), chrono::Utc::now() - chrono::Duration::days(days));
        if auto.iter().any(|id| (stamp(limit)..=stamp(now)).contains(&id[..18].to_string())) {
            return Ok(());
        }
        let mut failed = self.watch.backup_failed.lock();
        if failed.is_some_and(|t| t.elapsed() < BACKUP_RETRY) {
            return Ok(());
        }
        if let Err(x) = self.backup_now("auto") {
            tracing::warn!(code = %x.code, detail = %x.message, "cópia de segurança automática");
            // Avisa uma vez; as tentativas seguintes são silenciosas até voltar a haver um backup.
            if failed.replace(std::time::Instant::now()).is_none() {
                let name = if self.portuguese() { "Cópias de segurança" } else { "Backups" };
                self.notify("error", "error", &[("location", name.into()), ("reason", x.code)], None, Some("/settings"));
            }
            return Ok(());
        }
        *failed = None;
        // A retenção só se aplica a backups automáticos.
        for old in auto.iter().skip(s.backup_retention.saturating_sub(1)) {
            self.delete_backup(old)?;
        }
        Ok(())
    }
    /// Backups automáticos completos deste Mac, do mais recente para o mais antigo.
    fn auto_backups(&self) -> Result<Vec<String>> {
        let (me, inside) = (self.install_id()?, self.backup_dir());
        let dirs = [Some(inside.clone()), self.custom_backup_dir().filter(|d| real_dir(d))];
        let files = dirs.into_iter().flatten().filter_map(|d| std::fs::read_dir(d).ok()).flatten().flatten().map(|f| f.path());
        // Sem origem no nome, só é de certeza nosso o que está na pasta interna: numa pasta escolhida pode ser de outro Mac.
        let mine = |p: &PathBuf| p.file_stem().is_some_and(|s| origin(&s.to_string_lossy()).map_or_else(|| p.starts_with(&inside), |o| o == me));
        let mut v: Vec<String> = files
            .filter(|p| p.extension().is_some_and(|x| x == "db") && mine(p) && whole(p))
            .filter_map(|p| p.file_stem().map(|s| s.to_string_lossy().to_string()))
            .filter(|id| ours(id) && id.ends_with("-auto"))
            .collect();
        v.sort_by(|a, b| b.cmp(a));
        Ok(v)
    }

    pub fn export_config(&self) -> Result<Vec<u8>> {
        let e = Export {
            app: "FlowDesk".into(),
            format_version: FORMAT,
            exported_at: now(),
            settings: Some(self.settings()),
            categories: self.categories()?.into_iter().filter(|c| !c.builtin || c.custom_name.is_some()).collect(),
            extensions: self
                .mappings()?
                .into_iter()
                .map(|(extension, m)| ExportedMapping {
                    extension,
                    category_id: m.category,
                    ignored: m.ignored,
                    protected: m.protected,
                    local_content: m.local_content,
                    ai_allowed: m.ai_allowed,
                })
                .collect(),
            rules: self.rules()?.into_iter().map(input).collect(),
            profiles: self.profiles()?.into_iter().filter(|p| !p.builtin).collect(),
            locations: self.locations()?.into_iter().map(|l| ExportedLocation { name: l.name, path: l.path, icon: l.icon, settings: l.settings, id: l.id }).collect(),
            destinations: self.destinations()?,
            dashboard: self.db.get_setting("dashboard_layout")?,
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
        if cyclic(&e.categories) {
            return err("import_invalid", "categorias em ciclo");
        }
        let mut warnings: Vec<String> = e.locations.iter().filter(|l| !Path::new(&l.path).is_dir()).map(|l| l.path.clone()).collect();
        warnings.extend(e.rules.iter().filter(|r| crate::rules::validate(r).is_err()).map(|r| r.name.clone()));
        let (have_l, have_d) = (self.locations()?, self.destinations()?);
        let (kept_locations, new_locations) = e.locations.iter().map(|l| l.path.clone()).partition(|p| have_l.iter().any(|h| h.path == *p));
        let new_destinations = e.destinations.iter().map(|d| d.path.clone()).filter(|p| !have_d.iter().any(|h| h.path == *p)).collect();
        let token = new_id();
        let p = ImportPreview {
            token: token.clone(),
            format_version: e.format_version,
            rules: e.rules.len(),
            categories: e.categories.len(),
            profiles: e.profiles.len(),
            locations: e.locations.len(),
            has_settings: e.settings.is_some(),
            new_locations,
            kept_locations,
            new_destinations,
            warnings,
        };
        let mut i = self.imports.lock();
        i.clear();
        i.insert(token, e);
        Ok(p)
    }
    /// Aplica uma importação já validada. Um ficheiro nunca enfraquece proteções nem concede autorizações:
    /// as localizações existentes ficam como estão, as novas entram desativadas, as regras também, os destinos
    /// por autorizar são ignorados e a configuração da Gemini mantém-se.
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
                    t.execute(
                        "INSERT INTO categories(id,parent_id,name_pt,name_en,custom_name,icon,color) VALUES (?1,?2,?3,?3,?3,?4,?5)",
                        params![c.id, c.parent_id, name, c.icon, c.color],
                    )?;
                }
            }
            Ok(())
        })?;
        let maps = self.mappings()?;
        for m in e.extensions {
            let h = maps.get(&m.extension);
            let (ignored, protected) = (m.ignored || h.is_some_and(|h| h.ignored), m.protected || h.is_some_and(|h| h.protected));
            let (local_content, ai_allowed) = (m.local_content && h.is_none_or(|h| h.local_content), m.ai_allowed && h.is_none_or(|h| h.ai_allowed));
            let _ = self.save_extension(ExtensionInput { extension: m.extension, category_id: m.category_id, ignored, protected, local_content, ai_allowed });
        }
        let known = self.profiles()?;
        for p in e.profiles {
            if !known.iter().any(|k| k.id == p.id) {
                crate::safety::ExclusionSet::new(&p.entries)?;
                self.db.lock().execute("INSERT INTO protection_profiles VALUES (?1,?2)", params![p.id, serde_json::to_string(&Profile { builtin: false, ..p.clone() })?])?;
            }
        }
        // Um destino só se autoriza no seletor nativo: aqui apenas se associam os que já estão autorizados.
        let authorized = self.destinations()?;
        let mut dest = std::collections::HashMap::new();
        for d in e.destinations {
            if let Some(n) = authorized.iter().find(|n| n.path == d.path) {
                dest.insert(d.id, n.id.clone());
            }
        }
        let mut locs = std::collections::HashMap::new();
        for l in e.locations {
            if let Some(h) = self.locations()?.into_iter().find(|h| h.path == l.path) {
                locs.insert(l.id, h.id);
                continue;
            }
            let Ok(a) = self.add_location(Path::new(&l.path), "custom") else { continue };
            let mut s = l.settings;
            s.watch.mode = "off".into();
            s.ai_allowed = false;
            s.central_destination_id = s.central_destination_id.and_then(|i| dest.get(&i).cloned());
            s.custom_destinations =
                s.custom_destinations.into_iter().filter_map(|c| Some(CustomDestination { destination_id: dest.get(&c.destination_id)?.clone(), ..c })).collect();
            if s.destination_mode == "central" && s.central_destination_id.is_none() {
                s.destination_mode = "internal".into();
            }
            let patch = LocationPatch { name: Some(l.name), icon: Some(l.icon), enabled: Some(false), settings: Some(s), ..Default::default() };
            if let Err(x) = self.update_location(&a.id, patch) {
                tracing::warn!(code = %x.code, "definições de localização não importadas");
            }
            locs.insert(l.id, a.id);
        }
        self.import_rules(e.rules, &dest, &locs)?;
        if let Some(mut s) = e.settings {
            let current = self.settings();
            s.general.onboarding_done = current.general.onboarding_done;
            s.ai = current.ai;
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
            r.id = None;
            // Uma regra importada nunca atua sem o utilizador a rever e ativar.
            r.enabled = false;
            let known: Vec<String> = r.location_ids.iter().filter_map(|l| locs.get(l).cloned()).collect();
            // Uma lista vazia quer dizer "todas as localizações". Se nenhuma existe neste Mac, ficam os identificadores
            // originais, que não correspondem a nada, até o utilizador escolher onde a regra se aplica.
            if !known.is_empty() {
                r.location_ids = known;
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
        let _all = ["index", "history", "factory"].contains(&target).then(|| self.tasks.exclusive()).transpose()?;
        const HISTORY: &str = "DELETE FROM operation_journal; DELETE FROM file_operations; DELETE FROM organization_sessions;";
        const INDEX: &str = "DELETE FROM file_index; DELETE FROM duplicate_entries; DELETE FROM duplicate_groups; DELETE FROM similar_entries; DELETE FROM similar_groups; DELETE FROM file_signatures; UPDATE locations SET file_count=0,total_size=0,last_scan_at=NULL;";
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
                    DELETE FROM managed_folders; DELETE FROM extension_mappings; DELETE FROM notifications; DELETE FROM reports; DELETE FROM ai_usage; DELETE FROM ai_request_metadata; DELETE FROM app_settings WHERE key<>'{INSTALL_KEY}';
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
/// O que o utilizador autorizou neste Mac. Um backup pode ter sido alterado e não o pode mudar.
struct Trust {
    install: String,
    folder: Option<String>,
    ai: crate::config::Ai,
    /// Caminho e permissão para usar a Gemini.
    locations: Vec<(String, bool)>,
    destinations: Vec<String>,
    unconfirmed: Vec<String>,
}
impl Trust {
    fn keep(&self, c: &Connection) -> Result<()> {
        let set = |k: &str, v: String| c.execute("INSERT INTO app_settings VALUES (?1,?2) ON CONFLICT(key) DO UPDATE SET value=excluded.value", params![k, v]);
        // A pasta de backups é uma escolha deste Mac, não faz parte do que se repõe.
        c.execute("DELETE FROM app_settings WHERE key='backup_dir'", [])?;
        if let Some(f) = &self.folder {
            set("backup_dir", serde_json::to_string(f)?)?;
        }
        set(INSTALL_KEY, serde_json::to_string(&self.install)?)?;
        set("monitoring_paused", "true".into())?;
        let old: Option<String> = c.query_row("SELECT value FROM app_settings WHERE key='settings'", [], |r| r.get(0)).optional()?;
        let mut s: Settings = old.and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default();
        s.ai = self.ai.clone();
        set("settings", serde_json::to_string(&s)?)?;

        let known = |p: &String| !self.unconfirmed.contains(p);
        let mut waiting = vec![];
        let rows: Vec<(String, String, String)> = c
            .prepare("SELECT l.id,l.path,s.value FROM locations l JOIN location_settings s ON s.location_id=l.id")?
            .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)))?
            .collect::<rusqlite::Result<_>>()?;
        for (id, path, value) in rows {
            let mut s: LocationSettings = serde_json::from_str(&value).unwrap_or_default();
            match self.locations.iter().find(|(p, _)| *p == path).filter(|_| known(&path)) {
                Some((_, ai)) => s.ai_allowed = *ai,
                None => {
                    s.watch.mode = "off".into();
                    c.execute("UPDATE locations SET enabled=0 WHERE id=?1", [&id])?;
                    waiting.push(path);
                }
            }
            c.execute("UPDATE location_settings SET value=?2 WHERE location_id=?1", params![id, serde_json::to_string(&s)?])?;
        }
        let dests: Vec<String> = c.prepare("SELECT path FROM authorized_destinations")?.query_map([], |r| r.get(0))?.collect::<rusqlite::Result<_>>()?;
        waiting.extend(dests.into_iter().filter(|p| !(self.destinations.contains(p) && known(p))));
        set(crate::engine::UNCONFIRMED_KEY, serde_json::to_string(&waiting)?)?;
        Ok(())
    }
}
/// Espera entre tentativas depois de uma cópia automática falhar.
const BACKUP_RETRY: std::time::Duration = std::time::Duration::from_secs(3600);
fn stamp(t: chrono::DateTime<chrono::Utc>) -> String {
    t.format("%Y%m%dT%H%M%S%3f").to_string()
}
/// O ficheiro tem o tamanho que o cabeçalho SQLite declara. Deteta cópias interrompidas sem as ler por inteiro.
fn whole(p: &Path) -> bool {
    use std::io::Read;
    let mut h = [0u8; 32];
    let Ok(len) = std::fs::File::open(p).and_then(|mut f| f.read_exact(&mut h).and_then(|()| f.metadata())).map(|m| m.len()) else { return false };
    let page = match u16::from_be_bytes([h[16], h[17]]) {
        1 => 65_536,
        n => u64::from(n),
    };
    h.starts_with(b"SQLite format 3\0") && page * u64::from(u32::from_be_bytes([h[28], h[29], h[30], h[31]])) == len
}
/// Cópias que uma falha de energia deixou a meio. As recentes podem ainda estar a ser escritas.
fn clean_partials(dir: &Path) {
    for f in std::fs::read_dir(dir).into_iter().flatten().flatten() {
        let n = f.file_name().to_string_lossy().to_string();
        let mine = n.strip_suffix(database::PARTIAL).and_then(|n| n.strip_suffix(".db")).is_some_and(named);
        let old = f.metadata().and_then(|m| m.modified()).ok().and_then(|t| t.elapsed().ok()).is_some_and(|a| a.as_secs() > 86_400);
        if mine && old {
            let _ = std::fs::remove_file(f.path());
        }
    }
}
const BACKUP_FOLDER: &str = "FlowDesk Backups";
fn real_dir(p: &Path) -> bool {
    p.symlink_metadata().is_ok_and(|m| m.is_dir())
}
/// `20261225T101112345-…`
fn named(id: &str) -> bool {
    id.split_once('-').is_some_and(|(d, _)| d.len() == 18 && d.bytes().enumerate().all(|(i, b)| if i == 8 { b == b'T' } else { b.is_ascii_digit() }))
}
/// Instalação que criou uma cópia automática: `20261225T101112345-1a2b3c4d-auto`. As versões anteriores não a indicavam.
fn origin(id: &str) -> Option<&str> {
    let o = id.get(19..)?.strip_suffix("-auto")?;
    (o.len() == 8 && o.bytes().all(|b| b.is_ascii_hexdigit())).then_some(o)
}
fn ours(id: &str) -> bool {
    named(id) && (matches!(&id[19..], "manual" | "auto") || origin(id).is_some())
}
/// Alguma categoria é, direta ou indiretamente, superior a si própria.
fn cyclic(cats: &[Category]) -> bool {
    let parent = |id: &str| cats.iter().find(|c| c.id == id).and_then(|c| c.parent_id.as_deref());
    cats.iter().any(|c| {
        let mut cur = parent(&c.id);
        // Sem ciclos, chega-se ao topo em menos passos do que o número de categorias.
        for _ in 0..cats.len() {
            let Some(p) = cur else { return false };
            cur = parent(p);
        }
        cur.is_some()
    })
}
const INSTALL_KEY: &str = "install_id";
fn input(r: Rule) -> RuleInput {
    RuleInput {
        id: Some(r.id),
        name: r.name,
        description: r.description,
        enabled: r.enabled,
        location_ids: r.location_ids,
        match_mode: r.match_mode,
        conditions: r.conditions,
        actions: r.actions,
    }
}
fn inspect(p: &Path) -> Result<BackupInfo> {
    let id = p.file_stem().unwrap_or_default().to_string_lossy().to_string();
    let m = std::fs::metadata(p)?;
    let c = Connection::open_with_flags(p, OpenFlags::SQLITE_OPEN_READ_ONLY);
    let v = c.as_ref().ok().and_then(|c| database::version_of(c).ok()).unwrap_or(0);
    let valid = v > 0 && v <= database::schema_version() && c.is_ok_and(|c| database::integrity_ok(&c));
    Ok(BackupInfo {
        path: p.to_string_lossy().into(),
        created_at: m.modified().map(|t| fmt_time(t.into())).unwrap_or_default(),
        size: m.len(),
        valid,
        schema_version: v,
        automatic: id.ends_with("-auto"),
        other_mac: false,
        id,
    })
}
