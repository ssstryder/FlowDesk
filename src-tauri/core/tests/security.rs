//! Regressões da revisão de segurança: cada teste reproduz um ataque ou descuido concreto.
mod common;
use common::*;
use flowdesk_core::domain::*;
use flowdesk_core::engine::Engine;
use serde_json::json;
use std::io::Write;
use std::sync::{Arc, OnceLock};

fn exclude(kind: &str, value: &str) -> Exclusion {
    Exclusion { kind: kind.into(), value: value.into() }
}
fn mapping(ext: &str, protected: bool, ai_allowed: bool) -> ExtensionInput {
    ExtensionInput { extension: ext.into(), category_id: "documents".into(), ignored: false, protected, local_content: true, ai_allowed }
}

#[test]
fn a_plan_expires_when_protections_change() {
    let e = Env::new();
    e.file("in/Clientes/fatura.pdf", "x");
    e.file("in/recibo.pdf", "y");
    let l = e.location();
    e.configure(&l.id, |s| s.scan_depth = 3);
    let before = e.tree();
    let changes: [&dyn Fn(); 3] =
        [&|| drop(e.configure(&l.id, |s| s.exclusions.push(exclude("folder", "Clientes")))), &|| e.engine.save_extension(mapping("pdf", true, true)).unwrap(), &|| {
            drop(e.rule("protege", json!([{ "type": "condition", "field": "name", "op": "contains", "value": "recibo" }]), json!([{ "type": "protect" }])))
        }];
    for change in changes {
        let p = e.simulate(&l.id);
        change();
        assert!(e.engine.execute_plan(&p.id).unwrap_err().is("plan_expired"));
    }
    assert_eq!(e.tree(), before);
}

#[test]
fn a_folder_that_becomes_a_project_is_left_alone() {
    let e = Env::new();
    e.file("in/pasta/fatura.pdf", "x");
    let l = e.location();
    e.configure(&l.id, |s| s.scan_depth = 3);
    let p = e.simulate(&l.id);
    e.file("in/pasta/.git/HEAD", "ref");
    e.wait(&e.engine.execute_plan(&p.id).unwrap());
    assert!(e.has("in/pasta/fatura.pdf"));
}

#[test]
fn nothing_is_filed_into_projects_or_excluded_folders() {
    let e = Env::new();
    e.file("in/Projetos/.git/HEAD", "ref");
    e.file("in/Documentos/x.txt", "fica");
    e.file("in/desenho.psd", "x");
    e.file("in/fatura.pdf", "x");
    e.file("in/musica.mp3", "x");
    let l = e.location();
    e.configure(&l.id, |s| s.exclusions.push(exclude("folder", "Documentos")));
    let p = e.simulate(&l.id);
    assert_eq!(item(&p, "desenho.psd").reason.code, "destination_protected");
    e.organize(&l.id);
    assert!(e.has("in/desenho.psd") && e.has("in/fatura.pdf") && !e.has("in/musica.mp3"));
}

#[test]
fn importing_never_weakens_protection_or_grants_access() {
    let e = Env::new();
    let l = e.location();
    e.configure(&l.id, |s| {
        s.exclusions.push(exclude("folder", "Privado"));
        s.ai_allowed = false;
        s.profile_id = "professional".into();
    });
    e.engine.save_extension(mapping("md", true, false)).unwrap();
    let before = e.engine.location(&l.id).unwrap().settings;
    let mut s = serde_json::to_value(e.engine.settings()).unwrap();
    s["ai"]["enabled"] = json!(true);
    s["ai"]["privacyLevel"] = json!(3);
    s["ai"]["fullContentAcknowledged"] = json!(true);
    let mut ls = serde_json::to_value(LocationSettings::default()).unwrap();
    ls["destinationMode"] = json!("central");
    ls["centralDestinationId"] = json!("d1");
    std::fs::create_dir_all(e.p("nova")).unwrap();
    std::fs::create_dir_all(e.p("out")).unwrap();
    let loc = |id: &str, p: &str| json!({ "id": id, "name": p, "path": e.p(p), "icon": "folder", "settings": ls });
    let rule = json!({ "id": null, "name": "tudo", "description": "", "enabled": true, "locationIds": [], "match": "all", "conditions": [{ "type": "condition", "field": "name", "op": "contains", "value": "a" }], "actions": [{ "type": "moveToCategory", "categoryId": "audio" }] });
    let j = json!({ "app": "FlowDesk", "formatVersion": 1, "exportedAt": "", "settings": s, "locations": [loc("x", "in"), loc("y", "nova")], "rules": [rule],
        "extensions": [{ "extension": "md", "categoryId": "documents", "ignored": false, "protected": false, "localContent": true, "aiAllowed": true }],
        "destinations": [{ "id": "d1", "path": e.p("out"), "label": "out", "kind": "custom", "exists": true }], "dashboard": null });
    let p = e.engine.preview_import(j.to_string().as_bytes()).unwrap();
    assert_eq!((p.kept_locations.len(), p.new_locations.len(), p.new_destinations.len()), (1, 1, 1));
    e.engine.apply_import(&p.token).unwrap();
    let ai = e.engine.settings().ai;
    assert!(!ai.enabled && !ai.full_content_acknowledged && ai.privacy_level < 3);
    assert_eq!(e.engine.location(&l.id).unwrap().settings, before);
    assert!(e.engine.destinations().unwrap().is_empty(), "um destino só se autoriza no seletor nativo");
    let new = e.engine.locations().unwrap().into_iter().find(|x| x.id != l.id).unwrap();
    assert!(!new.enabled && !new.settings.ai_allowed && new.settings.destination_mode == "internal");
    assert!(e.engine.rules().unwrap().iter().all(|r| !r.enabled));
    let md = e.engine.extensions().unwrap().into_iter().find(|x| x.extension == "md").unwrap();
    assert!(md.protected && !md.ai_allowed);
}

