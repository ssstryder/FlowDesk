//! Situações fora do habitual: discos religados, volumes limitados, cópias interrompidas e backups alterados.
mod common;
use common::Env;
use flowdesk_core::database::{Db, integrity_ok, version_of};
use rusqlite::Connection;
#[cfg(unix)]
use std::os::unix::fs::PermissionsExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::{Duration, Instant};

fn names(dir: &Path) -> Vec<String> {
    let mut v: Vec<String> = std::fs::read_dir(dir).unwrap().flatten().map(|f| f.file_name().to_string_lossy().into()).collect();
    v.sort();
    v
}
fn autos(e: &Env) -> Vec<String> {
    names(&e.p("data/backups")).into_iter().filter(|n| n.ends_with("-auto.db")).collect()
}
fn id_days_ago(days: i64) -> String {
    format!("{}-auto", (chrono::Utc::now() - chrono::Duration::days(days)).format("%Y%m%dT%H%M%S%3f"))
}

#[test]
fn an_interrupted_pre_migration_copy_does_not_block_the_next_launch() {
    let t = tempfile::tempdir().unwrap();
    let p = t.path().join("flowdesk.db");
    let c = Connection::open(&p).unwrap();
    c.execute_batch("CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL) STRICT; INSERT INTO schema_migrations VALUES (1,'x');").unwrap();
    c.execute_batch(include_str!("../migrations/0001_init.sql")).unwrap();
    drop(c);
    std::fs::write(t.path().join("flowdesk.pre-migration-v1.db"), "cópia interrompida").unwrap();
    Db::open(&p).unwrap();
    let new: Vec<_> = names(t.path()).into_iter().filter(|n| n.starts_with("flowdesk.pre-migration-v1-")).collect();
    assert_eq!(new.len(), 1, "{new:?}");
    let copy = Connection::open(t.path().join(&new[0])).unwrap();
    assert!(new[0].ends_with(".db") && integrity_ok(&copy) && version_of(&copy).unwrap() == 1);
}

/// O que se vê depois de voltar a ligar um disco: os mesmos ficheiros, com outro `st_dev`.
fn remount(e: &Env) {
    e.engine.db.lock().execute("UPDATE file_operations SET dev=dev+7,dest_dev=dest_dev+7", []).unwrap();
}
#[test]
fn undo_survives_a_remounted_disk_but_not_a_replaced_file() {
    let e = Env::new();
    e.file("in/a.mp3", "aaaa");
    e.file("in/b.mp3", "bbbb");
    let l = e.location();
    let s = e.organize(&l.id);
    remount(&e);
    let b = PathBuf::from(e.ops().into_iter().find(|o| o.original_name == "b.mp3").unwrap().dest_path);
    std::fs::remove_file(&b).unwrap();
    std::fs::write(&b, "BBBB").unwrap();
    let u = e.engine.undo_session(&s.id).unwrap();
    assert_eq!((u.reverted, u.skipped.len()), (1, 1), "{:?}", u.skipped);
    assert!(u.skipped[0].error.is("file_changed"));
    assert!(e.has("in/a.mp3") && !e.has("in/b.mp3") && b.exists());
}
#[test]
fn interrupted_moves_are_reconciled_after_a_remount() {
    let e = Env::new();
    e.file("in/a.mp3", "aaaa");
    let l = e.location();
    let s = e.organize(&l.id);
    remount(&e);
    e.engine.db.lock().execute_batch("UPDATE file_operations SET state='moving',dest_dev=NULL,dest_ino=NULL; UPDATE organization_sessions SET state='running'").unwrap();
    let e = e.restart();
    assert_eq!(e.ops()[0].state, "completed");
    assert_eq!(e.engine.undo_session(&s.id).unwrap().reverted, 1);
}
#[test]
fn a_returned_file_stays_put_after_a_remount() {
    let e = Env::new();
    e.file("in/a.mp3", "aaaa");
    let l = e.location();
    let s = e.organize(&l.id);
    assert_eq!(e.engine.undo_session(&s.id).unwrap().reverted, 1);
    remount(&e);
    let novo = e.file("in/novo.mp3", "novo");
    e.configure(&l.id, |s| s.watch.mode = "interval".into());
    e.engine.db.lock().execute("UPDATE locations SET last_auto_run_at='2020-01-01T00:00:00.000Z'", []).unwrap();
    e.engine.start_watcher();
    let start = Instant::now();
    while novo.exists() && start.elapsed() < Duration::from_secs(20) {
        std::thread::sleep(Duration::from_millis(50));
    }
    e.engine.stop_watcher();
    assert!(!novo.exists() && e.has("in/a.mp3"), "{:#?}", e.tree());
}

