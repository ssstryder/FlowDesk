//! Ficheiros parecidos: imagens com o mesmo aspeto, documentos com texto quase igual e versões com o mesmo nome.
//! São sugestões para o utilizador comparar. Nunca contam como duplicados nem como espaço recuperável.
use crate::classifier::{Classifier, content};
use crate::domain::*;
use crate::engine::Engine;
use crate::errors::Result;
use crate::filesystem::{hashing, names};
use crate::tasks::{TaskCtx, TaskManager};
use image::ImageDecoder;
use rusqlite::params;
use std::collections::{HashMap, HashSet};
use std::path::Path;
use std::sync::{Arc, LazyLock};

crate::ipc! {
    /// `score` só existe quando o conteúdo foi comparado; por nome não há percentagem.
    struct SimilarEntry { path: String, name: String, location_id: String, size: i64, modified_at: Option<String>, score: Option<f64> }
    struct SimilarGroup { id: String, kind: String, score: Option<f64>, entries: Vec<SimilarEntry> }
    struct SimilarSummary { groups: i64, files: i64, last_run_at: Option<String> }
}

const PERMS: usize = 128;
const BANDS: usize = 32;
const MIN_SHINGLES: usize = 40;
const TEXT_SCORE: f64 = 0.7;
const IMAGE_SCORE: f64 = 0.85;
const IMAGE_MAX: i64 = 100 << 20;
const TEXT_MAX: i64 = 25 << 20;
const SIDE: u32 = 16;

#[derive(Clone, PartialEq, Debug)]
enum Sig {
    None,
    Text(Vec<u32>),
    Image { up: [u64; 4], down: [u64; 4], color: [u8; 3], aspect: u32 },
}
impl Sig {
    fn encode(&self) -> (&'static str, Vec<u8>) {
        match self {
            Sig::None => ("none", vec![]),
            Sig::Text(v) => ("text", v.iter().flat_map(|x| x.to_le_bytes()).collect()),
            Sig::Image { up, down, color, aspect } => ("image", up.iter().chain(down).flat_map(|x| x.to_le_bytes()).chain(*color).chain(aspect.to_le_bytes()).collect()),
        }
    }
    fn decode(kind: &str, b: &[u8]) -> Option<Self> {
        let word = |i: usize| b[i * 8..][..8].try_into().map(u64::from_le_bytes).unwrap_or_default();
        match kind {
            "none" => Some(Sig::None),
            "text" if b.len() == PERMS * 4 => Some(Sig::Text(b.as_chunks::<4>().0.iter().map(|c| u32::from_le_bytes(*c)).collect())),
            "image" if b.len() == 71 => Some(Sig::Image {
                up: std::array::from_fn(word),
                down: std::array::from_fn(|i| word(i + 4)),
                color: [b[64], b[65], b[66]],
                aspect: u32::from_le_bytes([b[67], b[68], b[69], b[70]]),
            }),
            _ => None,
        }
    }
}

