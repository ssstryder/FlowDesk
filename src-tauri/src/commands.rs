//! Comandos IPC. Cada um faz uma só operação e valida os argumentos no núcleo.
//! Não existe nenhum comando genérico para ler, escrever, executar ou abrir endereços arbitrários.
use crate::{shell, windows, windows::MAIN};
use flowdesk_core::ai::{AiModel, AiService, AiStatus, AiUsageDay};
use flowdesk_core::archives::ArchiveInfo;
use flowdesk_core::backup::{BackupFolder, BackupInfo, ImportPreview};
use flowdesk_core::config::Settings;
use flowdesk_core::dashboard::{Dashboard, WidgetLayout};
use flowdesk_core::diagnostics::{self, Diagnostics};
use flowdesk_core::domain::*;
use flowdesk_core::duplicates::{DuplicateGroup, DuplicateSummary};
use flowdesk_core::engine::Engine;
use flowdesk_core::errors::{AppError, Result, err};
use flowdesk_core::preview::Preview;
use flowdesk_core::reports::{Report, write_file};
use flowdesk_core::similar::{SimilarGroup, SimilarSummary};
use flowdesk_core::space::{SpaceLevel, SpaceOverview, SpaceTrashOutcome};
use flowdesk_core::storage::{StorageNode, StorageOverview};
use flowdesk_core::tasks::Task;
use serde_json::{Value, json};
use std::path::PathBuf;
use std::sync::Arc;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_autostart::ManagerExt;
use tauri_plugin_dialog::{DialogExt, FileDialogBuilder, MessageDialogButtons, MessageDialogKind};

type E<'a> = State<'a, Arc<Engine>>;
const MAX_IMPORT: u64 = 32 << 20;

fn version(app: &AppHandle) -> String {
    app.package_info().version.to_string()
}
/// Os diálogos ficam presos à janela principal; soltos, o macOS mostra-os fora da aplicação e podem passar despercebidos.
fn file_dialog(app: &AppHandle) -> FileDialogBuilder<tauri::Wry> {
    let d = app.dialog().file();
    match app.get_webview_window(MAIN) {
        Some(w) => d.set_parent(&w),
        None => d,
    }
}
fn pick_folder(app: &AppHandle) -> Option<PathBuf> {
    file_dialog(app).blocking_pick_folder()?.into_path().ok()
}
/// Guarda dados num ficheiro escolhido num diálogo nativo. `false` se o utilizador cancelar.
fn save(app: &AppHandle, name: &str, ext: &str, data: &[u8]) -> Result<bool> {
    let picked = file_dialog(app).set_file_name(format!("{name}.{ext}")).add_filter(ext.to_uppercase(), &[ext]).blocking_save_file();
    match picked.and_then(|p| p.into_path().ok()) {
        Some(p) => write_file(&p, data).map(|()| true),
        None => Ok(false),
    }
}
fn open_json(app: &AppHandle) -> Result<Option<Vec<u8>>> {
    let Some(p) = file_dialog(app).add_filter("JSON", &["json"]).blocking_pick_file().and_then(|p| p.into_path().ok()) else { return Ok(None) };
    if std::fs::metadata(&p)?.len() > MAX_IMPORT {
        return err("import_invalid", "ficheiro demasiado grande");
    }
    Ok(Some(std::fs::read(p)?))
}
/// Confirmação nativa, que nada na interface web consegue dar pelo utilizador.
fn confirm(app: &AppHandle, title: &str, body: &str, ok: &str, cancel: &str) -> bool {
    // Sem a janela à vista não há onde pedir a confirmação.
    let Some(w) = app.get_webview_window(MAIN) else { return false };
    let ask = app.dialog().message(body).title(title).kind(MessageDialogKind::Warning).buttons(MessageDialogButtons::OkCancelCustom(ok.into(), cancel.into()));
    ask.parent(&w).blocking_show()
}
fn stamp() -> String {
    local_day(&now())
}