#[test]
fn visual_studio_projects_are_left_alone() {
    let e = Env::new();
    e.file("in/app.sln", "x");
    e.file("in/app.csproj", "x");
    e.file("in/a.mp3", "x");
    let l = e.location();
    let p = e.simulate(&l.id);
    for n in ["app.sln", "app.csproj"] {
        let i = common::item(&p, n);
        assert_eq!((i.status.as_str(), i.reason.code.as_str()), ("protected", "project"), "{n}");
    }
    assert_eq!(e.organize(&l.id).moved, 1);
}

/// Imagem de disco pequena, desligada no fim. `None` se o sistema não a conseguir criar.
struct Disk(PathBuf);
impl Disk {
    fn new(e: &Env, fs: &str) -> Option<Self> {
        let (img, mnt) = (e.p("disco.dmg"), e.p("disco"));
        std::fs::create_dir(&mnt).unwrap();
        let run = |a: &[&str]| Command::new("/usr/bin/hdiutil").args(a).output().is_ok_and(|o| o.status.success());
        let ok = run(&["create", "-size", "60m", "-fs", fs, "-volname", "FDTESTE", img.to_str()?])
            && run(&["attach", "-nobrowse", "-noautoopen", "-mountpoint", mnt.to_str()?, img.to_str()?]);
        if !ok {
            eprintln!("ignorado: não foi possível criar um disco {fs}");
        }
        ok.then_some(Self(mnt))
    }
}
impl Drop for Disk {
    fn drop(&mut self) {
        let _ = Command::new("/usr/bin/hdiutil").args(["detach", "-force"]).arg(&self.0).output();
    }
}
#[test]
fn exfat_is_refused_before_anything_is_written() {
    let e = Env::new();
    let Some(d) = Disk::new(&e, "ExFAT") else { return };
    let dir = d.0.join("pasta");
    std::fs::create_dir(&dir).unwrap();
    assert!(e.engine.add_location(&dir, "custom").unwrap_err().is("volume_unsupported"));
    assert!(e.engine.add_destination(&dir, "custom").unwrap_err().is("volume_unsupported"));
    // Um destino autorizado por uma versão anterior.
    let src = e.file("in/a.mp3", "x");
    let l = e.location();
    let id = e.engine.add_destination(&e.p("out"), "custom").unwrap().id;
    e.engine.db.lock().execute("UPDATE authorized_destinations SET path=?1", [dir.to_string_lossy()]).unwrap();
    e.configure(&l.id, |s| {
        s.destination_mode = "central".into();
        s.central_destination_id = Some(id);
    });
    assert_eq!(e.organize(&l.id).moved, 0);
    assert!(e.engine.db.lock().query_row("SELECT error FROM file_operations", [], |r| r.get::<_, String>(0)).unwrap().contains("volume_unsupported"));
    assert!(src.exists() && names(&dir).is_empty(), "{:?}", names(&dir));
}
#[test]
fn fat32_works_even_with_empty_files() {
    let e = Env::new();
    let Some(d) = Disk::new(&e, "MS-DOS FAT32") else { return };
    let dir = d.0.join("pasta");
    std::fs::create_dir(&dir).unwrap();
    for (n, c) in [("a.mp3", "x"), ("vazio.mp3", "")] {
        std::fs::write(dir.join(n), c).unwrap();
        common::age(&dir.join(n), 3600);
    }
    let l = e.engine.add_location(&dir, "custom").unwrap();
    let s = e.organize(&l.id);
    assert_eq!((s.moved, s.errors), (2, 0), "{:#?}", e.ops());
    assert_eq!(e.engine.undo_session(&s.id).unwrap().reverted, 2);
    assert!(dir.join("a.mp3").exists() && dir.join("vazio.mp3").exists());
}