/// MinHash de sequências de três palavras.
fn text_sig(text: &str) -> Sig {
    let folded = names::fold_loose(text);
    let words: Vec<&str> = folded.split(|c: char| !c.is_alphanumeric()).filter(|w| !w.is_empty()).collect();
    let set: HashSet<u64> =
        words.windows(3).map(|w| w.iter().flat_map(|x| x.bytes().chain([0])).fold(0xcbf2_9ce4_8422_2325, |h: u64, b| (h ^ u64::from(b)).wrapping_mul(0x100_0000_01b3))).collect();
    if set.len() < MIN_SHINGLES {
        return Sig::None;
    }
    let mut min = vec![u32::MAX; PERMS];
    for h in set {
        for (i, m) in min.iter_mut().enumerate() {
            // splitmix64 com uma semente por permutação.
            let mut z = h.wrapping_add((i as u64 + 1).wrapping_mul(0x9e37_79b9_7f4a_7c15));
            z = (z ^ (z >> 30)).wrapping_mul(0xbf58_476d_1ce4_e5b9);
            z = (z ^ (z >> 27)).wrapping_mul(0x94d0_49bb_1331_11eb);
            *m = (*m).min((z >> 32) as u32);
        }
    }
    Sig::Text(min)
}
/// Gradiente horizontal de uma versão 17×16 em cinzento. As zonas lisas não contam, para não juntar páginas em branco.
fn image_sig(img: &image::DynamicImage) -> Sig {
    let (w, h) = (img.width(), img.height());
    if w < 32 || h < 32 {
        return Sig::None;
    }
    let small = img.thumbnail_exact(SIDE + 1, SIDE);
    let (gray, rgb) = (small.to_luma8(), small.to_rgb8());
    let (mut up, mut down) = ([0u64; 4], [0u64; 4]);
    for i in 0..SIDE * SIDE {
        let (x, y) = (i % SIDE, i / SIDE);
        let d = i32::from(gray.get_pixel(x + 1, y)[0]) - i32::from(gray.get_pixel(x, y)[0]);
        let (word, bit) = ((i / 64) as usize, 1u64 << (i % 64));
        if d > 2 {
            up[word] |= bit;
        } else if d < -2 {
            down[word] |= bit;
        }
    }
    if ones(&up) + ones(&down) < 40 {
        return Sig::None;
    }
    let n = rgb.pixels().len() as u32;
    let color = std::array::from_fn(|c| (rgb.pixels().map(|p| u32::from(p[c])).sum::<u32>() / n) as u8);
    Sig::Image { up, down, color, aspect: (f64::from(w) / f64::from(h) * 1000.0) as u32 }
}
fn ones(v: &[u64; 4]) -> u32 {
    v.iter().map(|x| x.count_ones()).sum()
}
fn load(path: &Path) -> Option<image::DynamicImage> {
    let mut r = image::ImageReader::open(path).ok()?.with_guessed_format().ok()?;
    let mut l = image::Limits::default();
    l.max_image_width = Some(20_000);
    l.max_image_height = Some(20_000);
    l.max_alloc = Some(256 << 20);
    r.limits(l);
    let mut d = r.into_decoder().ok()?;
    let turn = d.orientation().ok();
    let mut img = image::DynamicImage::from_decoder(d).ok()?;
    if let Some(t) = turn {
        img.apply_orientation(t);
    }
    Some(img)
}

fn signature(e: &Engine, cl: &Classifier, f: &File) -> Sig {
    let path = Path::new(&f.path);
    if !cl.content_enabled || cl.mappings.get(&f.ext).is_some_and(|m| !m.local_content) {
        return Sig::None;
    }
    let p = path.to_path_buf();
    match f.ext.as_str() {
        "jpg" | "jpeg" | "png" | "webp" | "gif" | "bmp" if f.size <= IMAGE_MAX => content::guarded(move || load(&p).map(|i| image_sig(&i))).unwrap_or(Sig::None),
        // Formatos que só o sistema sabe abrir.
        "heic" | "heif" | "tif" | "tiff" if f.size <= IMAGE_MAX => {
            let png = e.platform.thumbnail(path, &e.data_dir.join("tmp"));
            png.and_then(|b| content::guarded(move || image::load_from_memory_with_format(&b, image::ImageFormat::Png).ok().map(|i| image_sig(&i)))).unwrap_or(Sig::None)
        }
        x if f.size <= TEXT_MAX => content::extract(path, x, f.size as u64).map_or(Sig::None, |x| text_sig(&x.text)),
        _ => Sig::None,
    }
}
fn score(a: &Sig, b: &Sig) -> f64 {
    match (a, b) {
        (Sig::Text(a), Sig::Text(b)) => a.iter().zip(b).filter(|(x, y)| x == y).count() as f64 / PERMS as f64,
        (Sig::Image { up, down, color, aspect }, Sig::Image { up: u2, down: d2, color: c2, aspect: a2 }) => {
            if aspect.abs_diff(*a2) * 33 > *aspect.max(a2) || color.iter().zip(c2).any(|(x, y)| x.abs_diff(*y) > 24) {
                return 0.0;
            }
            let (mut diff, mut all) = (0, 0);
            for i in 0..4 {
                diff += ((up[i] ^ u2[i]) | (down[i] ^ d2[i])).count_ones();
                all += (up[i] | u2[i] | down[i] | d2[i]).count_ones();
            }
            1.0 - f64::from(diff) / f64::from(all.max(1))
        }
        _ => 0.0,
    }
}

