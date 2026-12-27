//! Organização completa: planos, regras, destinos, undo e recuperação após interrupções.
mod common;
use common::*;
use flowdesk_core::domain::*;
use serde_json::json;
use std::path::Path;

#[test]
fn organizes_by_type_and_name_and_undoes_everything() {
    let e = Env::new();
    for (n, d) in [("fatura-luz.pdf", "a"), ("IMG_2041.jpg", "b"), ("musica.mp3", "c"), ("coisa.xyz123", "d"), ("Instalador.dmg", "e")] {
        e.file(&format!("in/{n}"), d);
    }
    let before = e.tree();
    let l = e.location();
    let p = e.simulate(&l.id);
    assert_eq!(e.tree(), before, "a simulação não pode alterar nada");
    assert_eq!(p.summary.to_move, 5, "{:#?}", p.items);
    assert!(item(&p, "coisa.xyz123").unknown);
    let s = e.organize(&l.id);
    assert_eq!((s.moved, s.errors, s.state.as_str()), (5, 0, "completed"));
    assert_eq!(e.read("in/Documentos/Finanças/Faturas/fatura-luz.pdf"), "a", "{:#?}", e.tree());
    assert_eq!(e.read("in/Por organizar/coisa.xyz123"), "d");
    // Repetir não faz nada: as pastas organizadas não são reprocessadas.
    let again = e.simulate(&l.id);
    assert_eq!(again.summary.to_move, 0, "{:#?}", again.items);
    let u = e.engine.undo_last().unwrap();
    assert_eq!((u.reverted, u.skipped.len()), (5, 0));
    assert_eq!(e.tree(), before);
    assert_eq!(e.session(&s.id).state, "reverted");
    assert!(e.engine.undo_last().is_err());
    // As pastas criadas ficam: o undo não elimina diretórios.
    assert!(e.p("in/Documentos").is_dir());
}

#[test]
#[cfg(unix)]
fn protected_content_is_never_touched() {
    use std::os::unix::fs::symlink;
    let e = Env::new();
    e.file("in/projeto/package.json", "{}");
    e.file("in/projeto/src/index.js", "x");
    e.file("in/repo/.git/HEAD", "ref");
    e.file("in/repo/leia.txt", "x");
    e.file("in/App.app/Contents/Info.plist", "x");
    e.file("in/.oculto.pdf", "x");
    e.file("in/filme.mp4.crdownload", "x");
    e.file("in/filme.mp4", "parcial");
    e.file("in/base.sqlite", "x");
    e.file("in/normal/dentro.pdf", "x");
    e.file("out/alvo.pdf", "x");
    symlink(e.p("out/alvo.pdf"), e.p("in/ligacao.pdf")).unwrap();
    symlink(e.p("out"), e.p("in/pasta-ligada")).unwrap();
    std::fs::write(e.p("in/recente.pdf"), "a gravar").unwrap();
    let busy = e.file("in/aberto.pdf", "x");
    e.platform.busy.lock().insert(busy);
    let l = e.location();
    e.configure(&l.id, |s| s.scan_depth = 5);
    let before = e.tree();
    let p = e.simulate(&l.id);
    let reason = |n: &str| item(&p, n).reason.code.clone();
    for (n, r) in [
        ("projeto", "project"),
        ("repo", "git"),
        ("App.app", "package"),
        (".oculto.pdf", "hidden"),
        ("filme.mp4.crdownload", "incomplete_download"),
        ("filme.mp4", "incomplete_download"),
        ("base.sqlite", "database"),
        ("ligacao.pdf", "symlink"),
        ("pasta-ligada", "symlink"),
        ("recente.pdf", "unstable"),
        ("aberto.pdf", "in_use"),
    ] {
        assert_eq!(reason(n), r, "{n}");
    }
    e.organize(&l.id);
    let mut expected = before;
    let v = expected.remove("in/normal/dentro.pdf").unwrap();
    let after = e.tree();
    let moved: Vec<_> = after.keys().filter(|k| !expected.contains_key(*k)).collect();
    assert_eq!(moved.len(), 1, "{moved:?}");
    assert!(moved[0].starts_with("in/Documentos") && after[moved[0]] == v);
    assert!(expected.iter().all(|(k, v)| after.get(k) == Some(v)));
}

