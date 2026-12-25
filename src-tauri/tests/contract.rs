//! O contrato IPC tem três faces: src/services/api.ts, src/commands.rs e as capabilities. Têm de coincidir.
use std::collections::BTreeSet;

fn between(s: &str, start: &str, end: char) -> BTreeSet<String> {
    s.split(start).skip(1).filter_map(|x| x.split(end).next()).map(String::from).collect()
}
#[test]
fn frontend_commands_and_capabilities_match() {
    let rust = between(include_str!("../src/commands.rs"), "#[tauri::command(async)]\npub fn ", '(');
    let ts: BTreeSet<String> =
        include_str!("../../src/services/api.ts").split("=> call<").skip(1).filter_map(|x| x.split(">(\"").nth(1)?.split('"').next()).map(String::from).collect();
    assert_eq!(rust, ts);
    let registered: BTreeSet<String> = between(include_str!("../src/lib.rs"), "commands::", ',');
    assert_eq!(rust, registered);
    let caps: Vec<serde_json::Value> =
        [include_str!("../capabilities/main.json"), include_str!("../capabilities/tray.json")].iter().map(|c| serde_json::from_str(c).unwrap()).collect();
    let all: BTreeSet<String> =
        caps.iter().flat_map(|c| c["permissions"].as_array().unwrap()).filter_map(|p| p.as_str()?.strip_prefix("allow-")).map(|p| p.replace('-', "_")).collect();
    assert_eq!(rust, all);
    // Só permissões do sistema estritamente necessárias.
    let core: BTreeSet<&str> = caps.iter().flat_map(|c| c["permissions"].as_array().unwrap()).filter_map(|p| p.as_str()).filter(|p| p.contains(':')).collect();
    assert_eq!(core, BTreeSet::from(["core:event:allow-listen", "core:event:allow-unlisten", "core:window:allow-internal-toggle-maximize", "core:window:allow-start-dragging"]));
}