#[test]
fn scheduled_backup_decides_by_name_and_ignores_broken_copies() {
    let e = Env::new();
    e.settings(|s| {
        s.data.backup_frequency = "daily".into();
        s.data.backup_retention = 2;
    });
    let good = e.engine.backup_now("auto").unwrap();
    let copy = |id: &str| std::fs::copy(&good.path, e.p(&format!("data/backups/{id}.db"))).unwrap();
    let (old, older) = (id_days_ago(3), id_days_ago(4));
    copy(&old);
    copy(&older);
    std::fs::remove_file(&good.path).unwrap();
    // Uma cópia recente interrompida: não conta como feita nem ocupa o lugar de uma válida.
    let broken = format!("{}.db", id_days_ago(0));
    std::fs::write(e.p(&format!("data/backups/{broken}")), &std::fs::read(e.p(&format!("data/backups/{old}.db"))).unwrap()[..8192]).unwrap();
    e.engine.scheduled_backup().unwrap();
    let have = autos(&e);
    assert_eq!(have.len(), 3, "{have:?}");
    assert!(have.contains(&broken) && have.contains(&format!("{old}.db")) && !have.contains(&format!("{older}.db")), "{have:?}");
    e.engine.scheduled_backup().unwrap();
    assert_eq!(autos(&e), have, "já há uma cópia de hoje");
    // A data do ficheiro e o estado interno não interessam: nada é aberto para verificar.
    let today = have.iter().find(|n| **n != broken && !n.starts_with(&old)).unwrap();
    let p = e.p(&format!("data/backups/{today}"));
    let mut data = std::fs::read(&p).unwrap();
    let n = data.len();
    data[4096..n].fill(0xFF);
    std::fs::write(&p, data).unwrap();
    common::age(&p, 10 * 86_400);
    e.engine.scheduled_backup().unwrap();
    assert_eq!(autos(&e), have);
}
#[test]
#[cfg(unix)]
fn a_failed_automatic_backup_warns_once_and_leaves_nothing_behind() {
    let e = Env::new();
    e.settings(|s| s.data.backup_frequency = "daily".into());
    let dir = e.p("data/backups");
    let perm = |m| std::fs::set_permissions(&dir, std::fs::Permissions::from_mode(m)).unwrap();
    perm(0o555);
    for _ in 0..3 {
        e.engine.scheduled_backup().unwrap();
    }
    perm(0o755);
    let n: (i64, i64) = e.engine.db.lock().query_row("SELECT COUNT(*),COALESCE(SUM(count),0) FROM notifications WHERE kind='error'", [], |r| Ok((r.get(0)?, r.get(1)?))).unwrap();
    assert_eq!(n, (1, 1));
    e.engine.scheduled_backup().unwrap();
    assert!(names(&dir).is_empty(), "nada ficou para trás e a nova tentativa espera");
}
#[test]
fn a_copy_that_fails_validation_never_gets_its_final_name() {
    let e = Env::new();
    // Uma referência quebrada torna a cópia inválida sem a impedir de ser escrita.
    e.engine.db.lock().execute_batch("PRAGMA foreign_keys=OFF; INSERT INTO location_settings VALUES ('orfa','{}'); PRAGMA foreign_keys=ON;").unwrap();
    assert!(e.engine.backup_now("auto").unwrap_err().is("backup_invalid"));
    assert!(names(&e.p("data/backups")).is_empty(), "{:?}", names(&e.p("data/backups")));
}

