//! Índice, duplicados, pesquisa, arquivos, relatórios, backups e monitorização.
mod common;
use common::*;
use flowdesk_core::domain::*;
use std::io::Write;
use std::time::{Duration, Instant};

fn index(e: &Env) {
    let t = e.wait(&e.engine.index_locations().unwrap());
    assert_eq!(t.state, "completed", "{t:?}");
}

#[test]
fn index_storage_search_and_dashboard() {
    let e = Env::new();
    e.file("in/Relatório anual.pdf", vec![1u8; 5000]);
    e.file("in/sub/férias.jpg", vec![1u8; 2000]);
    e.file("in/proj/package.json", "{}");
    e.file("in/proj/node_modules/x.js", vec![0u8; 700]);
    e.location();
    index(&e);
    let f = e.engine.files(&FileFilter { limit: 50, ..Default::default() }).unwrap();
    assert_eq!(f.total, 3, "{:#?}", f.items);
    let proj = f.items.iter().find(|x| x.name == "proj").unwrap();
    assert_eq!((proj.kind.as_str(), proj.size, proj.protected), ("project", 702, true));
    let d = e.engine.dashboard().unwrap();
    assert!(d.has_data && d.analyzed_files == 3 && d.indexed_size == 7702);
    let top = e.engine.storage_children(None).unwrap();
    assert_eq!((top[0].size, top[0].file_count), (7702, 3));
    let lvl = e.engine.storage_children(Some(&top[0].path)).unwrap();
    assert_eq!(lvl.len(), 3);
    assert!(lvl.iter().find(|n| n.name == "sub").unwrap().is_dir);
    assert!(e.engine.storage_children(Some("/etc")).is_err());
    let hit = |q: &str| e.engine.search(q, 20).unwrap().iter().any(|h| h["file"]["name"] == "Relatório anual.pdf");
    for q in ["Relatório", "anual", "relatorio anual", "rlatorio", "atóri"] {
        assert!(hit(q), "{q}");
    }
    assert!(!hit("inexistente") && !hit("\"; DROP TABLE file_index"));
    assert!(e.engine.search_history().unwrap().is_empty(), "histórico desligado por omissão");
    // Ficheiros removidos saem do índice.
    std::fs::remove_file(e.p("in/sub/férias.jpg")).unwrap();
    index(&e);
    assert_eq!(e.engine.files(&FileFilter { limit: 50, ..Default::default() }).unwrap().total, 2);
}

#[test]
fn duplicates_are_exact_and_hard_links_do_not_count_as_space() {
    let e = Env::new();
    let big = vec![9u8; 300_000];
    let mut almost = big.clone();
    almost[150_000] = 8;
    e.file("in/a.bin", &big);
    e.file("in/b.bin", &big);
    e.file("in/quase.bin", almost);
    e.file("in/vazio1", "");
    e.file("in/vazio2", "");
    std::fs::hard_link(e.p("in/a.bin"), e.p("in/ligado.bin")).unwrap();
    e.location();
    let before = e.tree();
    let t = e.wait(&e.engine.find_duplicates().unwrap());
    assert_eq!(t.state, "completed", "{t:?}");
    let s = e.engine.duplicate_summary().unwrap();
    assert_eq!((s.groups, s.files, s.reclaimable), (1, 3, 300_000));
    let g = e.engine.duplicate_groups(0, 10).unwrap().items.remove(0);
    assert_eq!(g.entries.iter().filter(|x| x.hard_link).count(), 2);
    assert_eq!(e.tree(), before);
}

