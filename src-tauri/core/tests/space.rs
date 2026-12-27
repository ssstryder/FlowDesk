//! Ficheiros semelhantes, duração de vídeo, pasta dos backups e mapa do espaço.
mod common;
use common::*;
use flowdesk_core::classifier::content;
#[cfg(unix)]
use flowdesk_core::space::{SpaceItem, SpaceOverview};
use image::{DynamicImage, Rgb, RgbImage};
#[cfg(unix)]
use std::path::Path;

#[cfg(unix)]
const MB: usize = 1 << 20;

fn photo(seed: f32, w: u32, h: u32) -> DynamicImage {
    DynamicImage::ImageRgb8(RgbImage::from_fn(w, h, |x, y| {
        let (u, v) = (x as f32 / w as f32, y as f32 / h as f32);
        let a = ((u * 9.0 + seed).sin() * (v * 7.0 - seed * 2.0).cos() + 1.0) / 2.0;
        let b = ((u * 4.0 - v * 6.0 + seed * 3.0).sin() + 1.0) / 2.0;
        Rgb([(a * 255.0) as u8, (b * 200.0) as u8, ((a + b) * 100.0) as u8])
    }))
}
fn words(from: usize, n: usize) -> String {
    (from..from + n).map(|i| format!("palavra{} ", i * 7919 % 10_007)).collect()
}
fn similar(e: &Env) -> Vec<(String, Vec<String>)> {
    let t = e.wait(&e.engine.find_similar().unwrap());
    assert_eq!(t.state, "completed", "{t:?}");
    let mut v: Vec<_> = e.engine.similar_groups(0, 50).unwrap().items.into_iter().map(|g| (g.kind, g.entries.into_iter().map(|x| x.name).collect::<Vec<_>>())).collect();
    for g in &mut v {
        g.1.sort();
    }
    v.sort();
    v
}

#[test]
fn similar_files_are_found_and_kept_apart_from_exact_copies() {
    let e = Env::new();
    e.file("in/x", "");
    photo(1.0, 1200, 800).save(e.p("in/praia.png")).unwrap();
    photo(1.0, 1200, 800).resize_exact(480, 320, image::imageops::FilterType::Triangle).save(e.p("in/pequena.jpg")).unwrap();
    photo(2.3, 1200, 800).save(e.p("in/outra.png")).unwrap();
    DynamicImage::ImageRgb8(RgbImage::from_pixel(600, 600, Rgb([255; 3]))).save(e.p("in/branca.png")).unwrap();
    DynamicImage::ImageRgb8(RgbImage::from_pixel(500, 500, Rgb([255; 3]))).save(e.p("in/lisa.png")).unwrap();
    // Textos: uma revisão, um diferente e uma cópia exata, que não conta como semelhante.
    let text = words(0, 600);
    e.file("in/contrato.txt", &text);
    e.file("in/acordo assinado.txt", text.replace("palavra7919 ", "alterada "));
    e.file("in/receitas.txt", words(5000, 600));
    e.file("in/plano.md", words(8000, 500));
    e.file("in/plano igual.md", words(8000, 500));
    // Sem conteúdo comparável só conta o nome, e nunca o de coisas numeradas.
    e.file("in/maquete.zip", vec![1u8; 5000]);
    e.file("in/Maquete v2 (1).zip", vec![2u8; 4800]);
    e.file("in/IMG_2041.zip", vec![3u8; 5000]);
    e.file("in/IMG_2042.zip", vec![4u8; 5000]);
    e.location();
    let before = e.tree();
    let g = similar(&e);
    let want = |k: &str, a: &str, b: &str| (k.to_string(), vec![a.to_string(), b.to_string()]);
    assert_eq!(g, [want("image", "pequena.jpg", "praia.png"), want("name", "Maquete v2 (1).zip", "maquete.zip"), want("text", "acordo assinado.txt", "contrato.txt")]);
    assert_eq!(e.tree(), before);
    let s = e.engine.similar_summary().unwrap();
    assert_eq!((s.groups, s.files), (3, 6));
    assert_eq!(e.engine.duplicate_summary().unwrap().reclaimable, 0, "semelhante nunca é espaço recuperável");
    // A segunda procura usa as assinaturas guardadas, mas repara num ficheiro alterado.
    e.file("in/acordo assinado.txt", words(3000, 600));
    assert_eq!(similar(&e).len(), 2);
    // Sem autorização para ler conteúdo, só os nomes contam.
    e.settings(|s| s.organization.content_analysis = false);
    assert!(similar(&e).iter().all(|x| x.0 == "name"));
}

