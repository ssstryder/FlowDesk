//! Situações fora do habitual: discos religados, volumes limitados, cópias interrompidas e backups alterados.
mod common;
use common::Env;
use flowdesk_core::database::{Db, integrity_ok, version_of};
use rusqlite::Connection;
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
    assert!(!e.engine.destination("d1").unwrap().exists);
    let u = e.engine.undo_session(&s.id).unwrap();
    assert!(u.reverted == 0 && u.skipped[0].error.is("location_protected"), "{:?}", u.skipped);

    // Ativar uma pasta do sistema também não lhe dá acesso; uma pasta normal fica autorizada, tal como um destino escolhido de novo.
    let enable = || flowdesk_core::domain::LocationPatch { enabled: Some(true), ..Default::default() };
    e.engine.update_location("x2", enable()).unwrap();
    assert!(e.engine.authorize(&secret.to_string_lossy()).is_err());
    e.engine.update_location("x3", enable()).unwrap();
    assert!(e.engine.authorize(&other.to_string_lossy()).is_ok());
    let d = e.engine.add_destination(&e.p("home/Music"), "custom").unwrap();
    assert!(d.id == "d1" && d.exists);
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
    assert!(x.enabled && x.settings.watch.mode == "instant" && e.engine.destination(&d.id).unwrap().exists);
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