#[test]
fn a_late_exclusion_stops_the_next_gemini_request() {
    let slot: Arc<OnceLock<Arc<Engine>>> = Arc::default();
    let s2 = slot.clone();
    // O primeiro pedido falha; antes da repetição, o utilizador proíbe a extensão.
    let e = Env::with(Mock::new(move |_| {
        s2.get().unwrap().save_extension(mapping("md", false, false)).unwrap();
        Ok((500, "{}".into()))
    }));
    slot.set(e.engine.clone()).ok().unwrap();
    e.engine.ai.set_key(&e.engine, "chave-de-teste-0000000000000000").unwrap();
    e.settings(|s| {
        s.ai.enabled = true;
        s.ai.privacy_level = 2;
    });
    let l = e.location();
    e.file("in/b.md", "abracadabra");
    e.simulate(&l.id);
    assert_eq!(e.mock.sent.lock().len(), 1);
}

#[test]
fn history_cannot_be_replaced_while_files_are_moving() {
    let e = Env::new();
    e.file("in/a.mp3", "x");
    let l = e.location();
    let s = e.organize(&l.id);
    let b = e.engine.backup_now("manual").unwrap();
    let lock = e.engine.tasks.lock_trees(vec![e.p("in")], None).unwrap();
    for t in ["index", "history", "factory"] {
        assert!(e.engine.clear_data(t).unwrap_err().is("task_busy"));
    }
    assert!(e.engine.restore_backup(&b.id).unwrap_err().is("task_busy") && e.engine.tasks.busy());
    drop(lock);
    assert_eq!(e.engine.undo_session(&s.id).unwrap().reverted, 1);
    e.engine.clear_data("history").unwrap();
}

#[test]
fn oversized_tar_headers_do_not_fill_memory() {
    let e = Env::new();
    let p = e.file("in/b.tar.gz", "");
    let mut g = flate2::write::GzEncoder::new(std::fs::File::create(&p).unwrap(), flate2::Compression::fast());
    let mut h = tar::Header::new_gnu();
    h.set_path("././@LongLink").unwrap();
    h.set_size(64 << 20);
    h.set_entry_type(tar::EntryType::GNULongName);
    h.set_cksum();
    g.write_all(h.as_bytes()).unwrap();
    let block = vec![b'a'; 1 << 20];
    for _ in 0..64 {
        g.write_all(&block).unwrap();
    }
    g.finish().unwrap();
    assert!(flowdesk_core::archives::info(&p).unwrap_err().is("archive_unsafe"));
}

#[test]
fn long_tar_names_still_work() {
    let e = Env::new();
    let p = e.file("in/n.tar", "");
    let long = format!("{}/ficheiro.txt", "pasta-comprida".repeat(12));
    let mut t = tar::Builder::new(std::fs::File::create(&p).unwrap());
    let mut h = tar::Header::new_gnu();
    h.set_size(3);
    h.set_mode(0o644);
    t.append_data(&mut h, &long, &b"ola"[..]).unwrap();
    t.finish().unwrap();
    assert_eq!(flowdesk_core::archives::info(&p).unwrap().entries[0].name, long);
    e.location();
    let d = e.engine.extract_archive(p.to_str().unwrap()).unwrap();
    assert_eq!(std::fs::read_to_string(std::path::Path::new(&d).join(long)).unwrap(), "ola");
}

#[test]
#[cfg(target_os = "macos")]
fn extracted_files_keep_the_download_warning() {
    let e = Env::new();
    let p = e.file("in/a.zip", "");
    let mut z = zip::ZipWriter::new(std::fs::File::create(&p).unwrap());
    z.start_file("setup.pkg", zip::write::SimpleFileOptions::default()).unwrap();
    z.write_all(b"xar!").unwrap();
    z.finish().unwrap();
    let mark = b"0083;65000000;Safari;ABC";
    xattr::set(&p, "com.apple.quarantine", mark).unwrap();
    e.location();
    let d = e.engine.extract_archive(p.to_str().unwrap()).unwrap();
    assert!(xattr::get(std::path::Path::new(&d).join("setup.pkg"), "com.apple.quarantine").unwrap().unwrap().starts_with(b"0083"));
}

#[test]
fn a_failed_extraction_leaves_no_trace_and_respects_free_space() {
    let e = Env::new();
    let p = e.file("in/mau.zip", "");
    let mut z = zip::ZipWriter::new(std::fs::File::create(&p).unwrap());
    let o = zip::write::SimpleFileOptions::default();
    z.start_file("sub/ok.txt", o).unwrap();
    z.write_all(b"x").unwrap();
    z.start_file("../fora.txt", o).unwrap();
    z.finish().unwrap();
    let before = e.tree();
    assert!(flowdesk_core::archives::extract(&p, u64::MAX).unwrap_err().is("archive_unsafe"));
    assert!(flowdesk_core::archives::extract(&p, 0).is_err());
    assert_eq!(e.tree(), before);
    assert!(!e.p("in/mau").exists());
}