fn zip_with(e: &Env, rel: &str, entries: &[(&str, &[u8])]) {
    let f = std::fs::File::create(e.p(rel)).unwrap();
    let mut z = zip::ZipWriter::new(f);
    for (n, d) in entries {
        z.start_file(*n, zip::write::SimpleFileOptions::default()).unwrap();
        z.write_all(d).unwrap();
    }
    z.finish().unwrap();
}
#[test]
fn archive_listing_and_safe_extraction() {
    let e = Env::new();
    zip_with(&e, "in/bom.zip", &[("pasta/a.txt", b"ola"), ("b.txt", b"mundo")]);
    e.location();
    let p = |s: &str| e.p(s).to_string_lossy().to_string();
    let i = e.engine.archive_info(&p("in/bom.zip")).unwrap();
    assert!(i.supported && !i.encrypted && i.entry_count == 2 && i.uncompressed_size == 8);
    let d = e.engine.extract_archive(&p("in/bom.zip")).unwrap();
    assert_eq!(e.read("in/bom/pasta/a.txt"), "ola");
    let d2 = e.engine.extract_archive(&p("in/bom.zip")).unwrap();
    assert_ne!(d, d2, "nunca extrai por cima");
    assert!(e.has("in/bom.zip"));
    for (n, bad) in ["../fora.txt", "/tmp/fora.txt", "a/../../fora.txt", "..\\fora.txt"].iter().enumerate() {
        let z = format!("in/mau{n}.zip");
        zip_with(&e, &z, &[("ok.txt", b"1"), (bad, b"mal")]);
        assert!(e.engine.extract_archive(&p(&z)).unwrap_err().is("archive_unsafe"), "{bad}");
        assert!(!e.has(&format!("in/mau{n}")) && !e.has("fora.txt") && !e.has("in/fora.txt"));
    }
    zip_with(&e, "in/bomba.zip", &[("zeros", &vec![0u8; 90 << 20])]);
    assert!(e.engine.extract_archive(&p("in/bomba.zip")).unwrap_err().is("archive_too_large"));
    std::fs::write(e.p("in/partido.zip"), b"PK\x03\x04lixo").unwrap();
    assert!(e.engine.extract_archive(&p("in/partido.zip")).is_err());
    std::fs::write(e.p("in/x.rar"), b"Rar!").unwrap();
    assert!(!e.engine.archive_info(&p("in/x.rar")).unwrap().supported);
    assert!(e.engine.archive_info("/etc/hosts").is_err(), "fora das localizações");
}
#[test]
fn tar_links_are_refused_and_seven_zip_works() {
    let e = Env::new();
    e.location();
    let gz = flate2::write::GzEncoder::new(std::fs::File::create(e.p("in/mau.tar.gz")).unwrap(), Default::default());
    let mut t = tar::Builder::new(gz);
    let mut h = tar::Header::new_gnu();
    h.set_entry_type(tar::EntryType::Symlink);
    h.set_size(0);
    t.append_link(&mut h, "atalho", "/etc").unwrap();
    t.into_inner().unwrap().finish().unwrap();
    assert!(e.engine.extract_archive(e.p("in/mau.tar.gz").to_str().unwrap()).unwrap_err().is("archive_unsafe"));
    assert!(!e.has("in/mau"));
    e.file("out/fonte/a.txt", "sete");
    sevenz_rust2::compress_to_path(e.p("out/fonte"), e.p("in/s.7z")).unwrap();
    e.engine.extract_archive(e.p("in/s.7z").to_str().unwrap()).unwrap();
    assert!(e.tree().iter().any(|(k, v)| k.starts_with("in/s/") && v == "sete"), "{:#?}", e.tree());
}

#[test]
#[cfg(unix)]
fn preview_is_limited_to_authorized_files() {
    use std::os::unix::fs::symlink;
    let e = Env::new();
    e.file("in/nota.txt", "<script>alert(1)</script>");
    e.file("out/segredo.txt", "s");
    symlink(e.p("out/segredo.txt"), e.p("in/atalho.txt")).unwrap();
    e.location();
    let s = |r: &str| e.p(r).to_string_lossy().to_string();
    assert_eq!(e.engine.preview(&s("in/nota.txt")).unwrap().text.unwrap(), "<script>alert(1)</script>");
    for bad in ["out/segredo.txt", "in/atalho.txt", "in/../out/segredo.txt", "data/flowdesk-dev.db"] {
        assert!(e.engine.preview(&s(bad)).is_err(), "{bad}");
        assert!(e.engine.open_file(&s(bad)).is_err(), "{bad}");
    }
}

#[test]
fn reports_in_all_formats() {
    let e = Env::new();
    e.file("in/=fatura.pdf", "x");
    let l = e.location();
    e.organize(&l.id);
    let r = e.engine.create_report("2000-01-01T00:00:00Z", "2100-01-01T00:00:00Z").unwrap();
    assert_eq!((r.moved, r.session_ids.len(), r.categories.len()), (1, 1, 1));
    let csv = String::from_utf8(e.engine.render_report(&r.id, "csv", false).unwrap()).unwrap();
    assert!(csv.contains("'=fatura.pdf") && !csv.contains(e.root.to_str().unwrap()));
    let js = String::from_utf8(e.engine.render_report(&r.id, "json", false).unwrap()).unwrap();
    assert!(!js.contains(e.root.to_str().unwrap()));
    assert!(String::from_utf8(e.engine.render_report(&r.id, "csv", true).unwrap()).unwrap().contains(e.root.to_str().unwrap()));
    let pdf = e.engine.render_report(&r.id, "pdf", false).unwrap();
    let doc = lopdf::Document::load_mem(&pdf).unwrap();
    assert!(doc.extract_text(&[1]).unwrap().contains("FlowDesk"));
    assert!(e.engine.render_report(&r.id, "exe", false).is_err());
}

