//! Declara os comandos da aplicação para que cada janela só possa chamar os que a sua capability permite.
fn main() {
    println!("cargo:rerun-if-changed=src/commands.rs");
    let src = std::fs::read_to_string("src/commands.rs").expect("commands.rs");
    let names: Vec<&'static str> = src
        .split("#[tauri::command(async)]\npub fn ")
        .skip(1)
        .filter_map(|s| s.split('(').next())
        .map(|s| &*Box::leak(s.to_string().into_boxed_str()))
        .collect();
    let manifest = tauri_build::AppManifest::new().commands(Box::leak(names.into_boxed_slice()));
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(manifest)).expect("tauri-build");
}
