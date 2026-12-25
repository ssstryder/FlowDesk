//! Categorias, extensões, regras, perfis, localizações e destinos autorizados.
use crate::classifier::{Classifier, ExtMapping, categories};
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::{AppError, Result, err};
use crate::filesystem::{names, paths};
use crate::rules;
use crate::safety::{self, ExclusionSet, Guard};
use rusqlite::{OptionalExtension, Row, params};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};

fn js<T: serde::de::DeserializeOwned>(r: &Row, i: usize) -> rusqlite::Result<T> {
    serde_json::from_str(&r.get::<_, String>(i)?).map_err(|e| rusqlite::Error::FromSqlConversionFailure(i, rusqlite::types::Type::Text, Box::new(e)))
}
fn rule_row(r: &Row) -> rusqlite::Result<Rule> {
    Ok(Rule {
        id: r.get(0)?,
        name: r.get(1)?,
        description: r.get(2)?,
        enabled: r.get(3)?,
        priority: r.get(4)?,
        location_ids: js(r, 5)?,
        match_mode: r.get(6)?,
        conditions: js(r, 7)?,
        actions: js(r, 8)?,
        created_at: r.get(9)?,
        last_run_at: r.get(10)?,
        affected_count: r.get(11)?,
    })
}
const RULE_COLS: &str = "id,name,description,enabled,priority,location_ids,match_mode,conditions,actions,created_at,last_run_at,affected_count";
const CAT_SQL: &str = "SELECT c.id,c.parent_id,c.name_pt,c.name_en,c.custom_name,c.icon,c.color,c.builtin,COUNT(f.id),COALESCE(SUM(f.size),0) FROM categories c LEFT JOIN file_index f ON f.category_id=c.id GROUP BY c.id ORDER BY c.sort,c.name_pt";

impl Engine {
    pub(crate) fn seed_catalog(&self) -> Result<()> {
        self.db.tx(|t| {
            for (i, (id, pt, en, icon, color)) in categories::BUILTIN.iter().enumerate() {
                let parent = id.rsplit_once('.').map(|(p, _)| p);
                t.execute(
                    "INSERT INTO categories(id,parent_id,name_pt,name_en,icon,color,builtin,sort) VALUES (?1,?2,?3,?4,?5,?6,1,?7) ON CONFLICT(id) DO NOTHING",
                    params![id, parent, pt, en, icon, color, i as i64],
                )?;
            }
            Ok(())
        })
    }