#[test]
fn a_tampered_backup_grants_nothing() {
    let e = Env::new();
    e.file("in/a.mp3", "x");
    let secret = e.file("home/Library/segredo.txt", "x");
    let other = e.file("out/privado/b.mp3", "x");
    let l = e.location();
    let s = e.organize(&l.id);
    let b = e.engine.backup_now("manual").unwrap();
    let c = Connection::open(&b.path).unwrap();
    let lib = e.p("home/Library").to_string_lossy().to_string();
    let set = serde_json::json!({ "watch": { "mode": "instant" } }).to_string();
    for (id, p) in [("x1", "/"), ("x2", lib.as_str()), ("x3", e.p("out/privado").to_str().unwrap())] {
        c.execute("INSERT INTO locations(id,name,path,icon,kind,created_at) VALUES (?1,?1,?2,'folder','custom','2020')", [id, p]).unwrap();
        c.execute("INSERT INTO location_settings VALUES (?1,?2)", [id, set.as_str()]).unwrap();
    }
    c.execute("INSERT INTO authorized_destinations VALUES ('d1',?1,'d','custom','2020')", [e.p("home/Music").to_string_lossy()]).unwrap();
    let mut cfg = serde_json::to_value(e.engine.settings()).unwrap();
    cfg["ai"]["enabled"] = true.into();
    cfg["ai"]["privacyLevel"] = 3.into();
    cfg["ai"]["fullContentAcknowledged"] = true.into();
    c.execute("INSERT INTO app_settings VALUES ('settings',?1) ON CONFLICT(key) DO UPDATE SET value=excluded.value", [cfg.to_string()]).unwrap();
    c.execute("UPDATE file_operations SET source_root=?1,source_path=?1||'/a.mp3'", [&lib]).unwrap();
    drop(c);

    e.engine.restore_backup(&b.id).unwrap();
    let ai = e.engine.settings().ai;
    assert!(!ai.enabled && ai.privacy_level == 1 && !ai.full_content_acknowledged);
    assert_eq!(e.engine.roots().unwrap(), vec![e.p("in")]);
    for p in [&secret, &other] {
        assert!(e.engine.authorize(&p.to_string_lossy()).is_err(), "{p:?}");
    }
    let locs = e.engine.locations().unwrap();
    assert!(locs.iter().filter(|x| x.id != l.id).all(|x| !x.enabled && x.settings.watch.mode == "off"));
    assert!(locs.iter().any(|x| x.id == l.id && x.enabled));
    let d = e.engine.destination("d1").unwrap();
    assert!(d.exists && d.unconfirmed, "a pasta existe, falta confirmá-la");
    let u = e.engine.undo_session(&s.id).unwrap();
    assert!(u.reverted == 0 && u.skipped[0].error.is("location_protected"), "{:?}", u.skipped);

    // Ativar uma pasta do sistema também não lhe dá acesso; uma pasta normal fica autorizada, tal como um destino escolhido de novo.
    let enable = || flowdesk_core::domain::LocationPatch { enabled: Some(true), ..Default::default() };
    e.engine.update_location("x2", enable()).unwrap();
    assert!(e.engine.authorize(&secret.to_string_lossy()).is_err());
    e.engine.update_location("x3", enable()).unwrap();
    assert!(e.engine.authorize(&other.to_string_lossy()).is_ok());
    let d = e.engine.add_destination(&e.p("home/Music"), "custom").unwrap();
    assert!(d.id == "d1" && d.exists && !d.unconfirmed);
}
#[test]
fn a_legitimate_restore_keeps_what_was_authorized_and_undo_still_works() {
    let e = Env::new();
    e.file("in/a.mp3", "x");
    let l = e.location();
    let d = e.engine.add_destination(&e.p("out"), "custom").unwrap();
    e.configure(&l.id, |s| {
        s.watch.mode = "instant".into();
        s.destination_mode = "central".into();
        s.central_destination_id = Some(d.id.clone());
    });
    let s = e.organize(&l.id);
    assert!(!e.has("in/a.mp3"));
    let b = e.engine.backup_now("manual").unwrap();
    e.settings(|s| s.ai.enabled = true);
    e.engine.restore_backup(&b.id).unwrap();
    let x = e.engine.location(&l.id).unwrap();
    assert!(x.enabled && x.settings.watch.mode == "instant" && !e.engine.destination(&d.id).unwrap().unconfirmed);
    assert!(e.engine.settings().ai.enabled, "a configuração da Gemini é a deste Mac");
    assert_eq!(e.engine.undo_session(&s.id).unwrap().reverted, 1);
    assert!(e.has("in/a.mp3"));

    // Num Mac novo, nada estava autorizado: escolher a pasta outra vez repõe-na com as definições do backup.
    e.engine.clear_data("factory").unwrap();
    e.engine.restore_backup(&b.id).unwrap();
    assert!(e.engine.roots().unwrap().is_empty() && !e.engine.location(&l.id).unwrap().enabled);
    let x = e.engine.add_location(&e.p("in"), "custom").unwrap();
    assert!(x.id == l.id && x.enabled && x.settings.destination_mode == "central" && x.settings.watch.mode == "off");
    assert!(names(&e.p("data/tmp")).is_empty());
}

