//! Mede tempos de análise e movimentação com ficheiros sintéticos numa pasta temporária.
use flowdesk_core::{engine::*, platform};
use std::{sync::Arc, time::*};
fn main() {
    let n: usize = std::env::args().nth(1).and_then(|s| s.parse().ok()).unwrap_or(1000);
    let t = tempfile::tempdir().unwrap();
    let root = std::fs::canonicalize(t.path()).unwrap();
    std::fs::create_dir(root.join("in")).unwrap();
    for i in 0..n {
        let ext = ["pdf", "jpg", "txt", "mp3", "zip"][i % 5];
        let f = std::fs::File::create(root.join(format!("in/ficheiro {i}.{ext}"))).unwrap();
        f.set_modified(SystemTime::now() - Duration::from_secs(9000)).unwrap();
    }
    let p = platform::current();
    let s = Instant::now();
    for i in 0..20 {
        p.in_use(&root.join(format!("in/ficheiro {}.pdf", i * 5)));
    }
    println!("in_use: {:?} por ficheiro", s.elapsed() / 20);
    let e = Engine::new(EngineConfig { data_dir: root.join("d"), log_dir: root.join("l"), dev_mode: true, platform: p, sink: Arc::new(NullSink), transport: None }).unwrap();
    let l = e.add_location(&root.join("in"), "custom").unwrap();
    let run = |name: &str, id: String, s: Instant| {
        while e.tasks.active() > 0 {
            std::thread::sleep(Duration::from_millis(5));
        }
        println!("{name}: {:?} {}", s.elapsed(), e.tasks.list().iter().find(|t| t.id == id).unwrap().state);
    };
    let s = Instant::now();
    run("simular", e.simulate(&l.id).unwrap(), s);
    let s = Instant::now();
    run("organizar", e.organize(&l.id).unwrap(), s);
    let s = Instant::now();
    run("indexar", e.index_locations().unwrap(), s);
    let s = Instant::now();
    println!("undo: {} em {:?}", e.undo_last().unwrap().reverted, s.elapsed());
}