#[test]
fn dangerous_roots_are_refused() {
    let e = Env::new();
    for p in ["/", "/Users", "/System/Library", "/Applications"] {
        assert!(e.engine.add_location(Path::new(p), "custom").is_err(), "{p}");
    }
    for p in ["home", "home/Library", "data", "."] {
        assert!(e.engine.add_location(&e.p(p), "custom").is_err(), "{p}");
    }
    e.file("proj/package.json", "{}");
    e.file("proj/src/a.js", "");
    assert!(e.engine.add_location(&e.p("proj/src"), "custom").unwrap_err().is("location_protected"));
    e.location();
    assert!(e.engine.add_location(&e.p("in"), "custom").unwrap_err().is("location_exists"));
}

#[test]
fn conflicts_get_numbered_names() {
    let e = Env::new();
    e.file("in/Documentos/Finanças/Faturas/fatura.pdf", "antiga");
    e.file("in/fatura.pdf", "nova");
    e.file("in/sub/fatura.pdf", "terceira");
    let l = e.location();
    e.configure(&l.id, |s| s.scan_depth = 2);
    let p = e.simulate(&l.id);
    assert_eq!(p.summary.conflicts, 2);
    e.organize(&l.id);
    assert_eq!(e.read("in/Documentos/Finanças/Faturas/fatura.pdf"), "antiga");
    let mut v = [e.read("in/Documentos/Finanças/Faturas/fatura (2).pdf"), e.read("in/Documentos/Finanças/Faturas/fatura (3).pdf")];
    v.sort();
    assert_eq!(v, ["nova", "terceira"]);
}

#[test]
fn existing_equivalent_folders_are_reused() {
    let e = Env::new();
    std::fs::create_dir_all(e.p("in/documents/financas/INVOICES")).unwrap();
    e.file("in/fatura.pdf", "x");
    let l = e.location();
    e.organize(&l.id);
    assert_eq!(e.read("in/documents/financas/INVOICES/fatura.pdf"), "x");
    assert!(!e.tree().keys().any(|k| k.starts_with("in/Documentos")));
}

#[test]
fn rules_priority_protection_and_dates() {
    let e = Env::new();
    e.file("in/fatura-acme.pdf", "1");
    e.file("in/secreto-acme.pdf", "2");
    e.file("in/foto.heic", "3");
    let l = e.location();
    let d = e.engine.add_destination(&e.p("out"), "custom").unwrap();
    let c = |f: &str, o: &str, v: &str| json!([{ "type": "condition", "field": f, "op": o, "value": v }]);
    let a = e.rule("Acme", c("name", "contains", "acme"), json!([{ "type": "moveToFolder", "destinationId": d.id, "subfolder": "Clientes/Acme" }]));
    e.rule("Acme mais fraca", c("name", "contains", "acme"), json!([{ "type": "moveToCategory", "categoryId": "images" }]));
    e.rule("Secreto", c("name", "startsWith", "secreto"), json!([{ "type": "protect" }]));
    e.rule("Fotos por mês", c("extension", "equals", "heic"), json!([{ "type": "groupByDate", "by": "month" }]));
    let p = e.simulate(&l.id);
    assert_eq!(item(&p, "secreto-acme.pdf").status, "protected");
    assert_eq!(item(&p, "fatura-acme.pdf").rule_id.as_deref(), Some(a.id.as_str()));
    e.organize(&l.id);
    assert_eq!(e.read("out/Clientes/Acme/fatura-acme.pdf"), "1");
    assert!(e.has("in/secreto-acme.pdf"));
    let y = chrono::Local::now().format("%Y").to_string();
    assert!(e.tree().keys().any(|k| k.starts_with("in/Imagens") && k.contains(&format!("/{y}/{y}-"))), "{:#?}", e.tree());
    let r = e.engine.rules().unwrap().into_iter().find(|r| r.id == a.id).unwrap();
    assert_eq!(r.affected_count, 1);
}

