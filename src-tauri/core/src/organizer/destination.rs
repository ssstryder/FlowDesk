//! Decide a pasta de destino. Só aqui se constroem caminhos: a IA e a interface apenas indicam categorias.
use crate::classifier::categories::UNKNOWN;
use crate::domain::{Category, Destination, Location};
use crate::engine::Engine;
use crate::errors::{AppError, Result};
use crate::filesystem::names;
use std::collections::{BTreeSet, HashMap};
use std::path::{Path, PathBuf};

pub struct Resolver {
    location: Location,
    cats: HashMap<String, Category>,
    dests: Vec<Destination>,
    max_depth: usize,
    min_files: usize,
    date: String,
    portuguese: bool,
    /// Pastas reais já existentes, por diretório e nome normalizado.
    listing: HashMap<PathBuf, HashMap<String, String>>,
    taken: HashMap<PathBuf, BTreeSet<String>>,
    pub folders: BTreeSet<PathBuf>,
}
pub struct Target {
    pub root: PathBuf,
    pub dir: PathBuf,
}

impl Resolver {
    pub fn new(e: &Engine, l: &Location) -> Result<Self> {
        let o = e.settings().organization;
        Ok(Self {
            cats: e.categories()?.into_iter().map(|c| (c.id.clone(), c)).collect(),
            dests: e.destinations()?,
            max_depth: o.max_depth,
            min_files: o.min_files_for_subfolder,
            date: l.settings.date_grouping.clone().unwrap_or(o.date_grouping),
            portuguese: e.portuguese(),
            location: l.clone(),
            listing: HashMap::new(),
            taken: HashMap::new(),
            folders: BTreeSet::new(),
        })
    }
    fn dest_root(&self, d: Option<&Destination>) -> Result<PathBuf> {
        let d = d.ok_or_else(|| AppError::code("destination_unavailable"))?;
        let p = PathBuf::from(&d.path);
        // O destino tem de continuar a ser a mesma pasta canónica que foi autorizada.
        if d.exists && !d.unconfirmed && std::fs::canonicalize(&p).is_ok_and(|r| r == p) { Ok(p) } else { Err(AppError::code("destination_unavailable")) }
    }
    /// Raiz e categorias que ainda precisam de pasta.
    fn base(&self, category: &str) -> Result<(PathBuf, Vec<String>)> {
        let mut chain = vec![];
        let mut cur = Some(category.to_string());
        // Uma base de dados antiga ou importada pode ter um ciclo: cada categoria só entra uma vez.
        while let Some(c) = cur.filter(|c| !chain.contains(c)) {
            cur = self.cats.get(&c).and_then(|x| x.parent_id.clone());
            chain.insert(0, c);
        }
        let internal = PathBuf::from(&self.location.path);
        let s = &self.location.settings;
        match s.destination_mode.as_str() {
            "central" => Ok((self.dest_root(self.dests.iter().find(|d| Some(&d.id) == s.central_destination_id.as_ref()))?, chain)),
            "custom" => {
                for i in (0..chain.len()).rev() {
                    if let Some(m) = s.custom_destinations.iter().find(|m| m.category_id == chain[i]) {
                        return Ok((self.dest_root(self.dests.iter().find(|d| d.id == m.destination_id))?, chain[i + 1..].to_vec()));
                    }
                }
                Ok((internal, chain))
            }
            "distributed" => {
                let kind = match chain[0].as_str() {
                    "documents" => "documents",
                    "images" => "pictures",
                    "videos" => "movies",
                    "audio" => "music",
                    _ => return Ok((internal, chain)),
                };
                match self.dests.iter().find(|d| d.kind == kind) {
                    Some(d) => Ok((self.dest_root(Some(d))?, chain[1..].to_vec())),
                    // Sem autorização explícita, fica dentro da localização.
                    None => Ok((internal, chain)),
                }
            }
            _ => Ok((internal, chain)),
        }
    }
    fn list(&mut self, dir: &Path) -> &mut HashMap<String, String> {
        self.listing.entry(dir.into()).or_insert_with(|| {
            let mut v: Vec<String> = std::fs::read_dir(dir)
                .into_iter()
                .flatten()
                .flatten()
                .filter(|e| e.file_type().is_ok_and(|t| t.is_dir()))
                .map(|e| e.file_name().to_string_lossy().into_owned())
                .collect();
            v.sort();
            v.into_iter().map(|n| (names::fold_loose(&n), n)).collect()
        })
    }
    /// Reutiliza uma pasta equivalente em qualquer idioma; caso contrário propõe um nome novo.
    fn step(&mut self, dir: &Path, options: &[String]) -> PathBuf {
        let have = self.list(dir);
        if let Some(n) = options.iter().find_map(|o| have.get(&names::fold_loose(o)).cloned()) {
            return dir.join(n);
        }
        let name = options[0].clone();
        have.insert(names::fold_loose(&name), name.clone());
        dir.join(name)
    }
    fn names_of(&self, id: &str) -> Vec<String> {
        let Some(c) = self.cats.get(id) else { return vec![id.replace('.', "-")] };
        let (a, b) = if self.portuguese { (&c.name_pt, &c.name_en) } else { (&c.name_en, &c.name_pt) };
        c.custom_name.iter().chain([a, b]).cloned().collect()
    }
    /// `expected` é o número de ficheiros previstos para a categoria, para evitar subpastas quase vazias.
    pub fn category(&mut self, category: &str, date_override: Option<&str>, when: Option<chrono::DateTime<chrono::Utc>>, expected: usize) -> Result<Target> {
        let (root, mut chain) = self.base(category)?;
        let mode = if category == UNKNOWN { "none" } else { date_override.unwrap_or(&self.date) };
        let mut dates = vec![];
        if let Some(t) = when.filter(|_| mode != "none") {
            let t = t.with_timezone(&chrono::Local);
            dates.push(t.format("%Y").to_string());
            if mode == "month" {
                dates.push(t.format("%Y-%m").to_string());
            }
        }
        // Com pouca profundidade disponível, a categoria principal e a data têm precedência sobre as subcategorias.
        let room = self.max_depth.saturating_sub(dates.len()).max(1);
        chain.truncate(room);
        dates.truncate(self.max_depth.saturating_sub(chain.len()));
        let mut dir = root.clone();
        let last = chain.len().saturating_sub(1);
        for (i, c) in chain.iter().enumerate() {
            let opts = self.names_of(c);
            if i == last && i > 0 && expected < self.min_files {
                let have = self.list(&dir);
                if !opts.iter().any(|o| have.contains_key(&names::fold_loose(o))) {
                    break;
                }
            }
            dir = self.step(&dir, &opts);
        }
        for d in dates {
            dir = self.step(&dir, &[d]);
        }
        Ok(Target { root, dir })
    }
    pub fn folder(&mut self, destination: &str, subfolder: &str, date: Option<&str>, when: Option<chrono::DateTime<chrono::Utc>>) -> Result<Target> {
        let root = self.dest_root(self.dests.iter().find(|d| d.id == destination))?;
        let mut dir = root.clone();
        for s in subfolder.split('/').filter(|s| !s.trim().is_empty()) {
            let n = names::validate_component(s)?;
            dir = self.step(&dir, &[n]);
        }
        if let (Some(m), Some(t)) = (date, when) {
            let t = t.with_timezone(&chrono::Local);
            dir = self.step(&dir, &[t.format("%Y").to_string()]);
            if m == "month" {
                dir = self.step(&dir, &[t.format("%Y-%m").to_string()]);
            }
        }
        Ok(Target { root, dir })
    }
    /// Reserva um nome livre no destino, contando com os outros ficheiros do mesmo plano.
    pub fn reserve(&mut self, dir: &Path, name: &str) -> (String, bool) {
        let taken = self.taken.entry(dir.into()).or_default();
        for n in 1.. {
            let c = names::numbered(name, n);
            if !taken.contains(&names::fold(&c)) && dir.join(&c).symlink_metadata().is_err() {
                taken.insert(names::fold(&c));
                return (c, n > 1);
            }
        }
        unreachable!("há sempre um nome livre")
    }
    pub fn note_folder(&mut self, root: &Path, dir: &Path) {
        let mut d = dir;
        while d != root && !d.exists() {
            self.folders.insert(d.into());
            match d.parent() {
                Some(p) => d = p,
                None => break,
            }
        }
    }
    /// Pasta atual de ficheiros por organizar, se existir.
    pub fn unknown_dir(&mut self) -> Option<Target> {
        let t = self.category(UNKNOWN, None, None, usize::MAX).ok()?;
        t.dir.is_dir().then_some(t)
    }
}

/// Nomes (normalizados) das categorias de topo, para não voltar a organizar o que já está arrumado.
pub fn top_level_names(cats: &[Category]) -> BTreeSet<String> {
    cats.iter()
        .filter(|c| c.parent_id.is_none())
        .flat_map(|c| [Some(&c.name_pt), Some(&c.name_en), c.custom_name.as_ref()].into_iter().flatten().map(|n| names::fold_loose(n)).collect::<Vec<_>>())
        .collect()
}