#[tauri::command(async)]
pub fn bootstrap(app: AppHandle, e: E) -> Result<Value> {
    Ok(json!({
        "settings": e.settings(), "version": version(&app), "os": e.platform.os_version(), "arch": std::env::consts::ARCH, "systemLocale": e.platform.locale(), "devMode": e.dev_mode,
        "autostart": app.autolaunch().is_enabled().unwrap_or(false), "monitoringPaused": e.monitoring_paused(),
    }))
}
#[tauri::command(async)]
pub fn update_settings(app: AppHandle, e: E, settings: Settings) -> Result<Settings> {
    let s = e.update_settings_confirmed(settings, |[title, body, ok, cancel]| confirm(&app, title, body, ok, cancel))?;
    diagnostics::set_level(&s.data.log_level);
    windows::apply_theme(&app, &s);
    Ok(s)
}
#[tauri::command(async)]
pub fn set_autostart(app: AppHandle, enabled: bool) -> Result<bool> {
    let m = app.autolaunch();
    let r = if enabled { m.enable() } else { m.disable() };
    let is = m.is_enabled().unwrap_or(false);
    match r {
        Err(x) if is != enabled => err("autostart_failed", x),
        _ => Ok(is),
    }
}
#[tauri::command(async)]
pub fn dashboard(e: E) -> Result<Dashboard> {
    e.dashboard()
}
#[tauri::command(async)]
pub fn get_layout(e: E) -> Result<Option<Vec<WidgetLayout>>> {
    e.db.get_setting("dashboard_layout")
}
#[tauri::command(async)]
pub fn save_layout(e: E, layout: Option<Vec<WidgetLayout>>) -> Result<()> {
    if layout.as_ref().is_some_and(|l| l.len() > 100 || l.iter().any(|w| w.id.len() > 60 || !["s", "m", "l"].contains(&w.size.as_str()))) {
        return err("invalid_input", "disposição do dashboard");
    }
    e.db.set_setting("dashboard_layout", &layout)
}

#[tauri::command(async)]
pub fn list_locations(e: E) -> Result<Vec<Location>> {
    e.locations()
}
#[tauri::command(async)]
pub fn standard_locations(e: E) -> Result<Vec<StandardLocation>> {
    e.standard_locations()
}
#[tauri::command(async)]
pub fn add_standard_location(e: E, kind: String) -> Result<Location> {
    e.add_standard_location(&kind)
}
#[tauri::command(async)]
pub fn pick_location(app: AppHandle, e: E) -> Result<Option<Location>> {
    pick_folder(&app).map(|p| e.add_location(&p, "custom")).transpose()
}
#[tauri::command(async)]
pub fn add_dropped_location(e: E, token: String, index: usize) -> Result<Location> {
    e.add_dropped_location(&token, index)
}
#[tauri::command(async)]
pub fn update_location(e: E, id: String, patch: LocationPatch) -> Result<Location> {
    e.update_location(&id, patch)
}
#[tauri::command(async)]
pub fn remove_location(e: E, id: String) -> Result<()> {
    e.remove_location(&id)
}
#[tauri::command(async)]
pub fn list_destinations(e: E) -> Result<Vec<Destination>> {
    e.destinations()
}
#[tauri::command(async)]
pub fn pick_destination(app: AppHandle, e: E) -> Result<Option<Destination>> {
    pick_folder(&app).map(|p| e.add_destination(&p, "custom")).transpose()
}
#[tauri::command(async)]
pub fn authorize_system_destination(e: E, kind: String) -> Result<Destination> {
    e.authorize_system_destination(&kind)
}
#[tauri::command(async)]
pub fn remove_destination(e: E, id: String) -> Result<()> {
    e.remove_destination(&id)
}
#[tauri::command(async)]
pub fn open_privacy_settings(e: E) -> Result<()> {
    e.platform.open_privacy_settings()
}

