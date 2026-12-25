//! Arranque, modo de desenvolvimento, eventos do sistema e encerramento seguro.
use crate::windows::{self, MAIN, PanelState, TRAY};
use flowdesk_core::diagnostics;
use flowdesk_core::engine::{Engine, EngineConfig, Sink};
use flowdesk_core::errors::Result;
use flowdesk_core::platform;
use parking_lot::Mutex;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tauri::{AppHandle, DragDropEvent, Emitter, Manager, RunEvent, WindowEvent};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};
use tauri_plugin_notification::NotificationExt;

/// Tempo máximo para as tarefas chegarem a um ponto seguro ao terminar.
const GRACE: Duration = Duration::from_secs(20);

struct TauriSink(AppHandle);
impl Sink for TauriSink {
    fn emit(&self, event: &str, payload: serde_json::Value) {
        let _ = self.0.emit(event, payload);
    }
    fn native(&self, title: &str, body: &str) {
        if let Err(e) = self.0.notification().builder().title(title).body(body).show() {
            tracing::warn!(error = %e, "notificação nativa");
        }
    }
}
struct LogGuard(#[allow(dead_code)] Mutex<Option<Box<dyn Send>>>);

fn base_dir(app: &AppHandle) -> std::result::Result<PathBuf, tauri::Error> {
    app.path().app_data_dir()
}
pub fn set_dev_flag(app: &AppHandle, on: bool) -> Result<()> {
    let p = base_dir(app).map_err(|e| flowdesk_core::errors::AppError::new("internal", e))?.join("dev-mode");
    match on {
        true => std::fs::write(p, "")?,
        false if p.exists() => std::fs::remove_file(p)?,
        false => {}
    }
    Ok(())
}

pub fn setup(app: &mut tauri::App) -> std::result::Result<(), Box<dyn std::error::Error>> {
    let h = app.handle().clone();
    let base = base_dir(&h)?;
    std::fs::create_dir_all(&base)?;
    let dev_mode = base.join("dev-mode").exists();
    // O modo de desenvolvimento nunca partilha base de dados, backups nem logs com os dados reais.
    let sub = |p: PathBuf| if dev_mode { p.join("dev") } else { p };
    let (data_dir, log_dir) = (sub(base), sub(app.path().app_log_dir()?));
    let guard = diagnostics::init_logging(&log_dir, "info");
    app.manage(LogGuard(Mutex::new(guard.map(|g| Box::new(g) as Box<dyn Send>))));
    let config = EngineConfig { data_dir, log_dir: log_dir.clone(), dev_mode, platform: platform::current(), sink: Arc::new(TauriSink(h.clone())), transport: None };
    let engine = match Engine::new(config) {
        Ok(e) => e,
        Err(e) => {
            // Nunca recria nem substitui a base de dados sem o utilizador saber.
            tracing::error!(code = %e.code, detail = %e.message, "arranque falhou");
            let text = format!(
                "Não foi possível abrir os dados da FlowDesk. Nenhum ficheiro foi alterado.\nFlowDesk could not open its data. No file was changed.\n\n{e}\n\n{}",
                log_dir.display()
            );
            h.dialog().message(text).title("FlowDesk").kind(MessageDialogKind::Error).show(|_| std::process::exit(1));
            return Ok(());
        }
    };
    let s = engine.settings();
    diagnostics::set_level(&s.data.log_level);
    diagnostics::rotate_logs(&log_dir, s.data.log_retention_days);
    tracing::info!(version = %h.package_info().version, dev_mode, "FlowDesk iniciada");
    let pt = engine.portuguese();
    app.manage(engine.clone());
    app.manage(PanelState::default());
    windows::create_menu(&h, pt)?;
    windows::create(&h)?;
    windows::apply_theme(&h, &s);
    windows::create_tray(&h, pt)?;
    // Arranque automático no início de sessão: fica apenas na barra de menus.
    if std::env::args().any(|a| a == "--hidden") && s.general.onboarding_done {
        windows::hide_main(&h)
    } else {
        windows::show_main(&h, None)
    }
    engine.start_watcher();
    #[cfg(feature = "e2e")]
    crate::e2e::start(&h);
    Ok(())
}

/// Para tudo num ponto seguro e garante que os logs ficam escritos.
pub fn shutdown(app: &AppHandle) {
    if let Some(e) = app.try_state::<Arc<Engine>>() {
        e.stop_watcher();
        e.tasks.shutdown(GRACE);
        tracing::info!("FlowDesk terminada");
    }
    if let Some(g) = app.try_state::<LogGuard>() {
        g.0.lock().take();
    }
}

pub fn on_event(app: &AppHandle, ev: RunEvent) {
    match ev {
        RunEvent::WindowEvent { label, event, .. } => on_window(app, &label, event),
        #[cfg(target_os = "macos")]
        RunEvent::Reopen { .. } => windows::show_main(app, None),
        RunEvent::Exit => shutdown(app),
        _ => {}
    }
}
fn on_window(app: &AppHandle, label: &str, ev: WindowEvent) {
    let Some(engine) = app.try_state::<Arc<Engine>>() else { return };
    match (label, ev) {
        (TRAY, WindowEvent::Focused(false)) => {
            if let Some(w) = app.get_webview_window(TRAY) {
                let _ = w.hide();
            }
            *app.state::<PanelState>().0.lock() = Some(Instant::now());
        }
        (TRAY, WindowEvent::CloseRequested { api, .. }) => api.prevent_close(),
        (MAIN, WindowEvent::CloseRequested { api, .. }) => {
            api.prevent_close();
            if engine.settings().general.close_behavior == "background" { windows::hide_main(app) } else { app.exit(0) }
        }
        (MAIN, WindowEvent::DragDrop(d)) => match d {
            DragDropEvent::Enter { .. } => hover(app, true),
            DragDropEvent::Leave => hover(app, false),
            DragDropEvent::Drop { paths, .. } => {
                hover(app, false);
                // Largar nunca move nada: a interface pergunta o que fazer.
                match engine.register_drop(paths) {
                    Ok(v) => {
                        let _ = app.emit_to(MAIN, "drop:paths", v);
                    }
                    Err(e) => tracing::warn!(code = %e.code, "drop ignorado"),
                }
            }
            _ => {}
        },
        _ => {}
    }
}
fn hover(app: &AppHandle, active: bool) {
    let _ = app.emit_to(MAIN, "drop:hover", serde_json::json!({ "active": active }));
}