/// Nome sem marcas de versão ou de cópia: "Copy of plano v2 (1)" e "plano" ficam iguais.
fn base_name(name: &str) -> Option<String> {
    static HEAD: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new(r"^(copy of|copia de|copy|copia) ").expect("regex"));
    static TAIL: LazyLock<regex::Regex> = LazyLock::new(|| {
        regex::Regex::new(r"(\s*\(\d{1,3}\)|[\s_.-]+(copy|copia|duplicado|final|draft|rascunho|old|antigo|v\d{1,3}|(versao|version|rev|revisao) ?\d{1,3})( \d{1,3})?)$")
            .expect("regex")
    });
    let mut s = names::fold_loose(names::split_ext(name).0).trim().to_string();
    s = HEAD.replace(&s, "").into_owned();
    while let Some(m) = TAIL.find(&s) {
        s.truncate(m.start());
    }
    let s: String = s.chars().map(|c| if c.is_alphanumeric() { c } else { ' ' }).collect();
    let s = s.split_whitespace().collect::<Vec<_>>().join(" ");
    (s.chars().filter(|c| c.is_alphabetic()).count() >= 4).then_some(s)
}

struct File {
    path: String,
    name: String,
    ext: String,
    location: String,
    size: i64,
    mtime: i64,
    modified: Option<String>,
    hash: Option<String>,
    sig: Option<Sig>,
}
struct Group {
    kind: &'static str,
    /// Índice do ficheiro e semelhança com o primeiro.
    members: Vec<(usize, Option<f64>)>,
}

/// Cada ficheiro compara-se com o primeiro do grupo e não com o último, para que as semelhanças não se encadeiem.
fn cluster(c: &TaskCtx, files: &[File]) -> Result<Vec<Group>> {
    let mut groups: Vec<Group> = vec![];
    let mut images: Vec<usize> = vec![];
    let mut bands: HashMap<(usize, [u32; 4]), Vec<usize>> = HashMap::new();
    let mut by_name: HashMap<(String, String), Vec<usize>> = HashMap::new();
    for (i, f) in files.iter().enumerate() {
        if i % 64 == 0 {
            c.checkpoint()?;
            c.progress(i as u64);
        }
        let Some(sig) = &f.sig else { continue };
        let leader = |g: usize| groups[g].members[0].0;
        let best = |ids: &mut dyn Iterator<Item = usize>, min: f64| {
            ids.map(|g| (g, score(files[leader(g)].sig.as_ref().unwrap_or(&Sig::None), sig))).filter(|x| x.1 >= min).max_by(|a, b| a.1.total_cmp(&b.1))
        };
        let (kind, hit) = match sig {
            Sig::None => {
                if let Some(n) = base_name(&f.name) {
                    let ids = by_name.entry((f.ext.clone(), n)).or_default();
                    match ids.iter().find(|g| files[leader(**g)].size <= f.size.saturating_mul(2)) {
                        Some(g) => groups[*g].members.push((i, None)),
                        None => {
                            ids.push(groups.len());
                            groups.push(Group { kind: "name", members: vec![(i, None)] });
                        }
                    }
                }
                continue;
            }
            Sig::Image { .. } => ("image", best(&mut images.iter().copied(), IMAGE_SCORE)),
            Sig::Text(v) => {
                let near: HashSet<usize> = (0..BANDS).filter_map(|b| bands.get(&(b, [v[b * 4], v[b * 4 + 1], v[b * 4 + 2], v[b * 4 + 3]]))).flatten().copied().collect();
                ("text", best(&mut near.into_iter(), TEXT_SCORE))
            }
        };
        if let Some((g, s)) = hit {
            groups[g].members.push((i, Some(s)));
            continue;
        }
        let g = groups.len();
        match sig {
            Sig::Text(v) => (0..BANDS).for_each(|b| bands.entry((b, [v[b * 4], v[b * 4 + 1], v[b * 4 + 2], v[b * 4 + 3]])).or_default().push(g)),
            _ => images.push(g),
        }
        groups.push(Group { kind, members: vec![(i, None)] });
    }
    groups.retain(|g| g.members.len() > 1);
    Ok(groups)
}