#[tauri::command(async)]
pub fn list_profiles(e: E) -> Result<Vec<Profile>> {
    e.profiles()
}
#[tauri::command(async)]
pub fn save_profile(e: E, profile: Profile) -> Result<Profile> {
    e.save_profile(profile)
}
#[tauri::command(async)]
pub fn delete_profile(e: E, id: String) -> Result<()> {
    e.delete_profile(&id)
}
#[tauri::command(async)]
pub fn list_categories(e: E) -> Result<Vec<Category>> {
    e.categories()
}
#[tauri::command(async)]
pub fn save_category(e: E, input: CategoryInput) -> Result<Category> {
    e.save_category(input)
}
#[tauri::command(async)]
pub fn delete_category(e: E, id: String) -> Result<()> {
    e.delete_category(&id)
}
#[tauri::command(async)]
pub fn list_extensions(e: E) -> Result<Vec<ExtensionInfo>> {
    e.extensions()
}
#[tauri::command(async)]
pub fn save_extension(e: E, input: ExtensionInput) -> Result<()> {
    e.save_extension(input)
}
#[tauri::command(async)]
pub fn reset_extension(e: E, extension: Option<String>) -> Result<()> {
    e.reset_extension(extension.as_deref())
}

#[tauri::command(async)]
pub fn list_rules(e: E) -> Result<Vec<Rule>> {
    e.rules()
}
#[tauri::command(async)]
pub fn save_rule(e: E, input: RuleInput) -> Result<Rule> {
    e.save_rule(input)
}
#[tauri::command(async)]
pub fn duplicate_rule(e: E, id: String) -> Result<Rule> {
    e.duplicate_rule(&id)
}
#[tauri::command(async)]
pub fn delete_rule(e: E, id: String) -> Result<()> {
    e.delete_rule(&id)
}
#[tauri::command(async)]
pub fn reorder_rules(e: E, ids: Vec<String>) -> Result<()> {
    e.reorder_rules(&ids)
}
#[tauri::command(async)]
pub fn test_rule(e: E, input: RuleInput) -> Result<RuleTestResult> {
    e.test_rule(input)
}
#[tauri::command(async)]
pub fn rule_conflicts(e: E) -> Result<Vec<RuleConflict>> {
    e.rule_conflicts()
}
#[tauri::command(async)]
pub fn export_rules(app: AppHandle, e: E) -> Result<bool> {
    save(&app, &format!("FlowDesk-regras-{}", stamp()), "json", &e.rules_json()?)
}
#[tauri::command(async)]
pub fn import_rules(app: AppHandle, e: E) -> Result<Option<usize>> {
    open_json(&app)?.map(|d| e.import_rules_json(&d)).transpose()
}

#[tauri::command(async)]
pub fn organize_location(e: E, location_id: String) -> Result<String> {
    e.organize(&location_id)
}
#[tauri::command(async)]
pub fn simulate_location(e: E, location_id: String) -> Result<String> {
    e.simulate(&location_id)
}
#[tauri::command(async)]
pub fn get_plan(e: E, id: String) -> Result<Plan> {
    e.plan(&id)
}
#[tauri::command(async)]
pub fn execute_plan(e: E, id: String) -> Result<String> {
    e.execute_plan(&id)
}
#[tauri::command(async)]
pub fn override_plan_item(e: E, plan_id: String, item_id: u64, category_id: String) -> Result<Plan> {
    e.override_plan_item(&plan_id, item_id, &category_id)
}
#[tauri::command(async)]
pub fn reanalyze_unknown(e: E, location_id: String) -> Result<String> {
    e.reanalyze_unknown(&location_id)
}
#[tauri::command(async)]
pub fn index_locations(e: E) -> Result<String> {
    e.index_locations()
}
#[tauri::command(async)]
pub fn find_duplicates(e: E) -> Result<String> {
    e.find_duplicates()
}
#[tauri::command(async)]
pub fn find_similar(e: E) -> Result<String> {
    e.find_similar()
}
#[tauri::command(async)]
pub fn scan_space(e: E, target: String) -> Result<String> {
    e.scan_space(&target)
}
#[tauri::command(async)]
pub fn pick_space_folder(app: AppHandle, e: E) -> Result<Option<String>> {
    pick_folder(&app).map(|p| e.scan_space_at(&p)).transpose()
}
#[tauri::command(async)]
pub fn list_tasks(e: E) -> Result<Vec<Task>> {
    Ok(e.tasks.list())
}
#[tauri::command(async)]
pub fn pause_task(e: E, id: String) -> Result<()> {
    e.tasks.pause(&id)
}
#[tauri::command(async)]
pub fn resume_task(e: E, id: String) -> Result<()> {
    e.tasks.resume(&id)
}
#[tauri::command(async)]
pub fn cancel_task(e: E, id: String) -> Result<()> {
    e.tasks.cancel(&id)
}
#[tauri::command(async)]
pub fn set_monitoring_paused(e: E, paused: bool) -> Result<()> {
    e.set_monitoring_paused(paused)
}

