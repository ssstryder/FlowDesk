//! Gemini: privacidade, limites, falhas e respostas hostis. Nunca contacta a rede.
mod common;
use common::*;
use flowdesk_core::errors::AppError;
use std::sync::Arc;
use std::sync::atomic::Ordering::SeqCst;

const KEY: &str = "chave-de-teste-0000000000000000";

fn setup(mock: Arc<Mock>, level: u8) -> (Env, String) {
    let mut e = Env::with(mock);
    e.engine.ai.set_key(&e.engine, KEY).unwrap();
    e.settings(|s| {
        s.ai.enabled = true;
        s.ai.privacy_level = level;
        s.ai.full_content_acknowledged = level == 3;
        s.ai.per_minute_limit = 100;
    });
    let l = e.location();
    let id = l.id;
    let _ = &mut e;
    (e, id)
}

#[test]
fn off_by_default_and_without_key() {
    let e = Env::new();
    e.file("in/coisa.xyz123", "x");
    let l = e.location();
    e.simulate(&l.id);
    assert!(e.mock.sent.lock().is_empty());
    e.settings(|s| s.ai.enabled = true);
    e.simulate(&l.id);
    assert!(e.mock.sent.lock().is_empty(), "sem chave não há pedidos");
}

#[test]
fn suggestions_are_used_cached_and_only_for_uncertain_files() {
    let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.93)), 1);
    e.file("in/coisa.xyz123", "conteudo privado do ficheiro");
    e.file("in/fatura.pdf", "x");
    let p = e.simulate(&l);
    let i = item(&p, "coisa.xyz123");
    assert_eq!((i.category_id.as_deref(), i.source.as_deref()), (Some("documents.work"), Some("ai")));
    assert_eq!((p.ai_requests, e.mock.sent.lock().len()), (1, 1));
    let sent = e.mock.text();
    for bad in ["fatura", "conteudo privado", KEY, e.root.to_str().unwrap()] {
        assert!(!sent.contains(bad), "enviou {bad}");
    }
    e.simulate(&l);
    assert_eq!(e.mock.sent.lock().len(), 1, "a segunda análise usa a cache");
}

#[test]
fn privacy_levels_and_exclusions() {
    let text = "Texto invulgar abracadabra contacto ana@exemplo.pt";
    let run = |level, f: &dyn Fn(&Env, &str)| {
        let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.9)), level);
        e.file("in/nota.txt", text);
        f(&e, &l);
        e.simulate(&l);
        e.mock.text()
    };
    assert_eq!(run(0, &|_, _| {}), "");
    assert!(!run(1, &|_, _| {}).contains("abracadabra"));
    let two = run(2, &|_, _| {});
    assert!(two.contains("abracadabra") && !two.contains("ana@exemplo.pt"));
    assert!(run(3, &|_, _| {}).contains("ana@exemplo.pt"));
    assert_eq!(
        run(2, &|e, l| {
            e.configure(l, |s| s.ai_allowed = false);
        }),
        ""
    );
    assert_eq!(run(2, &|e, _| e.settings(|s| s.ai.excluded_extensions = vec![".TXT".into()])), "");
    assert_eq!(run(2, &|e, _| e.settings(|s| s.ai.excluded_categories = vec!["documents".into()])), "");
}

#[test]
fn secrets_never_leave_the_mac() {
    for secret in ["password: hunter2", "IBAN PT50 0002 0123 1234 5678 9015 4", "4111 1111 1111 1111", "-----BEGIN PRIVATE KEY-----"] {
        let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.9)), 3);
        e.file("in/nota.txt", format!("abracadabra {secret}"));
        e.simulate(&l);
        let t = e.mock.text();
        assert!(!t.is_empty() && !t.contains("abracadabra") && !t.contains(secret), "{secret}");
    }
}