fn atom(name: &[u8; 4], body: &[u8]) -> Vec<u8> {
    [&(body.len() as u32 + 8).to_be_bytes()[..], name, body].concat()
}
fn ebml(id: &[u8], body: &[u8]) -> Vec<u8> {
    [id, &(0x1000_0000 | body.len() as u32).to_be_bytes(), body].concat()
}
#[test]
fn video_duration_comes_from_the_header() {
    let e = Env::new();
    let long = |secs: u32| {
        let mut b = vec![0u8; 12];
        b.extend(600u32.to_be_bytes());
        b.extend((secs * 600).to_be_bytes());
        [atom(b"ftyp", b"isomiso2"), atom(b"mdat", &[0; 5000]), atom(b"moov", &atom(b"mvhd", &b))].concat()
    };
    let mkv = [
        ebml(&[0x1A, 0x45, 0xDF, 0xA3], &[0; 4]),
        ebml(
            &[0x18, 0x53, 0x80, 0x67],
            &ebml(&[0x15, 0x49, 0xA9, 0x66], &[ebml(&[0x2A, 0xD7, 0xB1], &[0x0F, 0x42, 0x40]), ebml(&[0x44, 0x89], &83_000f64.to_be_bytes())].concat()),
        ),
    ]
    .concat();
    let mut avi = vec![0u8; 80];
    avi[..4].copy_from_slice(b"RIFF");
    avi[8..16].copy_from_slice(b"AVI LIST");
    avi[20..28].copy_from_slice(b"hdrlavih");
    avi[32..36].copy_from_slice(&40_000u32.to_le_bytes());
    avi[48..52].copy_from_slice(&250u32.to_le_bytes());
    let read = |n: &str, d: Vec<u8>| content::extract(&e.file(n, d), n.rsplit('.').next().unwrap(), 1).and_then(|x| x.meta.get("duration").cloned());
    assert_eq!(read("in/a.mp4", long(75)).as_deref(), Some("1:15"));
    assert_eq!(read("in/b.mov", long(3725)).as_deref(), Some("1:02:05"));
    assert_eq!(read("in/c.mkv", mkv).as_deref(), Some("1:23"));
    assert_eq!(read("in/d.avi", avi).as_deref(), Some("0:10"));
    // Cabeçalhos truncados ou com tamanhos impossíveis não dão resultado nem bloqueiam.
    assert_eq!(read("in/e.mp4", long(75)[..5030].to_vec()), None);
    assert_eq!(read("in/f.mp4", [&[0, 0, 0, 1][..], b"moov", &[0xff; 40]].concat()), None);
    assert_eq!(read("in/g.mkv", [&[0x1A, 0x45, 0xDF, 0xA3][..], &[0; 40]].concat()), None);
    e.location();
    assert_eq!(e.engine.preview(&e.p("in/a.mp4").to_string_lossy()).unwrap().metadata["duration"], "1:15");
}