#[tauri::command(async)]
pub fn list_sessions(e: E, offset: i64, limit: i64) -> Result<Page<Session>> {
    e.sessions(offset, limit)
}
#[tauri::command(async)]
pub fn list_operations(e: E, filter: OperationFilter) -> Result<Page<Operation>> {
    e.operations(&filter)
}
#[tauri::command(async)]
pub fn undo_session(e: E, id: String) -> Result<UndoOutcome> {
    e.undo_session(&id)
}
#[tauri::command(async)]
pub fn undo_last(e: E) -> Result<UndoOutcome> {
    e.undo_last()
}
#[tauri::command(async)]
pub fn undo_operation(e: E, id: String) -> Result<UndoOutcome> {
    e.undo_operation(&id)
}
#[tauri::command(async)]
pub fn export_history(app: AppHandle, e: E, format: String) -> Result<bool> {
    let ext = if format == "json" { "json" } else { "csv" };
    save(&app, &format!("FlowDesk-historico-{}", stamp()), ext, &e.render_history(ext)?)
}
#[tauri::command(async)]
pub fn recovery_items(e: E) -> Result<Vec<RecoveryItem>> {
    e.recovery_items()
}
#[tauri::command(async)]
pub fn resolve_recovery(e: E, operation_id: String, action: String) -> Result<()> {
    e.resolve_recovery(&operation_id, &action)
}

#[tauri::command(async)]
pub fn list_files(e: E, filter: FileFilter) -> Result<Page<FileEntry>> {
    e.files(&filter)
}
#[tauri::command(async)]
pub fn storage_overview(e: E) -> Result<StorageOverview> {
    e.storage()
}
#[tauri::command(async)]
pub fn storage_children(e: E, path: Option<String>) -> Result<Vec<StorageNode>> {
    e.storage_children(path.as_deref())
}
#[tauri::command(async)]
pub fn duplicate_summary(e: E) -> Result<DuplicateSummary> {
    e.duplicate_summary()
}
#[tauri::command(async)]
pub fn similar_summary(e: E) -> Result<SimilarSummary> {
    e.similar_summary()
}
#[tauri::command(async)]
pub fn similar_groups(e: E, offset: i64, limit: i64) -> Result<Page<SimilarGroup>> {
    e.similar_groups(offset, limit)
}
#[tauri::command(async)]
pub fn space_overview(e: E) -> Result<Option<SpaceOverview>> {
    e.space_overview()
}
#[tauri::command(async)]
pub fn space_level(e: E, scan_id: String, id: u32) -> Result<SpaceLevel> {
    e.space_level(&scan_id, id)
}
#[tauri::command(async)]
pub fn space_reveal(e: E, scan_id: String, id: u32) -> Result<()> {
    e.space_reveal(&scan_id, id)
}
/// A confirmação é um diálogo nativo: nada na interface web consegue enviar ficheiros para o Lixo sem o utilizador.
#[tauri::command(async)]
pub fn space_trash(app: AppHandle, e: E, scan_id: String, ids: Vec<u32>) -> Result<Option<SpaceTrashOutcome>> {
    let (title, body, ok, cancel) = e.space_trash_prompt(&scan_id, &ids)?;
    confirm(&app, &title, &body, &ok, &cancel).then(|| e.space_trash(&scan_id, &ids)).transpose()
}
#[tauri::command(async)]
pub fn duplicate_groups(e: E, offset: i64, limit: i64) -> Result<Page<DuplicateGroup>> {
    e.duplicate_groups(offset, limit)
}
#[tauri::command(async)]
pub fn open_file(e: E, path: String) -> Result<()> {
    e.open_file(&path)
}
#[tauri::command(async)]
pub fn reveal_file(e: E, path: String) -> Result<()> {
    e.reveal_file(&path)
}
#[tauri::command(async)]
pub fn quick_look(e: E, path: String) -> Result<()> {
    e.quick_look(&path)
}
#[tauri::command(async)]
pub fn preview_file(e: E, path: String) -> Result<Preview> {
    e.preview(&path)
}
#[tauri::command(async)]
pub fn exclude_file(e: E, path: String) -> Result<()> {
    e.exclude_file(&path)
}
#[tauri::command(async)]
pub fn archive_info(e: E, path: String) -> Result<ArchiveInfo> {
    e.archive_info(&path)
}
#[tauri::command(async)]
pub fn extract_archive(e: E, path: String) -> Result<String> {
    e.extract_archive(&path)
}
#[tauri::command(async)]
pub fn search(e: E, query: String, limit: usize) -> Result<Vec<Value>> {
    e.search(&query, limit)
}
#[tauri::command(async)]
pub fn search_history(e: E) -> Result<Vec<String>> {
    e.search_history()
}
#[tauri::command(async)]
pub fn clear_search_history(e: E) -> Result<()> {
    e.clear_search_history()
}