    // ---- categorias ----
    pub fn categories(&self) -> Result<Vec<Category>> {
        let c = self.db.lock();
        let mut q = c.prepare_cached(CAT_SQL)?;
        let v = q
            .query_map([], |r| {
                Ok(Category {
                    id: r.get(0)?,
                    parent_id: r.get(1)?,
                    name_pt: r.get(2)?,
                    name_en: r.get(3)?,
                    custom_name: r.get(4)?,
                    icon: r.get(5)?,
                    color: r.get(6)?,
                    builtin: r.get(7)?,
                    file_count: r.get(8)?,
                    total_size: r.get(9)?,
                })
            })?
            .collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    fn category_exists(&self, id: &str) -> Result<()> {
        if self.categories()?.iter().any(|c| c.id == id) { Ok(()) } else { err("not_found", format!("categoria {id}")) }
    }
    pub fn save_category(&self, i: CategoryInput) -> Result<Category> {
        let name = names::validate_component(&i.name)?;
        if !i.color.starts_with('#') || i.color.len() != 7 || !i.color[1..].bytes().all(|b| b.is_ascii_hexdigit()) || i.icon.len() > 40 {
            return err("invalid_input", "cor ou ícone");
        }
        let all = self.categories()?;
        let key = names::fold_loose(&name);
        let me = i.id.as_deref();
        let parent = match me.and_then(|id| all.iter().find(|c| c.id == id)) {
            Some(c) => c.parent_id.clone(),
            None => i.parent_id.clone(),
        };
        if let Some(p) = &parent
            && !all.iter().any(|c| &c.id == p)
        {
            return err("not_found", "categoria superior");
        }
        // Impede categorias equivalentes no mesmo nível ("Musica" e "Música").
        if all.iter().any(|c| {
            Some(c.id.as_str()) != me
                && c.parent_id == parent
                && [Some(&c.name_pt), Some(&c.name_en), c.custom_name.as_ref()].into_iter().flatten().any(|n| names::fold_loose(n) == key)
        }) {
            return err("invalid_input", "já existe uma categoria semelhante");
        }
        let id = match me {
            Some(id) => {
                let n = self.db.lock().execute("UPDATE categories SET custom_name=?2, icon=?3, color=?4 WHERE id=?1", params![id, name, i.icon, i.color])?;
                if n == 0 {
                    return Err(AppError::code("not_found"));
                }
                id.to_string()
            }
            None => {
                let depth = parent.as_deref().map_or(0, |p| p.matches('.').count() + 1);
                if depth > 3 {
                    return err("invalid_input", "demasiados níveis");
                }
                let leaf = format!("c{}", &new_id()[..8]);
                let id = parent.as_ref().map_or(leaf.clone(), |p| format!("{p}.{leaf}"));
                self.db.lock().execute(
                    "INSERT INTO categories(id,parent_id,name_pt,name_en,custom_name,icon,color) VALUES (?1,?2,?3,?3,?3,?4,?5)",
                    params![id, parent, name, i.icon, i.color],
                )?;
                id
            }
        };
        self.changed("categories");
        self.categories()?.into_iter().find(|c| c.id == id).ok_or_else(|| AppError::code("not_found"))
    }
    pub fn delete_category(&self, id: &str) -> Result<()> {
        let c = self.categories()?.into_iter().find(|c| c.id == id).ok_or_else(|| AppError::code("not_found"))?;
        if c.builtin {
            // Uma categoria integrada não se elimina: volta ao nome original.
            self.db.lock().execute("UPDATE categories SET custom_name=NULL WHERE id=?1", [id])?;
        } else {
            let used = self
                .rules()?
                .iter()
                .any(|r| r.actions.iter().any(|a| matches!(a, Action::MoveToCategory { category_id } | Action::AssignCategory { category_id } if category_id == id)));
            let children = self.categories()?.iter().any(|x| x.parent_id.as_deref() == Some(id));
            if used || children {
                return err("invalid_input", "categoria usada por regras ou subcategorias");
            }
            let parent = c.parent_id.unwrap_or_else(|| categories::UNKNOWN.into());
            self.db.tx(|t| {
                t.execute("UPDATE file_index SET category_id=?2 WHERE category_id=?1", params![id, parent])?;
                t.execute("DELETE FROM extension_mappings WHERE category_id=?1", [id])?;
                t.execute("DELETE FROM categories WHERE id=?1", [id])?;
                Ok(())
            })?;
        }
        self.changed("categories");
        Ok(())
    }

    // ---- extensões ----
    pub(crate) fn mappings(&self) -> Result<HashMap<String, ExtMapping>> {
        let c = self.db.lock();
        let mut q = c.prepare_cached("SELECT extension,category_id,ignored,protected,local_content,ai_allowed FROM extension_mappings")?;
        let v = q
            .query_map([], |r| Ok((r.get(0)?, ExtMapping { category: r.get(1)?, ignored: r.get(2)?, protected: r.get(3)?, local_content: r.get(4)?, ai_allowed: r.get(5)? })))?
            .collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    pub(crate) fn classifier(&self) -> Result<Classifier> {
        // Só um mapeamento que altere a categoria deve sobrepor-se aos padrões de nome.
        let mappings = self.mappings()?;
        Ok(Classifier { mappings, content_enabled: self.settings().organization.content_analysis })
    }
    pub fn extensions(&self) -> Result<Vec<ExtensionInfo>> {
        let maps = self.mappings()?;
        let all_rules = self.rules()?;
        let mut counts: HashMap<String, (i64, i64)> = HashMap::new();
        {
            let c = self.db.lock();
            let mut q = c.prepare("SELECT extension,COUNT(*),SUM(size) FROM file_index WHERE kind='file' AND extension<>'' GROUP BY extension")?;
            for r in q.query_map([], |r| Ok((r.get::<_, String>(0)?, (r.get(1)?, r.get(2)?))))? {
                let (k, v) = r?;
                counts.insert(k, v);
            }
        }
        let mut exts: HashSet<String> = categories::known_extensions().map(|(e, _, _)| e.to_string()).collect();
        exts.extend(maps.keys().cloned());
        exts.extend(counts.keys().cloned());
        fn uses(c: &Condition, ext: &str) -> bool {
            match c {
                Condition::Group { conditions, .. } => conditions.iter().any(|c| uses(c, ext)),
                Condition::Condition { field, value, .. } => field == "extension" && value.trim_start_matches('.').eq_ignore_ascii_case(ext),
            }
        }
        let mut v: Vec<_> = exts
            .into_iter()
            .map(|e| {
                let default = categories::by_extension(&e).map_or(categories::UNKNOWN, |(c, _)| c).to_string();
                let m = maps.get(&e);
                let (file_count, total_size) = counts.get(&e).copied().unwrap_or_default();
                ExtensionInfo {
                    mime: categories::mime(&e),
                    category_id: m.map_or(default.clone(), |m| m.category.clone()),
                    default_category_id: default,
                    overridden: m.is_some(),
                    ignored: m.is_some_and(|m| m.ignored),
                    protected: m.is_some_and(|m| m.protected),
                    local_content: m.is_none_or(|m| m.local_content),
                    ai_allowed: m.is_none_or(|m| m.ai_allowed),
                    file_count,
                    total_size,
                    rule_count: all_rules.iter().filter(|r| r.conditions.iter().any(|c| uses(c, &e))).count(),
                    extension: e,
                }
            })
            .collect();
        v.sort_by(|a, b| b.file_count.cmp(&a.file_count).then_with(|| a.extension.cmp(&b.extension)));
        Ok(v)
    }
    pub fn save_extension(&self, i: ExtensionInput) -> Result<()> {
        let ext = i.extension.trim().trim_start_matches('.').to_lowercase();
        if ext.is_empty() || ext.len() > 32 || !ext.chars().all(|c| c.is_alphanumeric() || "._-+!".contains(c)) {
            return err("invalid_input", "extensão");
        }
        self.category_exists(&i.category_id)?;
        self.db
            .lock()
            .execute("INSERT OR REPLACE INTO extension_mappings VALUES (?1,?2,?3,?4,?5,?6)", params![ext, i.category_id, i.ignored, i.protected, i.local_content, i.ai_allowed])?;
        self.changed("categories");
        Ok(())
    }
    pub fn reset_extension(&self, ext: Option<&str>) -> Result<()> {
        let c = self.db.lock();
        match ext {
            Some(e) => c.execute("DELETE FROM extension_mappings WHERE extension=?1", [e])?,
            None => c.execute("DELETE FROM extension_mappings", [])?,
        };
        drop(c);
        self.changed("categories");
        Ok(())
    }

    // ---- regras ----
    pub fn rules(&self) -> Result<Vec<Rule>> {
        let c = self.db.lock();
        let mut q = c.prepare_cached(&format!("SELECT {RULE_COLS} FROM rules"))?;
        let mut v: Vec<Rule> = q.query_map([], rule_row)?.collect::<rusqlite::Result<_>>()?;
        rules::sort(&mut v);
        Ok(v)
    }
    /// Impressão das regras, mapeamentos e categorias em vigor.
    pub fn rules_version(&self) -> Result<String> {
        let c = self.db.lock();
        let s: String = c.query_row("SELECT COALESCE((SELECT group_concat(id||enabled||priority||location_ids||match_mode||conditions||actions,'|') FROM (SELECT * FROM rules ORDER BY id)),'') || COALESCE((SELECT group_concat(extension||category_id||ignored||protected,'|') FROM (SELECT * FROM extension_mappings ORDER BY extension)),'')", [], |r| r.get(0))?;
        Ok(blake3::hash(s.as_bytes()).to_hex()[..12].to_string())
    }
    pub(crate) fn check_rule_refs(&self, i: &RuleInput) -> Result<()> {
        rules::validate(i)?;
        for a in &i.actions {
            match a {
                Action::MoveToCategory { category_id } | Action::AssignCategory { category_id } => self.category_exists(category_id)?,
                Action::MoveToFolder { destination_id, .. } => {
                    self.destination(destination_id)?;
                }
                _ => {}
            }
        }
        Ok(())
    }
    pub fn save_rule(&self, i: RuleInput) -> Result<Rule> {
        self.check_rule_refs(&i)?;
        let (loc, cond, act) = (serde_json::to_string(&i.location_ids)?, serde_json::to_string(&i.conditions)?, serde_json::to_string(&i.actions)?);
        let id = match &i.id {
            Some(id) => {
                let n = self.db.lock().execute(
                    "UPDATE rules SET name=?2,description=?3,enabled=?4,location_ids=?5,match_mode=?6,conditions=?7,actions=?8 WHERE id=?1",
                    params![id, i.name.trim(), i.description, i.enabled, loc, i.match_mode, cond, act],
                )?;
                if n == 0 {
                    return Err(AppError::code("not_found"));
                }
                id.clone()
            }
            None => {
                let id = new_id();
                self.db.lock().execute("INSERT INTO rules(id,name,description,enabled,priority,location_ids,match_mode,conditions,actions,created_at) VALUES (?1,?2,?3,?4,(SELECT COALESCE(MAX(priority),0)+1 FROM rules),?5,?6,?7,?8,?9)", params![id, i.name.trim(), i.description, i.enabled, loc, i.match_mode, cond, act, now()])?;
                id
            }
        };
        self.changed("rules");
        self.rules()?.into_iter().find(|r| r.id == id).ok_or_else(|| AppError::code("not_found"))
    }
    pub fn duplicate_rule(&self, id: &str) -> Result<Rule> {
        let r = self.rules()?.into_iter().find(|r| r.id == id).ok_or_else(|| AppError::code("not_found"))?;
        let suffix = if self.portuguese() { "cópia" } else { "copy" };
        self.save_rule(RuleInput {
            id: None,
            name: format!("{} ({suffix})", r.name),
            description: r.description,
            enabled: false,
            location_ids: r.location_ids,
            match_mode: r.match_mode,
            conditions: r.conditions,
            actions: r.actions,
        })
    }
    pub fn delete_rule(&self, id: &str) -> Result<()> {
        self.db.lock().execute("DELETE FROM rules WHERE id=?1", [id])?;
        self.changed("rules");
        Ok(())
    }
    pub fn reorder_rules(&self, ids: &[String]) -> Result<()> {
        self.db.tx(|t| {
            for (i, id) in ids.iter().enumerate() {
                t.execute("UPDATE rules SET priority=?2 WHERE id=?1", params![id, i as i64 + 1])?;
            }
            Ok(())
        })?;
        self.changed("rules");
        Ok(())
    }
    fn index_facts(&self, location_ids: &[String]) -> Result<Vec<rules::Facts>> {
        let c = self.db.lock();
        let mut q = c.prepare("SELECT name,path,size,created_at,modified_at,category_id,extension,location_id FROM file_index WHERE kind='file' AND protected_reason IS NULL")?;
        let time = |s: Option<String>| s.and_then(|s| chrono::DateTime::parse_from_rfc3339(&s).ok()).map(|d| d.to_utc());
        let rows = q.query_map([], |r| {
            let ext: String = r.get(6)?;
            Ok((
                r.get::<_, String>(7)?,
                rules::Facts {
                    name: r.get(0)?,
                    path: r.get(1)?,
                    size: r.get::<_, i64>(2)? as u64,
                    created: time(r.get(3)?),
                    modified: time(r.get(4)?),
                    category: r.get(5)?,
                    confidence: None,
                    mime: categories::mime(&ext),
                    metadata: Default::default(),
                },
            ))
        })?;
        let mut v = vec![];
        for r in rows {
            let (l, f) = r?;
            if location_ids.is_empty() || location_ids.contains(&l) {
                v.push(f);
            }
        }
        Ok(v)
    }
    /// Testa uma regra contra o índice, sem tocar nos ficheiros.
    pub fn test_rule(&self, i: RuleInput) -> Result<RuleTestResult> {
        self.check_rule_refs(&i)?;
        let facts = self.index_facts(&i.location_ids)?;
        let c = rules::compile_one(as_rule(i))?;
        let hits: Vec<_> = facts.iter().filter(|f| c.matches(f)).collect();
        Ok(RuleTestResult { matched: hits.len(), total: facts.len(), sample: hits.iter().take(20).map(|f| SampleFile { name: f.name.clone(), path: f.path.clone() }).collect() })
    }
    /// Pares de regras ativas que apanham os mesmos ficheiros com ações diferentes.
    pub fn rule_conflicts(&self) -> Result<Vec<RuleConflict>> {
        let active: Vec<_> = self.rules()?.into_iter().filter(|r| r.enabled).map(rules::compile_one).collect::<Result<_>>()?;
        let facts = self.index_facts(&[])?;
        let hits: Vec<HashSet<usize>> = active.iter().map(|r| facts.iter().enumerate().filter(|(_, f)| r.matches(f)).map(|(i, _)| i).collect()).collect();
        let mut out = vec![];
        for a in 0..active.len() {
            for b in a + 1..active.len() {
                let (ra, rb) = (&active[a].rule, &active[b].rule);
                let share_loc = ra.location_ids.is_empty() || rb.location_ids.is_empty() || ra.location_ids.iter().any(|l| rb.location_ids.contains(l));
                let common: Vec<_> = hits[a].intersection(&hits[b]).collect();
                if share_loc && ra.actions != rb.actions && !common.is_empty() {
                    out.push(RuleConflict {
                        rule_a: ra.id.clone(),
                        rule_b: rb.id.clone(),
                        file_count: common.len(),
                        sample: common.iter().take(5).map(|i| facts[**i].name.clone()).collect(),
                    });
                }
            }
        }
        Ok(out)
    }

    // ---- perfis ----
    pub fn profiles(&self) -> Result<Vec<Profile>> {
        let mut v = safety::builtin_profiles();
        let c = self.db.lock();
        let mut q = c.prepare_cached("SELECT value FROM protection_profiles ORDER BY id")?;
        for p in q.query_map([], |r| js::<Profile>(r, 0))? {
            v.push(p?);
        }
        Ok(v)
    }
    pub fn profile(&self, id: &str) -> Result<Profile> {
        self.profiles()?.into_iter().find(|p| p.id == id).ok_or_else(|| AppError::new("not_found", "perfil"))
    }
    pub fn save_profile(&self, mut p: Profile) -> Result<Profile> {
        if p.name.trim().is_empty() || p.name.len() > 100 {
            return err("invalid_input", "nome do perfil");
        }
        ExclusionSet::new(&p.entries)?;
        // Editar um perfil integrado cria uma cópia personalizada.
        if p.id.is_empty() || safety::builtin_profiles().iter().any(|b| b.id == p.id) {
            p.id = new_id();
        }
        p.builtin = false;
        self.db.lock().execute("INSERT OR REPLACE INTO protection_profiles VALUES (?1,?2)", params![p.id, serde_json::to_string(&p)?])?;
        self.changed("settings");
        Ok(p)
    }
    pub fn delete_profile(&self, id: &str) -> Result<()> {
        if self.locations()?.iter().any(|l| l.settings.profile_id == id) {
            return err("invalid_input", "perfil em uso por uma localização");
        }
        self.db.lock().execute("DELETE FROM protection_profiles WHERE id=?1", [id])?;
        self.changed("settings");
        Ok(())
    }

    // ---- localizações ----
    pub fn standard_locations(&self) -> Result<Vec<StandardLocation>> {
        let added = self.location_paths()?;
        Ok(["desktop", "downloads", "documents", "pictures", "movies"]
            .iter()
            .filter_map(|k| {
                let p = self.platform.special_dir(k)?;
                let real = std::fs::canonicalize(&p).ok();
                Some(StandardLocation {
                    kind: k.to_string(),
                    exists: real.is_some(),
                    added: real.as_ref().is_some_and(|r| added.iter().any(|(_, a)| a == r)),
                    path: real.unwrap_or(p).to_string_lossy().into(),
                })
            })
            .collect())
    }
    pub(crate) fn location_paths(&self) -> Result<Vec<(String, PathBuf)>> {
        let c = self.db.lock();
        let mut q = c.prepare_cached("SELECT id,path FROM locations")?;
        let v = q.query_map([], |r| Ok((r.get(0)?, PathBuf::from(r.get::<_, String>(1)?))))?.collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    pub fn locations(&self) -> Result<Vec<Location>> {
        let rows: Vec<Location> = {
            let c = self.db.lock();
            let mut q = c.prepare_cached("SELECT l.id,l.name,l.path,l.icon,l.kind,l.enabled,l.favorite,l.file_count,l.total_size,l.last_scan_at,l.last_organized_at,s.value FROM locations l JOIN location_settings s ON s.location_id=l.id ORDER BY l.created_at,l.id")?;
            q.query_map([], |r| {
                Ok(Location {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    path: r.get(2)?,
                    icon: r.get(3)?,
                    kind: r.get(4)?,
                    enabled: r.get(5)?,
                    favorite: r.get(6)?,
                    status: "ok".into(),
                    status_detail: None,
                    file_count: r.get(7)?,
                    total_size: r.get(8)?,
                    last_scan_at: r.get(9)?,
                    last_organized_at: r.get(10)?,
                    next_run_at: None,
                    overlaps: vec![],
                    settings: js(r, 11)?,
                })
            })?
            .collect::<rusqlite::Result<_>>()?
        };
        let paths: Vec<_> = rows.iter().map(|l| (l.id.clone(), PathBuf::from(&l.path))).collect();
        rows.into_iter()
            .map(|mut l| {
                let p = Path::new(&l.path);
                (l.status, l.status_detail) = self.root_status(p);
                l.overlaps = paths.iter().filter(|(id, o)| *id != l.id && paths::overlaps(o, p)).map(|(id, _)| id.clone()).collect();
                l.next_run_at = crate::watcher::next_run(self, &l)?;
                Ok(l)
            })
            .collect()
    }
    pub fn location(&self, id: &str) -> Result<Location> {
        self.locations()?.into_iter().find(|l| l.id == id).ok_or_else(|| AppError::new("not_found", "localização"))
    }
    fn root_status(&self, p: &Path) -> (String, Option<String>) {
        match std::fs::read_dir(p) {
            Err(e) if e.kind() == std::io::ErrorKind::PermissionDenied => return ("denied".into(), None),
            Err(_) => return ("missing".into(), None),
            Ok(_) => {}
        }
        match Guard::check_root(&*self.platform, &self.app_dirs(), p) {
            Err(r) => ("protected".into(), Some(r.code)),
            Ok(()) => ("ok".into(), None),
        }
    }
    /// Valida uma raiz e devolve o caminho canónico.
    fn validate_root(&self, path: &Path) -> Result<PathBuf> {
        let real = std::fs::canonicalize(path)?;
        if !real.is_dir() {
            return err("invalid_input", "não é uma pasta");
        }
        if let Err(r) = Guard::check_root(&*self.platform, &self.app_dirs(), &real) {
            return err(if r.code == "system" { "location_too_broad" } else { "location_protected" }, r.code);
        }
        std::fs::read_dir(&real)?;
        if !self.platform.exclusive_rename(&real) {
            return err("volume_unsupported", "o volume não garante movimentação sem substituição");
        }
        Ok(real)
    }
    /// `path` vem de um seletor nativo, de uma pasta padrão ou de um drop registado pelo backend, nunca de texto livre.
    pub fn add_location(&self, path: &Path, kind: &str) -> Result<Location> {
        let real = self.validate_root(path)?;
        if let Some((id, _)) = self.location_paths()?.into_iter().find(|(_, p)| *p == real) {
            // Escolher outra vez uma pasta que veio de um backup é a forma de a autorizar.
            if self.unconfirmed()?.iter().any(|p| Path::new(p) == real) {
                return self.update_location(&id, LocationPatch { enabled: Some(true), ..Default::default() });
            }
            return Err(AppError::code("location_exists"));
        }
        let kind = if kind != "custom" {
            kind.to_string()
        } else {
            ["desktop", "downloads", "documents", "pictures", "movies"]
                .iter()
                .find(|k| self.platform.special_dir(k).and_then(|p| std::fs::canonicalize(p).ok()).as_ref() == Some(&real))
                .unwrap_or(&"custom")
                .to_string()
        };
        let pt = self.portuguese();
        let (name, icon) = match kind.as_str() {
            "desktop" => (if pt { "Ambiente de trabalho" } else { "Desktop" }, "monitor"),
            "downloads" => (if pt { "Transferências" } else { "Downloads" }, "download"),
            "documents" => (if pt { "Documentos" } else { "Documents" }, "file-text"),
            "pictures" => (if pt { "Imagens" } else { "Pictures" }, "image"),
            "movies" => (if pt { "Vídeos" } else { "Movies" }, "film"),
            _ => (real.file_name().and_then(|n| n.to_str()).unwrap_or("Pasta"), "folder"),
        };
        let id = new_id();
        self.db.tx(|t| {
            t.execute("INSERT INTO locations(id,name,path,icon,kind,created_at) VALUES (?1,?2,?3,?4,?5,?6)", params![id, name, real.to_string_lossy(), icon, kind, now()])?;
            t.execute("INSERT INTO location_settings VALUES (?1,?2)", params![id, serde_json::to_string(&LocationSettings::default())?])?;
            Ok(())
        })?;
        self.confirm_root(&real.to_string_lossy())?;
        self.changed("locations");
        self.location(&id)
    }
    pub fn add_standard_location(&self, kind: &str) -> Result<Location> {
        let p = self.platform.special_dir(kind).filter(|_| kind != "music").ok_or_else(|| AppError::code("invalid_input"))?;
        self.add_location(&p, kind)
    }
    pub fn update_location(&self, id: &str, p: LocationPatch) -> Result<Location> {
        let old = self.location(id)?;
        if let Some(s) = &p.settings {
            self.validate_location_settings(s)?;
        }
        if p.name.as_ref().is_some_and(|n| n.trim().is_empty() || n.len() > 200) || p.icon.as_ref().is_some_and(|i| i.len() > 40) {
            return err("invalid_input", "nome ou ícone");
        }
        self.db.tx(|t| {
            t.execute(
                "UPDATE locations SET name=COALESCE(?2,name),icon=COALESCE(?3,icon),enabled=COALESCE(?4,enabled),favorite=COALESCE(?5,favorite) WHERE id=?1",
                params![id, p.name, p.icon, p.enabled, p.favorite],
            )?;
            if let Some(s) = &p.settings {
                t.execute("UPDATE location_settings SET value=?2 WHERE location_id=?1", params![id, serde_json::to_string(s)?])?;
                // Um horário novo conta a partir de agora: não recupera execuções passadas.
                if s.watch != old.settings.watch {
                    t.execute("UPDATE locations SET last_auto_run_at=?2 WHERE id=?1", params![id, now()])?;
                }
            }
            Ok(())
        })?;
        if p.enabled == Some(true) {
            self.confirm_root(&old.path)?;
        }
        self.changed("locations");
        self.location(id)
    }
    pub(crate) fn validate_location_settings(&self, s: &LocationSettings) -> Result<()> {
        if !["internal", "distributed", "central", "custom"].contains(&s.destination_mode.as_str()) || !(1..=10).contains(&s.scan_depth) {
            return err("invalid_input", "modo de destino ou profundidade");
        }
        if s.destination_mode == "central" {
            self.destination(s.central_destination_id.as_deref().ok_or_else(|| AppError::new("invalid_input", "destino central em falta"))?)?;
        }
        for d in &s.custom_destinations {
            self.category_exists(&d.category_id)?;
            self.destination(&d.destination_id)?;
        }
        if s.date_grouping.as_ref().is_some_and(|d| !["none", "year", "month"].contains(&d.as_str())) {
            return err("invalid_input", "agrupamento por data");
        }
        self.profile(&s.profile_id)?;
        ExclusionSet::new(&s.exclusions)?;
        let w = &s.watch;
        let ok = ["off", "manual", "instant", "interval", "daily", "custom"].contains(&w.mode.as_str())
            && (1..=10_080).contains(&w.interval_minutes)
            && (2..=3600).contains(&w.stability_secs)
            && w.max_files_per_run > 0
            && w.weekdays.iter().all(|d| *d < 7)
            && w.times.iter().all(|t| crate::config::valid_time(t));
        let needs_time = ["daily", "custom"].contains(&w.mode.as_str()) && w.times.is_empty();
        if ok && !needs_time { Ok(()) } else { err("invalid_input", "configuração de monitorização") }
    }
    /// Remove apenas o registo; a pasta física nunca é tocada.
    pub fn remove_location(&self, id: &str) -> Result<()> {
        self.db.lock().execute("DELETE FROM locations WHERE id=?1", [id])?;
        self.changed("locations");
        self.changed("files");
        Ok(())
    }
    pub fn exclude_file(&self, path: &str) -> Result<()> {
        let real = self.authorize(path)?;
        let mut best = self.locations()?.into_iter().filter(|l| real.starts_with(&l.path)).collect::<Vec<_>>();
        best.sort_by_key(|l| std::cmp::Reverse(l.path.len()));
        let Some(mut l) = best.into_iter().next() else { return Err(AppError::code("not_found")) };
        let e = Exclusion { kind: "file".into(), value: real.to_string_lossy().into() };
        if !l.settings.exclusions.contains(&e) {
            l.settings.exclusions.push(e);
            self.update_location(&l.id, LocationPatch { settings: Some(l.settings.clone()), ..Default::default() })?;
        }
        Ok(())
    }
    pub(crate) fn guard(&self, l: &Location) -> Result<Guard> {
        let nested = self.location_paths()?.into_iter().filter(|(id, p)| *id != l.id && p.starts_with(&l.path)).map(|x| x.1).collect();
        Guard::new(self.platform.clone(), self.app_dirs(), self.profile(&l.settings.profile_id)?, &l.settings.exclusions, nested)
    }

    // ---- destinos autorizados ----
    pub fn destinations(&self) -> Result<Vec<Destination>> {
        // Um destino por confirmar aparece como indisponível até o utilizador o voltar a escolher.
        let waiting = self.unconfirmed()?;
        let c = self.db.lock();
        let mut q = c.prepare_cached("SELECT id,path,label,kind FROM authorized_destinations ORDER BY created_at")?;
        let v = q
            .query_map([], |r| {
                let path: String = r.get(1)?;
                Ok(Destination { id: r.get(0)?, exists: !waiting.contains(&path) && Path::new(&path).is_dir(), path, label: r.get(2)?, kind: r.get(3)? })
            })?
            .collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    pub fn destination(&self, id: &str) -> Result<Destination> {
        self.destinations()?.into_iter().find(|d| d.id == id).ok_or_else(|| AppError::new("destination_unavailable", "destino não autorizado"))
    }
    pub fn add_destination(&self, path: &Path, kind: &str) -> Result<Destination> {
        let real = self.validate_root(path)?;
        let p = real.to_string_lossy().to_string();
        self.confirm_root(&p)?;
        if let Some(d) = self.destinations()?.into_iter().find(|d| d.path == p) {
            self.changed("locations");
            return Ok(d);
        }
        let id = new_id();
        let label = real.file_name().unwrap_or_default().to_string_lossy().to_string();
        self.db.lock().execute("INSERT INTO authorized_destinations VALUES (?1,?2,?3,?4,?5)", params![id, p, label, kind, now()])?;
        self.changed("locations");
        self.destination(&id)
    }
    pub fn authorize_system_destination(&self, kind: &str) -> Result<Destination> {
        if !["documents", "pictures", "movies", "music"].contains(&kind) {
            return err("invalid_input", kind);
        }
        self.add_destination(&self.platform.special_dir(kind).ok_or_else(|| AppError::code("unsupported"))?, kind)
    }
    pub fn remove_destination(&self, id: &str) -> Result<()> {
        let used = self.locations()?.iter().any(|l| {
            (l.settings.destination_mode == "central" && l.settings.central_destination_id.as_deref() == Some(id))
                || l.settings.custom_destinations.iter().any(|d| d.destination_id == id)
        }) || self.rules()?.iter().any(|r| r.actions.iter().any(|a| matches!(a, Action::MoveToFolder { destination_id, .. } if destination_id == id)));
        if used {
            return err("invalid_input", "destino em uso");
        }
        self.db.lock().execute("DELETE FROM authorized_destinations WHERE id=?1", [id])?;
        self.changed("locations");
        Ok(())
    }

    // ---- drag & drop ----
    /// Regista caminhos largados na janela; a interface só recebe um token.
    pub fn register_drop(&self, paths: Vec<PathBuf>) -> Result<serde_json::Value> {
        let token = new_id();
        let locs = self.location_paths()?;
        let items: Vec<_> = paths.iter().enumerate().map(|(i, p)| serde_json::json!({
            "index": i, "name": p.file_name().unwrap_or_default().to_string_lossy(), "path": p.to_string_lossy(), "isDir": p.is_dir(),
            "insideLocationId": std::fs::canonicalize(p).ok().and_then(|r| locs.iter().filter(|(_, l)| r.starts_with(l) && r != *l).max_by_key(|x| x.1.as_os_str().len()).map(|x| x.0.clone())),
        })).collect();
        let mut d = self.drops.lock();
        d.clear();
        d.insert(token.clone(), paths);
        Ok(serde_json::json!({ "token": token, "items": items }))
    }
    pub fn add_dropped_location(&self, token: &str, index: usize) -> Result<Location> {
        let p = self.drops.lock().get(token).and_then(|v| v.get(index).cloned()).ok_or_else(|| AppError::code("not_found"))?;
        self.add_location(&p, "custom")
    }
    /// Histórico de pesquisa, apenas se o utilizador o ativou.
    pub fn search_history(&self) -> Result<Vec<String>> {
        let c = self.db.lock();
        let mut q = c.prepare("SELECT query FROM search_history ORDER BY at DESC LIMIT 20")?;
        let v = q.query_map([], |r| r.get(0))?.collect::<rusqlite::Result<_>>()?;
        Ok(v)
    }
    pub fn clear_search_history(&self) -> Result<()> {
        self.db.lock().execute("DELETE FROM search_history", [])?;
        Ok(())
    }
    pub fn setting_exists(&self, key: &str) -> Result<bool> {
        Ok(self.db.lock().query_row("SELECT 1 FROM app_settings WHERE key=?1", [key], |_| Ok(())).optional()?.is_some())
    }
}

pub(crate) fn as_rule(i: RuleInput) -> Rule {
    Rule {
        id: i.id.unwrap_or_default(),
        name: i.name,
        description: i.description,
        enabled: true,
        priority: 0,
        location_ids: i.location_ids,
        match_mode: i.match_mode,
        conditions: i.conditions,
        actions: i.actions,
        created_at: String::new(),
        last_run_at: None,
        affected_count: 0,
    }
}