/// Retira as cópias exatas: essas pertencem à página de duplicados.
fn without_copies(c: &TaskCtx, files: &mut [File], g: &mut Group, max: i64) -> Result<()> {
    let mut sizes: HashMap<i64, usize> = HashMap::new();
    for (i, _) in &g.members {
        *sizes.entry(files[*i].size).or_default() += 1;
    }
    let mut seen = HashSet::new();
    let mut keep = vec![];
    for (i, s) in std::mem::take(&mut g.members) {
        let f = &mut files[i];
        if sizes[&f.size] > 1 && f.size <= max {
            if f.hash.is_none() {
                f.hash = match hashing::full_path(Path::new(&f.path), &mut |_| c.checkpoint()) {
                    Err(x) if x.is("cancelled") => return Err(x),
                    h => h.ok(),
                };
            }
            if f.hash.as_ref().is_none_or(|h| !seen.insert(h.clone())) {
                continue;
            }
        }
        keep.push((i, s));
    }
    g.members = keep;
    Ok(())
}

fn run(c: &TaskCtx) -> Result<()> {
    crate::index::run(c)?;
    let e = &c.engine;
    let cl = e.classifier()?;
    let max = (e.settings().performance.max_hash_size_mb as i64).saturating_mul(1 << 20);
    let mut files: Vec<File> = {
        let db = e.db.lock();
        // Os maiores primeiro: a melhor versão fica como referência do grupo. Hard links contam uma vez.
        let mut q = db.prepare(
            "SELECT f.path,f.name,f.extension,f.location_id,f.size,f.mtime_ns,f.modified_at,f.hash,s.kind,s.data
            FROM (SELECT * FROM file_index GROUP BY dev,ino) f LEFT JOIN file_signatures s ON s.path=f.path AND s.size=f.size AND s.mtime_ns=f.mtime_ns
            WHERE f.kind='file' AND f.size>0 AND COALESCE(f.protected_reason,'') NOT IN ('cloud_placeholder','incomplete_download','temporary') ORDER BY f.size DESC,f.path",
        )?;
        q.query_map([], |r| {
            let kind: Option<String> = r.get(8)?;
            let data: Option<Vec<u8>> = r.get(9)?;
            Ok(File {
                path: r.get(0)?,
                name: r.get(1)?,
                ext: r.get(2)?,
                location: r.get(3)?,
                size: r.get(4)?,
                mtime: r.get(5)?,
                modified: r.get(6)?,
                hash: r.get(7)?,
                sig: kind.zip(data).and_then(|(k, d)| Sig::decode(&k, &d)),
            })
        })?
        .collect::<rusqlite::Result<_>>()?
    };
    // Uma assinatura guardada deixa de valer se o utilizador entretanto proibiu ler o conteúdo.
    for f in &mut files {
        if !cl.content_enabled || cl.mappings.get(&f.ext).is_some_and(|m| !m.local_content) {
            f.sig = Some(Sig::None);
        }
    }
    let threads = if e.on_battery() { 2 } else { 4 };
    let mut todo: Vec<&mut File> = files.iter_mut().filter(|f| f.sig.is_none()).collect();
    c.stage("reading", Some(todo.len() as u64));
    let mut done = 0;
    for batch in todo.chunks_mut(64) {
        for few in batch.chunks_mut(threads) {
            c.checkpoint()?;
            let cl = &cl;
            std::thread::scope(|s| {
                for f in few.iter_mut() {
                    s.spawn(move || f.sig = Some(signature(e, cl, f)));
                }
            });
            done += few.len() as u64;
            c.progress(done);
        }
        e.db.tx(|t| {
            let mut q = t.prepare_cached("INSERT OR REPLACE INTO file_signatures VALUES (?1,?2,?3,?4,?5)")?;
            for f in batch.iter() {
                let (kind, data) = f.sig.as_ref().unwrap_or(&Sig::None).encode();
                q.execute(params![f.path, f.size, f.mtime, kind, data])?;
            }
            Ok(())
        })?;
    }
    c.stage("comparing", Some(files.len() as u64));
    let mut groups = cluster(c, &files)?;
    for g in &mut groups {
        without_copies(c, &mut files, g, max)?;
    }
    groups.retain(|g| g.members.len() > 1);
    c.stage("saving", None);
    e.db.tx(|t| {
        t.execute_batch("DELETE FROM similar_entries; DELETE FROM similar_groups; DELETE FROM file_signatures WHERE path NOT IN (SELECT path FROM file_index);")?;
        for g in &groups {
            let id = new_id();
            let min = g.members.iter().skip(1).filter_map(|m| m.1).min_by(f64::total_cmp);
            t.execute("INSERT INTO similar_groups VALUES (?1,?2,?3)", params![id, g.kind, min])?;
            for (n, (i, s)) in g.members.iter().enumerate() {
                let f = &files[*i];
                t.execute("INSERT INTO similar_entries VALUES (?1,?2,?3,?4,?5,?6,?7)", params![id, n as i64, f.path, f.location, f.size, f.modified, s])?;
            }
        }
        Ok(())
    })?;
    e.db.set_setting("similar_run", &now())?;
    e.changed("duplicates");
    Ok(())
}