#[tauri::command(async)]
pub fn list_notifications(e: E, offset: i64, limit: i64) -> Result<Value> {
    e.list_notifications(offset, limit)
}
#[tauri::command(async)]
pub fn mark_notifications_read(e: E, ids: Option<Vec<String>>) -> Result<()> {
    e.mark_read(ids)
}
#[tauri::command(async)]
pub fn clear_notifications(e: E) -> Result<()> {
    e.clear_notifications()
}

#[tauri::command(async)]
pub fn ai_status(e: E) -> Result<AiStatus> {
    e.ai.status(&e)
}
#[tauri::command(async)]
pub fn ai_usage(e: E, days: i64) -> Result<Vec<AiUsageDay>> {
    AiService::usage(&e, days)
}
#[tauri::command(async)]
pub fn set_ai_key(e: E, key: String) -> Result<()> {
    e.ai.set_key(&e, &key)
}
#[tauri::command(async)]
pub fn delete_ai_key(e: E) -> Result<()> {
    e.ai.delete_key(&e)
}
#[tauri::command(async)]
pub fn test_ai(e: E) -> Result<Vec<AiModel>> {
    e.ai.models(&e)
}
#[tauri::command(async)]
pub fn clear_ai_cache(e: E) -> Result<i64> {
    let n = e.ai.status(&e)?.cache_entries;
    e.clear_data("aiCache")?;
    Ok(n)
}

#[tauri::command(async)]
pub fn create_report(e: E, from: String, to: String) -> Result<Report> {
    e.create_report(&from, &to)
}
#[tauri::command(async)]
pub fn list_reports(e: E) -> Result<Vec<Report>> {
    e.reports()
}
#[tauri::command(async)]
pub fn delete_report(e: E, id: String) -> Result<()> {
    e.delete_report(&id)
}
#[tauri::command(async)]
pub fn export_report(app: AppHandle, e: E, id: String, format: String, include_paths: bool) -> Result<bool> {
    let data = e.render_report(&id, &format, include_paths)?;
    save(&app, &format!("FlowDesk-relatorio-{}", stamp()), &format, &data)
}