/// Corre a monitorização até `done`, com um limite de tempo.
fn watch(e: &Env, id: &str, limit: usize, done: impl Fn() -> bool) -> bool {
    e.configure(id, |s| (s.watch.mode, s.watch.max_files_per_run) = ("interval".into(), limit));
    e.engine.db.lock().execute("UPDATE locations SET last_auto_run_at='2020-01-01T00:00:00.000Z'", []).unwrap();
    e.engine.start_watcher();
    let start = Instant::now();
    while !done() && start.elapsed() < Duration::from_secs(20) {
        std::thread::sleep(Duration::from_millis(50));
    }
    e.engine.stop_watcher();
    done()
}
#[test]
fn files_left_in_place_do_not_use_up_the_automatic_limit() {
    let e = Env::new();
    e.settings(|s| s.organization.unknown_behavior = "leave".into());
    for n in 0..3 {
        e.file(&format!("in/a{n}.xyz123"), "x");
    }
    for n in 0..3 {
        e.file(&format!("in/z{n}.mp3"), n.to_string());
    }
    let l = e.location();
    let left = || (0..3).filter(|n| e.has(&format!("in/z{n}.mp3"))).count();
    assert!(watch(&e, &l.id, 2, || left() < 3 && !e.engine.tasks.busy()), "{:#?}", e.tree());
    let s = e.engine.sessions(0, 10).unwrap().items.remove(0);
    assert_eq!((s.moved, left()), (2, 1), "o limite continua a valer para o que é movido");
}
#[test]
fn a_file_dated_in_the_future_is_organized_once_nobody_writes_to_it() {
    let e = Env::new();
    let p = e.file("in/a.mp3", "x");
    let future = std::time::SystemTime::now() + Duration::from_secs(86_400 * 400);
    std::fs::File::options().write(true).open(&p).unwrap().set_modified(future).unwrap();
    let l = e.location();
    let reason = || common::item(&e.simulate(&l.id), "a.mp3").reason.code.clone();
    assert_eq!(reason(), "unstable", "acabou de ser alterado");
    std::thread::sleep(Duration::from_millis(2100));
    assert_eq!(e.organize(&l.id).moved, 1);
}

fn category(id: &str, parent: Option<&str>) -> serde_json::Value {
    serde_json::json!({ "id": id, "parentId": parent, "namePt": id, "nameEn": id, "customName": null, "icon": "folder", "color": "#888888", "builtin": false, "fileCount": 0, "totalSize": 0 })
}
#[test]
fn category_cycles_are_refused_and_never_hang() {
    let e = Env::new();
    let mut j: serde_json::Value = serde_json::from_slice(&e.engine.export_config().unwrap()).unwrap();
    j["categories"] = serde_json::json!([category("ca", Some("cb")), category("cb", Some("ca"))]);
    assert!(e.engine.preview_import(j.to_string().as_bytes()).unwrap_err().is("import_invalid"));
    j["categories"] = serde_json::json!([category("ca", None), category("ca.cb", Some("ca"))]);
    e.engine.preview_import(j.to_string().as_bytes()).unwrap();
    // Um ciclo que já esteja guardado.
    e.engine.db.lock().execute("UPDATE categories SET parent_id='audio' WHERE id='audio'", []).unwrap();
    e.file("in/a.mp3", "x");
    let l = e.location();
    let t = e.engine.organize(&l.id).unwrap();
    let start = Instant::now();
    while e.engine.tasks.list()[0].state != "completed" {
        // Sair logo: o ciclo infinito consumiria toda a memória.
        if start.elapsed() > Duration::from_secs(5) {
            eprintln!("a resolução da categoria não termina");
            std::process::exit(1);
        }
        std::thread::sleep(Duration::from_millis(5));
    }
    assert_eq!(e.wait(&t).state, "completed");
    assert!(!e.has("in/a.mp3"));
}
#[test]
fn an_imported_rule_for_a_missing_location_applies_nowhere() {
    let e = Env::new();
    let l = e.location();
    let mut r = e.rule("só ali", serde_json::json!([{ "type": "condition", "field": "name", "op": "contains", "value": "a" }]), serde_json::json!([{ "type": "ignore" }]));
    r.location_ids = vec![l.id.clone()];
    let input = |r: &flowdesk_core::domain::Rule| serde_json::from_value(serde_json::to_value(r).unwrap()).unwrap();
    e.engine.save_rule(input(&r)).unwrap();
    let mut j: serde_json::Value = serde_json::from_slice(&e.engine.export_config().unwrap()).unwrap();
    j["locations"] = serde_json::json!([]);
    e.engine.delete_rule(&r.id).unwrap();
    let p = e.engine.preview_import(j.to_string().as_bytes()).unwrap();
    e.engine.apply_import(&p.token).unwrap();
    let mut r = e.engine.rules().unwrap().remove(0);
    assert!(!r.enabled && !r.location_ids.is_empty());
    // Mesmo ligada, não se aplica a uma localização que não lhe pertence.
    r.enabled = true;
    r.location_ids = r.location_ids.iter().map(|i| if *i == l.id { "outra".into() } else { i.clone() }).collect();
    e.engine.save_rule(input(&r)).unwrap();
    e.file("in/a.mp3", "x");
    assert_eq!(e.organize(&l.id).moved, 1);
}