#[test]
fn backup_restore_and_config_round_trip() {
    let e = Env::new();
    let l = e.location();
    e.rule("minha", serde_json::json!([{ "type": "condition", "field": "name", "op": "contains", "value": "z" }]), serde_json::json!([{ "type": "ignore" }]));
    e.configure(&l.id, |s| s.watch.mode = "instant".into());
    let b = e.engine.backup_now("manual").unwrap();
    assert!(b.valid && !b.automatic);
    let cfg = e.engine.export_config().unwrap();
    e.engine.clear_data("factory").unwrap();
    assert!(e.engine.rules().unwrap().is_empty() && e.engine.locations().unwrap().is_empty());
    assert!(e.p("in").is_dir());
    e.engine.restore_backup(&b.id).unwrap();
    assert_eq!((e.engine.rules().unwrap().len(), e.engine.locations().unwrap().len()), (1, 1));
    assert!(e.engine.monitoring_paused(), "repor um backup não reativa a monitorização");
    e.engine.clear_data("factory").unwrap();
    let p = e.engine.preview_import(&cfg).unwrap();
    assert_eq!((p.rules, p.locations), (1, 1));
    e.engine.apply_import(&p.token).unwrap();
    assert!(e.engine.apply_import(&p.token).is_err());
    assert_eq!(e.engine.rules().unwrap()[0].name, "minha");
    assert_eq!(e.engine.locations().unwrap()[0].settings.watch.mode, "off", "a importação não liga a monitorização");
    assert!(e.engine.preview_import(b"{}").is_err());
    let newer = String::from_utf8(cfg).unwrap().replace("\"formatVersion\": 1", "\"formatVersion\": 99");
    assert!(e.engine.preview_import(newer.as_bytes()).unwrap_err().is("import_version"));
    assert!(e.engine.delete_backup("../flowdesk-dev").is_err());
    std::fs::write(e.p("data/backups/mau.db"), "lixo").unwrap();
    assert!(e.engine.restore_backup("mau").unwrap_err().is("backup_invalid"));
}