#[tauri::command(async)]
pub fn list_backups(e: E) -> Result<Vec<BackupInfo>> {
    e.backups()
}
#[tauri::command(async)]
pub fn create_backup(e: E) -> Result<BackupInfo> {
    let b = e.backup_now("manual")?;
    e.notify("backup_done", "success", &[], None, Some("/settings"));
    Ok(b)
}
#[tauri::command(async)]
pub fn restore_backup(e: E, id: String) -> Result<()> {
    e.restore_backup(&id)
}
#[tauri::command(async)]
pub fn backup_folder(e: E) -> Result<BackupFolder> {
    Ok(e.backup_folder())
}
#[tauri::command(async)]
pub fn pick_backup_folder(app: AppHandle, e: E) -> Result<Option<BackupFolder>> {
    pick_folder(&app).map(|p| e.set_backup_folder(Some(&p))).transpose()
}
#[tauri::command(async)]
pub fn reset_backup_folder(e: E) -> Result<BackupFolder> {
    e.set_backup_folder(None)
}
#[tauri::command(async)]
pub fn reveal_backup(e: E, id: String) -> Result<()> {
    e.reveal_backup(&id)
}
#[tauri::command(async)]
pub fn delete_backup(e: E, id: String) -> Result<()> {
    e.delete_backup(&id)
}
#[tauri::command(async)]
pub fn export_config(app: AppHandle, e: E) -> Result<bool> {
    save(&app, &format!("FlowDesk-configuracao-{}", stamp()), "json", &e.export_config()?)
}
#[tauri::command(async)]
pub fn preview_import(app: AppHandle, e: E) -> Result<Option<ImportPreview>> {
    open_json(&app)?.map(|d| e.preview_import(&d)).transpose()
}
#[tauri::command(async)]
pub fn apply_import(e: E, token: String) -> Result<()> {
    e.apply_import(&token)
}
#[tauri::command(async)]
pub fn clear_data(app: AppHandle, e: E, target: String) -> Result<()> {
    e.clear_data(&target)?;
    if target == "factory" {
        let _ = app.autolaunch().disable();
    }
    windows::apply_theme(&app, &e.settings());
    Ok(())
}

#[tauri::command(async)]
pub fn diagnostics(app: AppHandle, e: E) -> Result<Diagnostics> {
    e.diagnostics(&version(&app))
}
#[tauri::command(async)]
pub fn check_database(e: E) -> Result<bool> {
    Ok(e.check_database())
}
#[tauri::command(async)]
pub fn read_logs(e: E, level: Option<String>, limit: usize) -> Result<Vec<LogLine>> {
    e.logs(level.as_deref(), limit)
}
#[tauri::command(async)]
pub fn export_diagnostics(app: AppHandle, e: E) -> Result<bool> {
    save(&app, &format!("FlowDesk-diagnostico-{}", stamp()), "json", &e.diagnostics_export(&version(&app))?)
}
/// Não existe servidor de atualizações: a interface mostra "não configurado".
#[tauri::command(async)]
pub fn update_status(app: AppHandle) -> Result<Value> {
    Ok(json!({ "configured": false, "currentVersion": version(&app) }))
}

#[tauri::command(async)]
pub fn set_dev_mode(app: AppHandle, e: E, enabled: bool) -> Result<()> {
    if e.tasks.busy() {
        return Err(AppError::code("task_busy"));
    }
    shell::set_dev_flag(&app, enabled)?;
    shell::shutdown(&app);
    app.restart()
}
#[tauri::command(async)]
pub fn dev_create_sandbox(e: E) -> Result<Location> {
    e.dev_sandbox()
}
#[tauri::command(async)]
pub fn dev_get_faults(e: E) -> Result<Faults> {
    Ok(e.faults())
}
#[tauri::command(async)]
pub fn dev_set_faults(e: E, faults: Faults) -> Result<()> {
    e.set_faults(faults)
}

#[tauri::command(async)]
pub fn show_main(app: AppHandle, route: Option<String>) -> Result<()> {
    windows::show_main(&app, route.as_deref());
    Ok(())
}
#[tauri::command(async)]
pub fn quit_app(app: AppHandle) -> Result<()> {
    app.exit(0);
    Ok(())
}