#[test]
#[cfg(unix)]
fn backup_folder_is_chosen_by_the_user_and_falls_back_safely() {
    let e = Env::new();
    let own = |p: &str| p.starts_with(&*e.p("data").to_string_lossy());
    assert!(!e.engine.backup_folder().custom);
    let old = e.engine.backup_now("manual").unwrap();
    for bad in ["data", "logs", "home/Library"] {
        assert!(e.engine.set_backup_folder(Some(&e.p(bad))).unwrap_err().is("path_forbidden"), "{bad}");
    }
    let f = e.engine.set_backup_folder(Some(&e.p("out"))).unwrap();
    assert!(f.custom && f.available && f.path.ends_with("out/FlowDesk Backups"));
    // O que o utilizador lá tiver não é nosso: não aparece nem pode ser eliminado.
    std::fs::copy(&old.path, e.p("out/FlowDesk Backups/meu.db")).unwrap();
    let new = e.engine.backup_now("manual").unwrap();
    assert!(new.path.starts_with(&f.path));
    assert_eq!(e.engine.backups().unwrap().len(), 2, "os anteriores continuam disponíveis");
    assert!(e.engine.delete_backup("meu").unwrap_err().is("not_found"));
    // Restaurar mantém a pasta escolhida, e a cópia de emergência fica na pasta interna.
    e.engine.restore_backup(&old.id).unwrap();
    assert_eq!(e.engine.backup_folder().path, f.path);
    assert!(e.engine.backups().unwrap().iter().any(|b| b.id.ends_with("-prerestore") && own(&b.path)));
    // Uma importação não muda a pasta.
    let cfg = e.engine.export_config().unwrap();
    assert!(!String::from_utf8(cfg).unwrap().contains("FlowDesk Backups"));
    // Disco desligado.
    std::fs::rename(e.p("out/FlowDesk Backups"), e.p("out/longe")).unwrap();
    assert!(!e.engine.backup_folder().available);
    assert!(e.engine.backup_now("manual").unwrap_err().is("backup_folder_missing"));
    assert!(own(&e.engine.backup_now("auto").unwrap().path));
    std::os::unix::fs::symlink(e.p("home"), e.p("out/FlowDesk Backups")).unwrap();
    assert!(!e.engine.backup_folder().available, "um symlink não serve de pasta de backups");
    assert!(!e.engine.set_backup_folder(None).unwrap().custom);
    assert!(e.p("out/longe/meu.db").exists());
}

#[cfg(unix)]
fn scan(e: &Env, root: &Path) -> SpaceOverview {
    let t = e.wait(&e.engine.scan_space_at(root).unwrap());
    assert_eq!(t.state, "completed", "{t:?}");
    e.engine.space_overview().unwrap().unwrap()
}
#[cfg(unix)]
fn level(e: &Env, o: &SpaceOverview, path: &str) -> Vec<SpaceItem> {
    let mut id = 0;
    for part in path.split('/').filter(|p| !p.is_empty()) {
        id = e.engine.space_level(&o.scan_id, id).unwrap().items.into_iter().find(|i| i.name == part).unwrap_or_else(|| panic!("{part}")).id;
    }
    e.engine.space_level(&o.scan_id, id).unwrap().items
}
#[cfg(unix)]
fn named<'a>(v: &'a [SpaceItem], n: &str) -> &'a SpaceItem {
    v.iter().find(|i| i.name == n).unwrap_or_else(|| panic!("{n}: {v:#?}"))
}

#[test]
#[cfg(unix)]
fn space_map_measures_without_following_links_or_counting_twice() {
    let e = Env::new();
    e.file("home/Movies/grande.mov", vec![1u8; 12 * MB]);
    e.file("home/Movies/pequeno.txt", vec![1u8; 9000]);
    e.file("home/Documents/tese.pdf", vec![1u8; 3 * MB]);
    std::fs::hard_link(e.p("home/Movies/grande.mov"), e.p("home/Documents/ligado.mov")).unwrap();
    e.file("out/fora.bin", vec![1u8; 40 * MB]);
    std::os::unix::fs::symlink(e.p("out"), e.p("home/Documents/atalho")).unwrap();
    let before = e.tree();
    let o = scan(&e, &e.p("home"));
    assert_eq!(o.files, 3);
    assert!(o.size >= 15 * MB as u64 && o.size < 17 * MB as u64, "{}", o.size);
    let top = level(&e, &o, "");
    assert_eq!(top.iter().map(|i| i.size).sum::<u64>(), o.size);
    let movies = e.engine.space_level(&o.scan_id, named(&top, "Movies").id).unwrap();
    assert_eq!(movies.crumbs.iter().map(|c| c.name.as_str()).collect::<Vec<_>>(), ["home", "Movies"]);
    assert_eq!(e.tree(), before);
    assert!(e.engine.space_level("outra", 0).unwrap_err().is("scan_expired"));
    assert!(e.engine.scan_space("/etc").is_err());
}