#[test]
fn two_macs_can_share_a_backup_folder() {
    let (a, b) = (Env::new(), Env::new());
    let shared = a.p("out");
    for e in [&a, &b] {
        e.settings(|s| (s.data.backup_frequency, s.data.backup_retention) = ("daily".into(), 1));
        e.engine.set_backup_folder(Some(&shared)).unwrap();
    }
    let dir = PathBuf::from(a.engine.backup_folder().path);
    let theirs = a.engine.backup_now("auto").unwrap();
    // Cópia automática antiga, de uma versão que não dizia de que Mac era.
    let old = id_days_ago(30);
    std::fs::copy(&theirs.path, dir.join(format!("{old}.db"))).unwrap();
    b.engine.scheduled_backup().unwrap();
    std::thread::sleep(Duration::from_millis(5));
    let have = names(&dir);
    assert_eq!(have.len(), 3, "a cópia do outro Mac não conta como feita: {have:?}");
    let mine = b.engine.backups().unwrap();
    assert!(mine.iter().any(|x| x.id == old && x.automatic && !x.other_mac) && mine.iter().any(|x| x.id == theirs.id && x.other_mac), "{mine:?}");
    // A retenção só apaga as deste Mac.
    let first = mine.iter().find(|x| x.id != old && !x.other_mac).unwrap().id.clone();
    let aged = format!("{}{}", &id_days_ago(3)[..18], &first[18..]);
    std::fs::rename(dir.join(format!("{first}.db")), dir.join(format!("{aged}.db"))).unwrap();
    b.engine.scheduled_backup().unwrap();
    let have = names(&dir);
    assert!(have.len() == 3 && !have.contains(&format!("{aged}.db")) && have.contains(&format!("{old}.db")) && have.contains(&format!("{}.db", theirs.id)), "{have:?}");
    b.engine.restore_backup(&old).unwrap();
    // A cópia reposta é de outro Mac, mas a identidade continua a ser a deste.
    let mine = b.engine.backups().unwrap();
    assert!(mine.iter().any(|x| x.automatic && !x.other_mac && x.id.ends_with(&first[18..])) && mine.iter().any(|x| x.id == theirs.id && x.other_mac), "{mine:?}");
}
#[test]
#[cfg(unix)]
fn backups_are_private_to_the_user() {
    let e = Env::new();
    e.engine.set_backup_folder(Some(&e.p("out"))).unwrap();
    let b = e.engine.backup_now("manual").unwrap();
    let mode = |p: &Path| p.metadata().unwrap().permissions().mode() & 0o777;
    assert_eq!((mode(Path::new(&b.path)), mode(Path::new(&b.path).parent().unwrap())), (0o600, 0o700));
}

