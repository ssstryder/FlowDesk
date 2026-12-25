//! Gera um ficheiro TypeScript com respostas reais do motor; `tsc` confirma que respeitam `src/types/ipc.ts`.
//! Usa apenas uma pasta temporária e o modo de desenvolvimento (Gemini simulada).
use flowdesk_core::{domain::*, engine::*, platform};
use serde::Serialize;
use std::{sync::Arc, time::Duration};

fn put(ty: &str, v: impl Serialize) {
    println!("check<{ty}>({});", serde_json::to_string_pretty(&v).unwrap());
}
fn main() {
    let t = tempfile::tempdir().unwrap();
    let root = std::fs::canonicalize(t.path()).unwrap();
    let e =
        Engine::new(EngineConfig { data_dir: root.join("d"), log_dir: root.join("l"), dev_mode: true, platform: platform::current(), sink: Arc::new(NullSink), transport: None })
            .unwrap();
    let wait = |id: String| {
        while e.tasks.active() > 0 {
            std::thread::sleep(Duration::from_millis(5));
        }
        e.tasks.list().into_iter().find(|t| t.id == id).unwrap()
    };
    println!("// Gerado por `npm run contract`; não editar.\nimport type * as T from \"../src/types/ipc\";\nconst check = <X>(_: X) => {{}};");
    put("T.Settings", e.settings());
    let l = e.dev_sandbox().unwrap();
    std::fs::copy(format!("{}/IMG_2041.jpg", l.path), format!("{}/copia.jpg", l.path)).unwrap();
    let out = root.join("saida");
    std::fs::create_dir(&out).unwrap();
    let d = e.add_destination(&out, "custom").unwrap();
    let r: RuleInput = serde_json::from_value(serde_json::json!({ "id": null, "name": "r", "description": "", "enabled": true, "locationIds": [l.id], "match": "all",
        "conditions": [{ "type": "group", "match": "any", "conditions": [{ "type": "condition", "field": "name", "op": "contains", "value": "notas" }] }],
        "actions": [{ "type": "moveToFolder", "destinationId": d.id, "subfolder": "a" }, { "type": "groupByDate", "by": "year" }] }))
    .unwrap();
    put("T.RuleTestResult", e.test_rule(r.clone()).unwrap());
    e.save_rule(r).unwrap();
    put("T.Rule[]", e.rules().unwrap());
    put("T.RuleConflict[]", e.rule_conflicts().unwrap());
    put("T.AuthorizedDestination[]", e.destinations().unwrap());
    put("T.ProtectionProfile[]", e.profiles().unwrap());
    put("T.StandardLocation[]", e.standard_locations().unwrap().into_iter().map(|s| StandardLocation { path: String::new(), ..s }).collect::<Vec<_>>());
    let sim = wait(e.simulate(&l.id).unwrap());
    put("T.Plan", e.plan(sim.result_id.as_ref().unwrap()).unwrap());
    put("T.Task", &sim);
    wait(e.find_duplicates().unwrap());
    put("T.DuplicateSummary", e.duplicate_summary().unwrap());
    put("T.Page<T.DuplicateGroup>", e.duplicate_groups(0, 5).unwrap());
    std::fs::write(format!("{}/maquete.zip", l.path), vec![1u8; 3000]).unwrap();
    std::fs::write(format!("{}/maquete v2.zip", l.path), vec![2u8; 2900]).unwrap();
    wait(e.find_similar().unwrap());
    put("T.SimilarSummary", e.similar_summary().unwrap());
    put("T.Page<T.SimilarGroup>", e.similar_groups(0, 5).unwrap());
    wait(e.scan_space_at(std::path::Path::new(&l.path)).unwrap());
    let space = e.space_overview().unwrap().unwrap();
    put("T.SpaceOverview | null", &space);
    put("T.SpaceLevel", e.space_level(&space.scan_id, 0).unwrap());
    put(
        "T.SpaceTrashOutcome",
        flowdesk_core::space::SpaceTrashOutcome {
            moved: 1,
            size: 2,
            failed: vec![flowdesk_core::space::SpaceFailure { name: "x".into(), error: flowdesk_core::errors::AppError::code("file_changed") }],
        },
    );
    put("T.BackupFolder", e.backup_folder());
    let f = e.files(&FileFilter { limit: 20, ..Default::default() }).unwrap();
    put("T.Page<T.FileEntry>", &f);
    for name in ["notas soltas.txt", "backup-site.zip", "dados.xyz123"] {
        put("T.Preview", e.preview(&format!("{}/{name}", l.path)).unwrap());
    }
    e.set_faults(Faults { interrupt_after_move: true, ..Default::default() }).unwrap();
    put("T.DevFaults", e.faults());
    e.set_faults(Faults::default()).unwrap();
    wait(e.organize(&l.id).unwrap());
    put("T.Location[]", e.locations().unwrap());
    put("T.Page<T.Session>", e.sessions(0, 5).unwrap());
    put("T.Page<T.Operation>", e.operations(&OperationFilter { limit: 50, ..Default::default() }).unwrap());
    put("T.Dashboard", e.dashboard().unwrap());
    put("T.StorageOverview", e.storage().unwrap());
    put("T.StorageNode[]", e.storage_children(None).unwrap());
    put("T.SearchHit[]", e.search("fatura", 10).unwrap());
    put("T.Category[]", e.categories().unwrap().into_iter().take(6).collect::<Vec<_>>());
    put("T.ExtensionInfo[]", e.extensions().unwrap().into_iter().take(4).collect::<Vec<_>>());
    put("T.Report", e.create_report("2000-01-01T00:00:00Z", "2100-01-01T00:00:00Z").unwrap());
    let u = e.undo_last().unwrap();
    put("T.UndoOutcome", &u);
    put("T.UndoOutcome", UndoOutcome { skipped: vec![UndoSkip { operation_id: "x".into(), name: "x".into(), error: flowdesk_core::errors::AppError::code("file_changed") }], ..u });
    put("T.Page<T.Notification> & { unread: number }", e.list_notifications(0, 5).unwrap());
    put("T.BackupInfo", e.backup_now("manual").unwrap());
    put("T.ImportPreview", e.preview_import(&e.export_config().unwrap()).unwrap());
    let mut diag = e.diagnostics("0").unwrap();
    diag.recent_errors = vec![LogLine { timestamp: now(), level: "ERROR".into(), target: "t".into(), message: "m".into() }];
    put("T.Diagnostics", diag);
    put("T.RecoveryItem[]", e.recovery_items().unwrap());
}