impl Engine {
    pub fn find_similar(self: &Arc<Self>) -> Result<String> {
        Ok(TaskManager::spawn(self, "similar", None, run))
    }
    pub fn similar_summary(&self) -> Result<SimilarSummary> {
        let last_run_at = self.db.get_setting("similar_run")?;
        Ok(self.db.lock().query_row("SELECT (SELECT COUNT(*) FROM similar_groups),(SELECT COUNT(*) FROM similar_entries)", [], |r| {
            Ok(SimilarSummary { groups: r.get(0)?, files: r.get(1)?, last_run_at })
        })?)
    }
    pub fn similar_groups(&self, offset: i64, limit: i64) -> Result<Page<SimilarGroup>> {
        let c = self.db.lock();
        // Primeiro o que foi comparado pelo conteúdo, do mais para o menos parecido.
        let mut q = c.prepare("SELECT id,kind,score FROM similar_groups ORDER BY score IS NULL,score DESC,id LIMIT ?1 OFFSET ?2")?;
        let mut items: Vec<SimilarGroup> = q
            .query_map([limit.clamp(1, 200), offset.max(0)], |r| Ok(SimilarGroup { id: r.get(0)?, kind: r.get(1)?, score: r.get(2)?, entries: vec![] }))?
            .collect::<rusqlite::Result<_>>()?;
        let mut q = c.prepare("SELECT path,location_id,size,modified_at,score FROM similar_entries WHERE group_id=?1 ORDER BY position")?;
        for g in &mut items {
            g.entries = q
                .query_map([&g.id], |r| {
                    let path: String = r.get(0)?;
                    let name = Path::new(&path).file_name().unwrap_or_default().to_string_lossy().into();
                    Ok(SimilarEntry { name, path, location_id: r.get(1)?, size: r.get(2)?, modified_at: r.get(3)?, score: r.get(4)? })
                })?
                .collect::<rusqlite::Result<_>>()?;
        }
        Ok(Page { items, total: c.query_row("SELECT COUNT(*) FROM similar_groups", [], |r| r.get(0))? })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn version_marks_are_ignored_but_different_names_are_not() {
        for n in ["Plano anual.zip", "plano anual (2).zip", "Copy of Plano anual v3.zip", "Plano_anual_final.zip", "Plano anual - cópia.zip"] {
            assert_eq!(base_name(n).as_deref(), Some("plano anual"), "{n}");
        }
        assert_ne!(base_name("Viagem 2041.mov"), base_name("Viagem 2042.mov"));
        assert_eq!(base_name("IMG_2041.mov"), None, "nomes de câmara não dizem nada sobre o conteúdo");
        assert_eq!(base_name("(1).zip"), None);
    }
    #[test]
    fn signatures_survive_storage() {
        let text: String = (0..200).map(|i| format!("palavra{i} ")).collect();
        for s in [Sig::None, text_sig(&text), Sig::Image { up: [1, 2, 3, u64::MAX], down: [5, 6, 7, 8], color: [9, 10, 11], aspect: 1777 }] {
            let (k, d) = s.encode();
            assert_eq!(Sig::decode(k, &d), Some(s));
        }
        assert_eq!(Sig::decode("image", &[0; 3]), None);
    }
}