#[test]
fn undo_last_skips_a_session_that_cannot_be_undone() {
    let e = Env::new();
    let l = e.location();
    e.file("in/a.mp3", "a");
    e.organize(&l.id);
    std::thread::sleep(Duration::from_millis(5));
    e.file("in/b.mp3", "b");
    e.organize(&l.id);
    let b = e.ops().into_iter().find(|o| o.original_name == "b.mp3").unwrap();
    // Com o ficheiro aberto por outra aplicação, tentar mais tarde resolve: nada de desfazer outra sessão.
    e.platform.busy.lock().insert(PathBuf::from(&b.dest_path));
    assert_eq!(e.engine.undo_last().unwrap().reverted, 0);
    e.platform.busy.lock().clear();
    // Nem com o ficheiro alterado: o utilizador fica a saber porquê.
    std::fs::rename(&b.dest_path, e.p("guardado")).unwrap();
    std::fs::write(&b.dest_path, "outro conteúdo").unwrap();
    let u = e.engine.undo_last().unwrap();
    assert_eq!((u.reverted, u.skipped.len()), (0, 1));
    std::fs::remove_file(&b.dest_path).unwrap();
    let u = e.engine.undo_last().unwrap();
    assert_eq!((u.reverted, u.skipped.len()), (1, 1));
    assert!(e.has("in/a.mp3"));
}
#[test]
fn pending_recovery_is_settled_when_the_disk_comes_back() {
    let e = Env::new();
    e.file("in/a.mp3", "a");
    let l = e.location();
    let d = e.engine.add_destination(&e.p("out"), "custom").unwrap();
    e.configure(&l.id, |s| {
        s.destination_mode = "central".into();
        s.central_destination_id = Some(d.id);
    });
    e.organize(&l.id);
    e.engine.db.lock().execute_batch("UPDATE file_operations SET state='moving',dest_dev=NULL,dest_ino=NULL; UPDATE organization_sessions SET state='running',moved=0").unwrap();
    // Os dois discos desligados: não há conclusão possível.
    for x in ["in", "out"] {
        std::fs::rename(e.p(x), e.p(&format!("{x}-desligado"))).unwrap();
    }
    let e = e.restart();
    assert_eq!(e.engine.recovery_items().unwrap().len(), 1);
    for x in ["in", "out"] {
        std::fs::rename(e.p(&format!("{x}-desligado")), e.p(x)).unwrap();
    }
    assert!(e.engine.recovery_items().unwrap().is_empty());
    assert_eq!(e.ops()[0].state, "completed");
    assert_eq!(e.engine.undo_last().unwrap().reverted, 1);
}