#[test]
fn invalid_rules_are_refused() {
    let e = Env::new();
    let try_rule = |c: serde_json::Value, a: serde_json::Value| {
        let v = json!({ "id": null, "name": "x", "description": "", "enabled": true, "locationIds": [], "match": "all", "conditions": c, "actions": a });
        serde_json::from_value(v).map_err(|e| e.to_string()).and_then(|r| e.engine.save_rule(r).map_err(|e| e.to_string()))
    };
    let ok = json!([{ "type": "condition", "field": "name", "op": "contains", "value": "a" }]);
    let d = e.engine.add_destination(&e.p("out"), "custom").unwrap();
    assert!(try_rule(json!([{ "type": "condition", "field": "name", "op": "regex", "value": "(" }]), json!([{ "type": "ignore" }])).is_err());
    assert!(try_rule(ok.clone(), json!([{ "type": "moveToCategory", "categoryId": "../x" }])).is_err());
    assert!(try_rule(ok.clone(), json!([{ "type": "moveToFolder", "destinationId": d.id, "subfolder": "../../fora" }])).is_err());
    assert!(try_rule(ok.clone(), json!([{ "type": "moveToFolder", "destinationId": "inexistente", "subfolder": "" }])).is_err());
    assert!(try_rule(ok, json!([{ "type": "delete" }])).is_err());
}

#[test]
fn destination_modes() {
    // Distribuído: só usa as pastas do sistema autorizadas.
    let e = Env::new();
    e.file("in/fatura.pdf", "p");
    e.file("in/clip.mp4", "v");
    let l = e.location();
    e.engine.authorize_system_destination("documents").unwrap();
    e.configure(&l.id, |s| s.destination_mode = "distributed".into());
    e.organize(&l.id);
    assert_eq!(e.read("home/Documents/Finanças/Faturas/fatura.pdf"), "p");
    assert_eq!(e.read("in/Vídeos/clip.mp4"), "v", "sem autorização para Movies fica na localização");
    // Central.
    let e = Env::new();
    e.file("in/fatura.pdf", "p");
    let l = e.location();
    let d = e.engine.add_destination(&e.p("out"), "central").unwrap();
    e.configure(&l.id, |s| (s.destination_mode, s.central_destination_id) = ("central".into(), Some(d.id.clone())));
    assert!(e.engine.remove_destination(&d.id).is_err(), "destino em uso");
    e.organize(&l.id);
    assert_eq!(e.read("out/Documentos/Finanças/Faturas/fatura.pdf"), "p");
    assert_eq!(e.engine.undo_last().unwrap().reverted, 1);
    assert_eq!(e.read("in/fatura.pdf"), "p");
    // Personalizado por categoria-mãe.
    e.configure(&l.id, |s| {
        (s.destination_mode, s.custom_destinations) = ("custom".into(), vec![CustomDestination { category_id: "documents".into(), destination_id: d.id.clone() }])
    });
    e.organize(&l.id);
    assert_eq!(e.read("out/Finanças/Faturas/fatura.pdf"), "p");
}

#[test]
fn undo_refuses_unsafe_reversals() {
    let e = Env::new();
    for n in ["substituida", "modificada", "ocupada", "apagada"] {
        e.file(&format!("in/fatura-{n}.pdf"), n);
    }
    let l = e.location();
    let s = e.organize(&l.id);
    let d = "in/Documentos/Finanças/Faturas";
    // Substituída por outro ficheiro.
    std::fs::rename(e.p(&format!("{d}/fatura-substituida.pdf")), e.p("out/guardada.pdf")).unwrap();
    e.file(&format!("{d}/fatura-substituida.pdf"), "outro conteudo");
    // Modificada no mesmo ficheiro: as alterações acompanham-na.
    e.file(&format!("{d}/fatura-modificada.pdf"), "editada depois");
    e.file("in/fatura-ocupada.pdf", "novo ocupante");
    std::fs::remove_file(e.p(&format!("{d}/fatura-apagada.pdf"))).unwrap();
    let u = e.engine.undo_session(&s.id).unwrap();
    assert_eq!(u.reverted, 2, "{u:?}");
    let codes: Vec<_> = u.skipped.iter().map(|x| (x.name.as_str(), x.error.code.as_str())).collect();
    assert!(codes.contains(&("fatura-substituida.pdf", "file_changed")) && codes.contains(&("fatura-apagada.pdf", "file_missing")), "{codes:?}");
    assert_eq!(e.read(&format!("{d}/fatura-substituida.pdf")), "outro conteudo");
    assert_eq!(e.read("in/fatura-modificada.pdf"), "editada depois");
    assert_eq!(e.read("in/fatura-ocupada.pdf"), "novo ocupante");
    assert_eq!(e.read("in/fatura-ocupada (2).pdf"), "ocupada");
}