#[test]
fn hostile_or_broken_answers_fall_back_to_local() {
    let hostile: Vec<(&str, Reply)> = vec![
        ("caminho", Box::new(|b| answer(b, "../../../etc", 1.0))),
        ("categoria inventada", Box::new(|b| answer(b, "inventada", 1.0))),
        ("confiança absurda", Box::new(|b| answer(b, "documents.work", 99.0))),
        ("id alheio", Box::new(|_| reply_text(r#"[{"file_id":"zz","category":"documents.work","confidence":1,"reason":""}]"#))),
        ("não é JSON", Box::new(|_| reply_text("rm -rf ~"))),
        ("corpo inválido", Box::new(|_| Ok((200, "<html>".into())))),
        ("vazio", Box::new(|_| Ok((200, "{}".into())))),
        ("chave inválida", Box::new(|_| Ok((403, "{}".into())))),
        ("modelo inexistente", Box::new(|_| Ok((404, "{}".into())))),
        ("sem rede", Box::new(|_| Err(AppError::code("ai_offline")))),
    ];
    for (name, r) in hostile {
        let (e, l) = setup(Mock::new(|_| unreachable!()), 1);
        *e.mock.reply.lock() = r;
        e.file("in/coisa.xyz123", "x");
        let s = e.organize(&l);
        assert_eq!((s.moved, s.errors), (1, 0), "{name}");
        assert!(e.has("in/Por organizar/coisa.xyz123"), "{name}: {:#?}", e.tree());
    }
}

#[test]
fn retries_then_respects_rate_limit() {
    let (e, l) = setup(Mock::new(|_| Ok((429, r#"{"error":{"status":"RESOURCE_EXHAUSTED"}}"#.into()))), 1);
    e.file("in/coisa.xyz123", "x");
    e.simulate(&l);
    assert_eq!(e.mock.sent.lock().len(), 3, "um pedido e duas repetições");
    e.simulate(&l);
    assert_eq!(e.mock.sent.lock().len(), 3, "em pausa até a quota recuperar");
    assert_eq!(e.engine.ai.status(&e.engine).unwrap().state, "limited");
}

#[test]
fn daily_limit_and_circuit_breaker() {
    let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.9)), 1);
    e.settings(|s| {
        s.ai.daily_limit = 1;
        s.ai.max_files_per_request = 1;
    });
    e.file("in/a.xyz123", "x");
    e.file("in/b.xyz123", "y");
    e.simulate(&l);
    assert_eq!(e.mock.sent.lock().len(), 1);
    let (e, l) = setup(Mock::new(|_| Err(AppError::code("ai_offline"))), 1);
    e.file("in/a.xyz123", "x");
    for _ in 0..6 {
        e.simulate(&l);
    }
    assert_eq!(e.mock.sent.lock().len(), 4, "o disjuntor abre à quarta falha");
    assert_eq!(e.engine.ai.status(&e.engine).unwrap().state, "circuitOpen");
}

#[test]
fn permission_change_mid_run_stops_sending() {
    let (e, l) = setup(Mock::new(|_| unreachable!()), 2);
    e.settings(|s| s.ai.max_files_per_request = 1);
    for n in 0..4 {
        e.file(&format!("in/{n}.xyz123"), n.to_string());
    }
    let engine = Arc::downgrade(&e.engine);
    *e.mock.reply.lock() = Box::new(move |b| {
        let g = engine.upgrade().unwrap();
        let mut s = g.settings();
        s.ai.enabled = false;
        g.update_settings(s).unwrap();
        answer(b, "documents.work", 0.9)
    });
    e.simulate(&l);
    assert_eq!(e.mock.sent.lock().len(), 1);
}

#[test]
fn key_is_never_persisted_outside_the_secret_store() {
    let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.9)), 1);
    e.file("in/a.xyz123", "x");
    e.organize(&l);
    e.engine.backup_now("manual").unwrap();
    let mut stack = vec![e.p("data"), e.p("logs")];
    while let Some(d) = stack.pop() {
        for f in std::fs::read_dir(d).unwrap().flatten() {
            if f.path().is_dir() {
                stack.push(f.path());
            } else {
                let b = std::fs::read(f.path()).unwrap();
                assert!(!b.windows(KEY.len()).any(|w| w == KEY.as_bytes()), "{:?}", f.path());
            }
        }
    }
    let ev = format!("{:?}", e.sink.0.lock());
    assert!(!ev.contains(KEY));
    let x = String::from_utf8(e.engine.export_config().unwrap()).unwrap() + &String::from_utf8(e.engine.diagnostics_export("0").unwrap()).unwrap();
    assert!(!x.contains(KEY));
    e.engine.ai.delete_key(&e.engine).unwrap();
    assert!(!e.engine.ai.status(&e.engine).unwrap().has_key);
}

#[test]
fn suggestions_respect_protected_categories() {
    let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.93)), 1);
    e.file("in/coisa.xyz123", "x");
    let mut p = e.engine.profiles().unwrap().remove(0);
    (p.id, p.name, p.builtin, p.protected_categories) = (String::new(), "Meu".into(), false, vec!["documents".into()]);
    let p = e.engine.save_profile(p).unwrap();
    e.configure(&l, |s| s.profile_id = p.id);
    let plan = e.simulate(&l);
    let i = item(&plan, "coisa.xyz123");
    assert_eq!((i.status.as_str(), i.reason.code.as_str()), ("protected", "profile"));
    assert_eq!(e.organize(&l).moved, 0);
}

#[test]
fn the_key_is_only_read_when_gemini_is_used_and_only_once() {
    let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.93)), 1);
    let e = e.restart();
    let reads = || e.platform.secrets.1.load(SeqCst);
    let before = reads();
    // O que a app pede ao abrir, tudo ao mesmo tempo.
    std::thread::scope(|s| {
        for _ in 0..5 {
            s.spawn(|| {
                assert!(e.engine.ai.status(&e.engine).unwrap().has_key);
                e.engine.dashboard().unwrap();
            });
        }
    });
    e.simulate(&l);
    assert_eq!(reads(), before, "sem nada para enviar, não se lê a chave");
    std::thread::scope(|s| {
        for _ in 0..5 {
            s.spawn(|| e.engine.ai.models(&e.engine).ok());
        }
    });
    e.file("in/coisa.xyz123", "x");
    assert_eq!(e.simulate(&l).ai_requests, 1);
    assert_eq!(reads(), before + 1);
}

#[test]
fn refusing_keychain_access_does_not_stop_the_simulation() {
    let (e, l) = setup(Mock::new(|b| answer(b, "documents.work", 0.93)), 1);
    let e = e.restart();
    e.platform.secrets.2.store(true, SeqCst);
    e.file("in/coisa.xyz123", "x");
    e.file("in/a.mp3", "a");
    let before = e.platform.secrets.1.load(SeqCst);
    let p = e.simulate(&l);
    assert_eq!(item(&p, "a.mp3").status, "move");
    assert!(e.mock.sent.lock().is_empty());
    assert_eq!(e.platform.secrets.1.load(SeqCst), before + 1, "um só pedido por simulação");
    let st = e.engine.ai.status(&e.engine).unwrap();
    assert!((st.state.as_str(), st.today) == ("error", 0) && st.last_error.unwrap().is("keychain_error"));
}