#[test]
fn version_2_databases_get_the_new_indexes() {
    let t = tempfile::tempdir().unwrap();
    let p = t.path().join("flowdesk.db");
    let c = Connection::open(&p).unwrap();
    c.execute_batch("CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL) STRICT; INSERT INTO schema_migrations VALUES (1,'x'),(2,'x');")
        .unwrap();
    c.execute_batch(include_str!("../migrations/0001_init.sql")).unwrap();
    c.execute_batch(include_str!("../migrations/0002_similar.sql")).unwrap();
    c.execute("INSERT INTO app_settings VALUES ('monitoring_paused','true')", []).unwrap();
    drop(c);
    let db = Db::open(&p).unwrap();
    assert_eq!(db.get_setting::<bool>("monitoring_paused").unwrap(), Some(true));
    let c = db.lock();
    assert_eq!(version_of(&c).unwrap(), 3);
    for q in [
        "SELECT SUM(size) FROM (SELECT size,allocated,kind,category_id,extension,location_id FROM file_index GROUP BY dev,ino)",
        "SELECT COUNT(f.id),SUM(f.size) FROM categories c LEFT JOIN file_index f ON f.category_id=c.id GROUP BY c.id",
        "SELECT COUNT(*),SUM(size) FROM file_index WHERE kind='file' AND modified_at<'2020'",
        "SELECT COUNT(*),SUM(size) FROM file_index WHERE kind='file' AND size>=9",
    ] {
        let plan: Vec<String> = c.prepare(&format!("EXPLAIN QUERY PLAN {q}")).unwrap().query_map([], |r| r.get(3)).unwrap().map(Result::unwrap).collect();
        assert!(plan.iter().any(|x| x.contains("COVERING INDEX")), "{plan:?}");
    }
    drop(c);
    assert!(names(t.path()).iter().any(|n| n.starts_with("flowdesk.pre-migration-v2-") && n.ends_with(".db")));
}
#[test]
fn report_days_are_local_days() {
    let e = Env::new();
    // Meia-noite local num dia de hora de verão; em UTC ainda é o dia anterior.
    let at = |m, d| {
        let day = chrono::NaiveDate::from_ymd_opt(2026, m, d).unwrap().and_hms_opt(0, 0, 0).unwrap();
        flowdesk_core::domain::fmt_time(day.and_local_timezone(chrono::Local).unwrap().to_utc())
    };
    let r = e.engine.create_report(&at(7, 1), &at(7, 9)).unwrap();
    let pdf = lopdf::Document::load_mem(&e.engine.render_report(&r.id, "pdf", false).unwrap()).unwrap().extract_text(&[1]).unwrap();
    assert!(pdf.contains("2026-07-01") && pdf.contains("2026-07-09"), "{pdf}");
}
#[test]
fn cancelling_a_large_copy_leaves_only_the_original() {
    let e = Env::new();
    *e.platform.force_copy.lock() = true;
    let p = e.p("in/grande.mp3");
    std::fs::File::create(&p).unwrap().set_len(400 << 20).unwrap();
    common::age(&p, 3600);
    e.file("in/outro.mp3", "x");
    let l = e.location();
    let t = e.engine.organize(&l.id).unwrap();
    let now = || e.engine.tasks.list().remove(0);
    let start = Instant::now();
    while !(now().stage == "copying" && now().processed > 0) {
        assert!(now().state != "completed" && start.elapsed() < Duration::from_secs(20), "{:?}", now());
        std::thread::yield_now();
    }
    assert_eq!(now().total, Some(400));
    e.engine.tasks.cancel(&t).unwrap();
    assert_eq!(e.wait(&t).state, "cancelled");
    assert!(e.ops().iter().all(|o| o.state == "cancelled"), "{:?}", e.ops());
    assert_eq!(p.metadata().unwrap().len(), 400 << 20);
    let left: Vec<String> = e.tree().into_keys().collect();
    assert_eq!(left, ["in/grande.mp3", "in/outro.mp3"]);
}
#[test]
fn the_destination_folder_is_not_reread_for_every_file() {
    let e = Env::new();
    let l = e.location();
    let run = |from: usize, n: usize| {
        for i in from..from + n {
            e.file(&format!("in/m{i:05}.mp3"), i.to_string());
        }
        assert_eq!(e.organize(&l.id).moved as usize, n);
    };
    run(0, 1);
    // Enche a pasta de destino: mover poucos ficheiros não pode depender do que já lá está.
    let dir = PathBuf::from(&e.ops()[0].dest_path).parent().unwrap().to_path_buf();
    for i in 0..20_000 {
        std::fs::File::create(dir.join(format!("x{i}"))).unwrap();
    }
    let start = Instant::now();
    std::fs::read_dir(&dir).unwrap().flatten().for_each(|f| drop(f.file_name()));
    let one = start.elapsed();
    let start = Instant::now();
    run(1, 300);
    assert!(start.elapsed() < one * 150, "{:?} para uma leitura de {one:?}", start.elapsed());
}
#[test]
fn full_content_needs_the_native_confirmation() {
    let e = Env::new();
    let raise = |answer: Option<bool>| {
        let mut s = e.engine.settings();
        s.ai.privacy_level = 3;
        // A interface não se pode dar a si própria a confirmação.
        s.ai.full_content_acknowledged = true;
        s.ai.daily_limit += 1;
        e.engine.update_settings_confirmed(s, |_| answer.expect("não devia perguntar")).unwrap()
    };
    let before = e.engine.settings().ai;
    let s = raise(Some(false)).ai;
    assert_eq!((s.privacy_level, s.full_content_acknowledged, s.daily_limit), (before.privacy_level, false, before.daily_limit + 1));
    let s = raise(Some(true)).ai;
    assert_eq!((s.privacy_level, s.full_content_acknowledged), (3, true));
    assert_eq!(raise(None).ai.privacy_level, 3, "já confirmado");
    let mut s = e.engine.settings();
    s.ai.privacy_level = 1;
    assert!(!e.engine.update_settings_confirmed(s, |_| unreachable!()).unwrap().ai.full_content_acknowledged);
    assert_eq!(raise(Some(false)).ai.privacy_level, 1, "voltar a subir pergunta outra vez");
}
#[test]
fn an_automatic_run_never_sends_more_files_than_its_limit() {
    let mut e = Env::with(common::Mock::new(|b| common::answer(b, "documents.work", 0.1)));
    e.engine.ai.set_key(&e.engine, "chave-de-teste-0000000000000000").unwrap();
    e.settings(|s| {
        s.organization.unknown_behavior = "leave".into();
        (s.ai.enabled, s.ai.privacy_level) = (true, 1);
    });
    for n in 0..6 {
        e.file(&format!("in/a{n}.xyz123"), "x");
    }
    let l = e.location();
    let sent = |e: &Env| e.mock.sent.lock().iter().map(|b| common::ids(b).len()).sum::<usize>();
    // As respostas guardadas não contam: a execução seguinte trata dos ficheiros que faltavam.
    for total in [2, 4] {
        let done = watch(&e, &l.id, 2, || sent(&e) >= total && !e.engine.tasks.busy());
        assert_eq!((done, sent(&e)), (true, total));
        e = e.restart();
    }
}