#[test]
fn individual_undo_and_automatic_runs_respect_it() {
    let e = Env::new();
    e.file("in/fatura.pdf", "x");
    e.file("in/fatura2.pdf", "y");
    let l = e.location();
    e.organize(&l.id);
    let op = e.ops().into_iter().find(|o| o.original_name == "fatura.pdf").unwrap();
    assert_eq!(e.engine.undo_operation(&op.id).unwrap().reverted, 1);
    assert!(e.has("in/fatura.pdf") && !e.has("in/fatura2.pdf"));
    assert!(e.engine.undo_operation(&op.id).is_err());
}

#[test]
fn file_changed_between_plan_and_execution_is_skipped() {
    let e = Env::new();
    e.file("in/fatura.pdf", "x");
    e.file("in/recibo.pdf", "y");
    let l = e.location();
    let p = e.simulate(&l.id);
    std::fs::write(e.p("in/fatura.pdf"), "mudou").unwrap();
    let t = e.wait(&e.engine.execute_plan(&p.id).unwrap());
    let s = e.session(&t.result_id.unwrap());
    assert_eq!((s.moved, s.errors, s.state.as_str()), (1, 1, "partial"));
    assert_eq!(e.read("in/fatura.pdf"), "mudou");
    assert!(e.engine.execute_plan(&p.id).unwrap_err().is("plan_expired"), "um plano só corre uma vez");
}

#[test]
fn override_and_revoked_destination() {
    let e = Env::new();
    e.file("in/coisa.xyz123", "x");
    let l = e.location();
    let p = e.simulate(&l.id);
    let i = item(&p, "coisa.xyz123").id;
    assert!(e.engine.override_plan_item(&p.id, i, "../../etc").is_err());
    let p = e.engine.override_plan_item(&p.id, i, "documents.finance.invoices").unwrap();
    assert!(p.items[0].dest_path.as_ref().unwrap().contains("Faturas"));
    e.wait(&e.engine.execute_plan(&p.id).unwrap());
    assert!(e.has("in/Documentos/Finanças/Faturas/coisa.xyz123"), "{:#?}", e.tree());
    // Destino removido depois de planear.
    let d = e.engine.add_destination(&e.p("out"), "custom").unwrap();
    let r = e.rule(
        "fora",
        json!([{ "type": "condition", "field": "extension", "op": "equals", "value": "pdf" }]),
        json!([{ "type": "moveToFolder", "destinationId": d.id, "subfolder": "" }]),
    );
    e.file("in/doc.pdf", "x");
    let p = e.simulate(&l.id);
    e.engine.delete_rule(&r.id).unwrap();
    e.engine.remove_destination(&d.id).unwrap();
    assert!(e.engine.execute_plan(&p.id).unwrap_err().is("plan_expired"));
    assert!(e.has("in/doc.pdf") && !e.has("out/doc.pdf"));
}

fn interrupted(before: bool, copy: bool) -> (Env, String) {
    let e = Env::new();
    *e.platform.force_copy.lock() = copy;
    for n in 1..=3 {
        e.file(&format!("in/fatura{n}.pdf"), format!("conteudo {n}"));
    }
    let l = e.location();
    e.engine.set_faults(Faults { interrupt_before_move: before, interrupt_after_move: !before, ..Default::default() }).unwrap();
    let t = e.wait(&e.engine.organize(&l.id).unwrap());
    assert_eq!(t.state, "recoveryRequired");
    (e.restart(), t.result_id.unwrap())
}

#[test]
fn crash_before_move_recovers_to_a_clean_state() {
    for copy in [false, true] {
        let (e, s) = interrupted(true, copy);
        assert_eq!(e.engine.recovery_items().unwrap().len(), 0);
        assert!(e.ops().iter().all(|o| o.state == "cancelled"));
        assert_eq!(e.session(&s).state, "partial");
        for n in 1..=3 {
            assert_eq!(e.read(&format!("in/fatura{n}.pdf")), format!("conteudo {n}"));
        }
        assert!(!e.tree().keys().any(|k| k.contains(".partial")), "{:#?}", e.tree());
        let l = e.engine.locations().unwrap().remove(0);
        assert_eq!(e.organize(&l.id).moved, 3);
    }
}