#[test]
#[cfg(unix)]
fn space_suggests_what_can_be_cleaned_and_only_trashes_what_is_safe() {
    let e = Env::new();
    let old = |p: &str, mb: usize, days: u64| age(&e.file(p, vec![1u8; mb * MB]), days * 86_400);
    old("home/Library/Caches/com.app/dados.bin", 12, 1);
    old("home/Library/Application Support/App/base.bin", 12, 1);
    old("home/loja/node_modules/x/lib.bin", 12, 1);
    e.file("home/loja/package.json", "{}");
    old("home/solto/node_modules/lib.bin", 12, 1);
    old("home/Downloads/antigo.dmg", 12, 60);
    old("home/Downloads/recente.dmg", 12, 1);
    old("home/Movies/velho.mov", 210, 400);
    old("home/.ssh/chave.bin", 12, 1);
    old("home/Pictures/Fotos.photoslibrary/original.bin", 12, 400);
    old("in/a.bin", 12, 1);
    let l = e.engine.add_location(&e.p("home/Downloads"), "custom").unwrap();
    let o = scan(&e, &e.p("home"));
    let kinds: Vec<_> = o.suggestions.iter().map(|s| (s.kind.as_str(), s.level.as_str(), s.items.iter().map(|i| i.name.as_str()).collect::<Vec<_>>())).collect();
    assert_eq!(
        kinds,
        [
            ("caches", "safe", vec!["com.app"]),
            ("dependencies", "rebuild", vec!["node_modules"]),
            ("installers", "review", vec!["antigo.dmg"]),
            ("oldLarge", "review", vec!["velho.mov"])
        ]
    );
    let top = level(&e, &o, "");
    let why = |i: &SpaceItem| i.blocked.clone();
    for (n, b) in [("Library", "system"), ("Movies", "system"), ("Downloads", "flowdesk"), (".ssh", "hidden")] {
        assert_eq!(why(named(&top, n)).as_deref(), Some(b), "{n}");
    }
    assert_eq!(why(named(&level(&e, &o, "Pictures"), "Fotos.photoslibrary")).as_deref(), Some("package"));
    assert_eq!(why(named(&level(&e, &o, "Library/Application Support"), "App")).as_deref(), Some("system"));
    assert_eq!(why(named(&top, "loja")), None);

    // O que está bloqueado é recusado também no motor, mesmo que a interface o peça.
    for id in [0, named(&top, "Library").id, named(&top, ".ssh").id, named(&top, "Downloads").id, 999_999] {
        assert!(e.engine.space_trash(&o.scan_id, &[id]).is_err(), "{id}");
    }
    assert!(e.engine.space_trash("outra", &[1]).unwrap_err().is("scan_expired"));

    // Um ficheiro alterado depois da análise fica onde está; os outros vão para o Lixo, sem serem eliminados.
    let dl = level(&e, &o, "Downloads");
    std::fs::write(e.p("home/Downloads/recente.dmg"), "novo conteudo").unwrap();
    let ids = [named(&dl, "antigo.dmg").id, named(&dl, "recente.dmg").id];
    let r = e.engine.space_trash(&o.scan_id, &ids).unwrap();
    assert_eq!((r.moved, r.failed.len(), r.failed[0].error.code.as_str()), (1, 1, "file_changed"));
    assert!(!e.has("home/Downloads/antigo.dmg") && e.has("home/.Trash/antigo.dmg"));
    assert_eq!(e.read("home/Downloads/recente.dmg"), "novo conteudo");
    let after = e.engine.space_overview().unwrap().unwrap();
    assert_eq!(after.size, o.size - r.size);
    assert!(!after.suggestions.iter().any(|s| s.kind == "installers"));
    // Repetir o pedido não faz nada.
    assert_eq!(e.engine.space_trash(&o.scan_id, &ids[..1]).unwrap().moved, 0);

    // Uma pasta trocada por um symlink depois da análise não leva a outro sítio.
    let loja = level(&e, &o, "loja/node_modules/x");
    std::fs::rename(e.p("home/loja/node_modules"), e.p("home/loja/guardado")).unwrap();
    std::os::unix::fs::symlink(e.p("home/loja/guardado"), e.p("home/loja/node_modules")).unwrap();
    let r = e.engine.space_trash(&o.scan_id, &[named(&loja, "lib.bin").id]).unwrap();
    assert_eq!((r.moved, r.failed[0].error.code.as_str()), (0, "symlink"));
    assert!(e.has("home/loja/guardado/x/lib.bin"));
    assert!(Path::new(&l.path).is_dir());
}