fn until(max: u64, f: impl Fn() -> bool) -> bool {
    let s = Instant::now();
    while s.elapsed() < Duration::from_secs(max) {
        if f() {
            return true;
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    false
}
#[test]
fn instant_monitoring_organizes_once_and_never_loops() {
    let e = Env::new();
    let l = e.location();
    e.file("in/antiga-fatura.pdf", "ja existia");
    e.configure(&l.id, |s| {
        s.watch.mode = "instant".into();
        s.watch.stability_secs = 2;
    });
    e.engine.start_watcher();
    assert!(until(5, || e.engine.dashboard().unwrap().monitored_locations == 1));
    std::thread::sleep(Duration::from_millis(1500));
    std::fs::write(e.p("in/fatura-nova.pdf"), "nova").unwrap();
    assert!(until(20, || e.has("in/Documentos/Finanças/Faturas/fatura-nova.pdf")), "{:#?}", e.tree());
    assert!(e.has("in/antiga-fatura.pdf"), "ativar a monitorização não organiza o que já lá estava");
    // O undo devolve o ficheiro e a monitorização não o volta a mover.
    assert!(until(5, || e.engine.tasks.active() == 0));
    assert_eq!(e.engine.undo_last().unwrap().reverted, 1);
    std::thread::sleep(Duration::from_secs(5));
    assert!(e.has("in/fatura-nova.pdf"));
    let auto = e.engine.sessions(0, 50).unwrap().items.iter().filter(|s| s.kind == "automatic").count();
    assert_eq!(auto, 1);
    // Suspender para tudo.
    e.engine.set_monitoring_paused(true).unwrap();
    std::fs::write(e.p("in/fatura-pausa.pdf"), "x").unwrap();
    std::thread::sleep(Duration::from_secs(5));
    assert!(e.has("in/fatura-pausa.pdf"));
    e.engine.stop_watcher();
}
/// Força a verificação periódica e dá-lhe tempo para organizar o que encontrar.
#[cfg(unix)]
fn rescan(e: &Env) {
    e.engine.rescan_now();
    std::thread::sleep(Duration::from_secs(5));
    assert!(until(5, || e.engine.tasks.active() == 0));
}
#[test]
#[cfg(unix)]
fn periodic_rescan_leaves_existing_files_alone_but_finds_missed_ones() {
    let e = Env::new();
    let l = e.location();
    e.file("in/antiga-fatura.pdf", "ja existia");
    e.configure(&l.id, |s| {
        s.watch.mode = "instant".into();
        s.watch.stability_secs = 2;
    });
    e.engine.start_watcher();
    assert!(until(5, || e.engine.dashboard().unwrap().monitored_locations == 1));
    std::thread::sleep(Duration::from_millis(1500));
    rescan(&e);
    assert!(e.has("in/antiga-fatura.pdf"), "a verificação periódica não organiza o que já lá estava");

    // Os eventos continuam a encontrar os novos, mas um só de metadados não mexe num antigo.
    let new = e.file("in/fatura-nova.pdf", "x");
    assert!(until(20, || !new.exists()), "{:#?}", e.tree());
    let old = e.p("in/antiga-fatura.pdf");
    let mut perm = old.metadata().unwrap().permissions();
    std::os::unix::fs::PermissionsExt::set_mode(&mut perm, 0o600);
    std::fs::set_permissions(&old, perm).unwrap();
    std::thread::sleep(Duration::from_secs(5));
    assert!(old.exists(), "um evento sem alteração do conteúdo não organiza um ficheiro antigo");

    // Um ficheiro que chega com a aplicação fechada não gera eventos: só a verificação o encontra.
    e.engine.stop_watcher();
    std::thread::sleep(Duration::from_millis(1500));
    e.file("in/fatura-perdida.pdf", "sem evento");
    std::thread::sleep(Duration::from_millis(1500));
    let e = e.restart();
    e.engine.start_watcher();
    std::thread::sleep(Duration::from_secs(5));
    assert!(e.has("in/fatura-perdida.pdf"), "sem evento, só a verificação periódica a pode encontrar");
    rescan(&e);
    assert!(e.has("in/Documentos/Finanças/Faturas/fatura-perdida.pdf"), "{:#?}", e.tree());
    assert!(e.has("in/antiga-fatura.pdf"), "reiniciar não transforma ficheiros antigos em novos");

    // O que o utilizador repõe com o undo também não volta a sair.
    assert_eq!(e.engine.undo_last().unwrap().reverted, 1);
    rescan(&e);
    assert!(e.has("in/fatura-perdida.pdf"), "{:#?}", e.tree());

    // Retomar depois de suspender é voltar a começar: o que chegou entretanto fica onde está.
    e.engine.set_monitoring_paused(true).unwrap();
    std::thread::sleep(Duration::from_millis(1500));
    e.file("in/fatura-pausa.pdf", "x");
    std::thread::sleep(Duration::from_millis(1500));
    e.engine.set_monitoring_paused(false).unwrap();
    assert!(until(5, || e.engine.diagnostics("9.9").unwrap().watched_locations == 1));
    rescan(&e);
    assert!(e.has("in/fatura-pausa.pdf"), "{:#?}", e.tree());

    // Alterar o conteúdo de um ficheiro antigo volta a contar como atividade.
    std::fs::write(e.p("in/antiga-fatura.pdf"), "alterada").unwrap();
    assert!(until(20, || !e.has("in/antiga-fatura.pdf")), "{:#?}", e.tree());
    e.engine.stop_watcher();
}
#[test]
#[cfg(unix)]
fn monitoring_leaves_existing_subfolder_files_alone() {
    let e = Env::new();
    let l = e.location();
    e.file("in/topo-fatura.pdf", "topo");
    e.file("in/sub/antiga-fatura.pdf", "ja existia");
    e.file("in/sub/funda/antiga-fatura.pdf", "ja existia");
    let depth = |n: usize| {
        e.configure(&l.id, |s| {
            s.watch.mode = "instant".into();
            s.watch.stability_secs = 2;
            s.scan_depth = n;
        });
    };
    // Um evento só de metadados e a verificação periódica: nada do que já lá estava pode sair.
    let poke = || {
        for f in ["in/topo-fatura.pdf", "in/sub/antiga-fatura.pdf", "in/sub/funda/antiga-fatura.pdf"] {
            std::fs::set_permissions(e.p(f), std::os::unix::fs::PermissionsExt::from_mode(0o600)).unwrap();
        }
        rescan(&e);
        for f in ["in/topo-fatura.pdf", "in/sub/antiga-fatura.pdf", "in/sub/funda/antiga-fatura.pdf"] {
            assert!(e.has(f), "{f}: {:#?}", e.tree());
        }
    };
    // Ponto de partida de uma versão anterior: só os nomes do primeiro nível, apesar de a análise ir mais fundo.
    depth(2);
    let m = e.p("in/topo-fatura.pdf").metadata().unwrap().modified().unwrap().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as i64;
    e.engine.db.set_setting(&format!("watch_baseline:{}", l.id), &serde_json::json!({ "topo-fatura.pdf": m })).unwrap();
    e.engine.start_watcher();
    assert!(until(5, || e.engine.diagnostics("9.9").unwrap().watched_locations == 1));
    std::thread::sleep(Duration::from_millis(1500));
    poke();
    // Passar a ir mais fundo também não torna novo o que já lá estava.
    depth(3);
    std::thread::sleep(Duration::from_millis(2500));
    poke();
    // Um ficheiro que chega depois a uma subpasta continua a ser organizado; o undo devolve-o e fica lá.
    let new = e.file("in/sub/funda/fatura-nova.pdf", "nova");
    assert!(until(20, || !new.exists()), "{:#?}", e.tree());
    assert!(until(5, || e.engine.tasks.active() == 0));
    assert_eq!(e.engine.undo_last().unwrap().reverted, 1);
    poke();
    assert!(new.exists(), "{:#?}", e.tree());
    e.engine.stop_watcher();
}
#[test]
fn schedules_only_look_forward() {
    let e = Env::new();
    let l = e.location();
    assert!(l.next_run_at.is_none());
    let l = e.configure(&l.id, |s| (s.watch.mode, s.watch.interval_minutes) = ("interval".into(), 30));
    let n = chrono::DateTime::parse_from_rfc3339(l.next_run_at.as_ref().unwrap()).unwrap().to_utc() - chrono::Utc::now();
    assert!((28..=30).contains(&n.num_minutes()), "{n}");
    let l = e.configure(&l.id, |s| (s.watch.mode, s.watch.times, s.watch.weekdays) = ("custom".into(), vec!["00:00".into(), "12:00".into()], vec![3]));
    let t = chrono::DateTime::parse_from_rfc3339(l.next_run_at.as_ref().unwrap()).unwrap().with_timezone(&chrono::Local);
    assert_eq!(chrono::Datelike::weekday(&t), chrono::Weekday::Wed);
    e.engine.set_monitoring_paused(true).unwrap();
    assert!(e.engine.location(&l.id).unwrap().next_run_at.is_none());
}

#[test]
fn quiet_hours_grouping_and_rate_limit() {
    let e = Env::new();
    e.settings(|s| s.notifications.max_native_per_hour = 2);
    for _ in 0..5 {
        e.engine.notify("organize_done", "success", &[("moved", "2".into()), ("location", "x".into())], None, None);
    }
    let v = e.engine.list_notifications(0, 10).unwrap();
    assert_eq!((v["total"].as_i64(), v["items"][0]["count"].as_i64(), v["items"][0]["params"]["moved"].as_str()), (Some(1), Some(5), Some("10")));
    assert_eq!(e.sink.0.lock().iter().filter(|x| x.0 == "native").count(), 2);
    e.settings(|s| s.notifications.disabled_kinds = vec!["organize_done".into()]);
    e.engine.mark_read(None).unwrap();
    e.engine.notify("organize_done", "success", &[], None, None);
    assert_eq!(e.engine.list_notifications(0, 10).unwrap()["unread"], 0);
}

#[test]
fn sandbox_is_isolated_and_organizable() {
    let e = Env::new();
    let l = e.engine.dev_sandbox().unwrap();
    let s = e.organize(&l.id);
    assert!(s.moved >= 9 && s.errors == 0, "{s:?}");
    assert!(e.p("data/sandbox/Demo 1/projeto-demo/package.json").exists());
    assert!(e.p("data/sandbox/Demo 1/transferencia.pdf.crdownload").exists());
}

#[test]
fn diagnostics_export_hides_paths_and_names() {
    let e = Env::new();
    e.location();
    let d = e.engine.diagnostics("9.9").unwrap();
    assert!(d.db_ok && d.schema_version == 3 && d.journal_mode == "wal");
    let x = String::from_utf8(e.engine.diagnostics_export("9.9").unwrap()).unwrap();
    assert!(!x.contains(e.p("home").to_str().unwrap()));
}