#[test]
fn crash_after_rename_is_completed_from_the_journal_and_undoable() {
    let (e, s) = interrupted(false, false);
    let ops = e.ops();
    assert_eq!(ops.iter().filter(|o| o.state == "completed").count(), 1, "{ops:#?}");
    assert_eq!(e.session(&s).moved, 1);
    assert_eq!(e.engine.undo_session(&s).unwrap().reverted, 1);
    assert_eq!(e.tree().len(), 3);
    assert!((1..=3).all(|n| e.read(&format!("in/fatura{n}.pdf")) == format!("conteudo {n}")));
}

#[test]
fn crash_after_copy_needs_a_decision_and_finish_removes_only_the_verified_source() {
    let (e, _) = interrupted(false, true);
    let r = e.engine.recovery_items().unwrap();
    assert_eq!(r.len(), 1);
    assert!(r[0].source_exists && r[0].dest_exists && r[0].identical == Some(true) && r[0].actions.contains(&"finish".into()));
    let (src, dst) = (r[0].operation.source_path.clone(), r[0].operation.dest_path.clone());
    e.engine.resolve_recovery(&r[0].operation.id, "finish").unwrap();
    assert!(!Path::new(&src).exists() && Path::new(&dst).exists());
    assert!(e.engine.recovery_items().unwrap().is_empty());
    // Se as cópias divergirem, nada é removido.
    let (e, _) = interrupted(false, true);
    let r = e.engine.recovery_items().unwrap().remove(0);
    std::fs::write(&r.operation.dest_path, "diferente").unwrap();
    assert!(e.engine.resolve_recovery(&r.operation.id, "finish").unwrap_err().is("integrity_failed"));
    assert!(Path::new(&r.operation.source_path).exists());
    e.engine.resolve_recovery(&r.operation.id, "keepBoth").unwrap();
    assert!(Path::new(&r.operation.source_path).exists() && Path::new(&r.operation.dest_path).exists());
}

#[test]
fn simulated_permission_failure_is_reported() {
    let e = Env::new();
    e.file("in/fatura.pdf", "x");
    let l = e.location();
    e.engine.set_faults(Faults { permission_denied: true, ..Default::default() }).unwrap();
    let s = e.organize(&l.id);
    assert_eq!((s.state.as_str(), s.errors), ("failed", 1));
    assert_eq!(e.ops()[0].error.as_ref().unwrap().code, "permission_denied");
    assert!(e.has("in/fatura.pdf"));
}

#[test]
fn cancel_and_pause_stop_at_safe_points() {
    let e = Env::new();
    for n in 0..300 {
        e.file(&format!("in/fatura{n}.pdf"), n.to_string());
    }
    let l = e.location();
    let t = e.engine.organize(&l.id).unwrap();
    assert!(e.engine.organize(&l.id).unwrap_err().is("task_busy"));
    while e.engine.tasks.list()[0].stage != "moving" || e.engine.tasks.list()[0].processed == 0 {
        std::thread::yield_now();
    }
    e.engine.tasks.pause(&t).unwrap();
    while e.engine.tasks.list()[0].state != "paused" {
        std::thread::yield_now();
    }
    let n = e.engine.tasks.list()[0].processed;
    std::thread::sleep(std::time::Duration::from_millis(120));
    assert_eq!(e.engine.tasks.list()[0].processed, n);
    e.engine.tasks.cancel(&t).unwrap();
    assert_eq!(e.wait(&t).state, "cancelled");
    assert_eq!(e.tree().len(), 300);
    let ops = e.ops();
    let done = ops.iter().filter(|o| o.state == "completed").count();
    assert!(done < 300 && ops.iter().all(|o| o.state == "completed" || o.state == "cancelled"));
    assert_eq!(e.engine.undo_last().unwrap().reverted, done);
}

#[test]
fn unicode_long_and_odd_names() {
    let e = Env::new();
    let long = format!("fatura {}.pdf", "ã".repeat(120));
    let names = [long.as_str(), "fatura \"aspas\" & $(rm).pdf", "Fatura\u{301} e\u{301}.pdf", "fatura 📄.pdf", "fatura\nlinha.pdf"];
    for (i, n) in names.iter().enumerate() {
        e.file(&format!("in/{n}"), i.to_string());
    }
    let l = e.location();
    let s = e.organize(&l.id);
    assert_eq!((s.moved, s.errors), (5, 0));
    assert_eq!(e.engine.undo_last().unwrap().reverted, 5);
    assert_eq!(e.tree().len(), 5);
}
