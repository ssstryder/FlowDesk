//! Janela principal, painel da barra de menus e ícone de estado.
use flowdesk_core::config::Settings;
use parking_lot::Mutex;
use std::time::{Duration, Instant};
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, PhysicalPosition, Rect, Result, Theme, WebviewWindowBuilder};

pub const MAIN: &str = "main";
pub const TRAY: &str = "tray";
/// Momento em que o painel perdeu o foco: o clique que o fecha não deve voltar a abri-lo.
#[derive(Default)]
pub struct PanelState(pub Mutex<Option<Instant>>);

/// Cria as janelas só depois de o motor estar pronto. Nenhuma pode navegar para fora da aplicação.
pub fn create(app: &AppHandle) -> Result<()> {
    for c in &app.config().app.windows {
        let dev = app.config().build.dev_url.clone().filter(|_| tauri::is_dev());
        WebviewWindowBuilder::from_config(app, c)?
            .on_navigation(move |u| u.scheme() == "tauri" || (cfg!(windows) && u.host_str() == Some("tauri.localhost")) || dev.as_ref().is_some_and(|d| d.origin() == u.origin()))
            .build()?;
    }
    Ok(())
}
pub fn apply_theme(app: &AppHandle, s: &Settings) {
    let theme = match s.appearance.theme.as_str() {
        "light" => Some(Theme::Light),
        "dark" => Some(Theme::Dark),
        _ => None,
    };
    app.set_theme(theme);
}
pub fn show_main(app: &AppHandle, route: Option<&str>) {
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Regular);
    if let Some(p) = app.get_webview_window(TRAY) {
        let _ = p.hide();
    }
    if let Some(w) = app.get_webview_window(MAIN) {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        if let Some(r) = route.filter(|r| r.starts_with('/') && !r.starts_with("//") && r.len() < 500) {
            let _ = w.emit_to(MAIN, "navigate", serde_json::json!({ "route": r }));
        }
    }
}
/// Esconde a janela; a aplicação continua disponível apenas na barra de menus.
pub fn hide_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window(MAIN) {
        let _ = w.hide();
    }
    #[cfg(target_os = "macos")]
    let _ = app.set_activation_policy(tauri::ActivationPolicy::Accessory);
}

fn toggle_panel(app: &AppHandle, rect: Rect) {
    let Some(w) = app.get_webview_window(TRAY) else { return };
    if w.is_visible().unwrap_or(false) {
        let _ = w.hide();
        return;
    }
    if app.state::<PanelState>().0.lock().is_some_and(|t| t.elapsed() < Duration::from_millis(250)) {
        return;
    }
    let (Ok(size), Ok(scale)) = (w.outer_size(), w.scale_factor()) else { return };
    let (p, s) = (rect.position.to_physical::<f64>(scale), rect.size.to_physical::<f64>(scale));
    let mut x = p.x + s.width / 2.0 - f64::from(size.width) / 2.0;
    if let Ok(Some(m)) = app.monitor_from_point(p.x, p.y) {
        let (left, width, margin) = (f64::from(m.position().x), f64::from(m.size().width), 8.0 * scale);
        x = x.min(left + width - f64::from(size.width) - margin).max(left + margin);
    }
    let _ = w.set_position(PhysicalPosition::new(x, p.y + s.height + 4.0 * scale));
    let _ = w.show();
    let _ = w.set_focus();
}

pub fn create_tray(app: &AppHandle, pt: bool) -> Result<()> {
    let open = MenuItem::with_id(app, "open", if pt { "Abrir FlowDesk" } else { "Open FlowDesk" }, true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", if pt { "Terminar" } else { "Quit" }, true, None::<&str>)?;
    TrayIconBuilder::with_id("status")
        .icon_templated(Image::from_bytes(include_bytes!("../icons/tray.png"))?)
        .tooltip("FlowDesk")
        .menu(&Menu::with_items(app, &[&open, &quit])?)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, ev| match ev.id().as_ref() {
            "open" => show_main(app, None),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, ev| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, rect, .. } = ev {
                toggle_panel(tray.app_handle(), rect);
            }
        })
        .build(app)?;
    Ok(())
}

/// Menu da aplicação com os atalhos habituais do macOS.
pub fn create_menu(app: &AppHandle, pt: bool) -> Result<()> {
    let l = |a: &'static str, b: &'static str| Some(if pt { a } else { b });
    let sep = PredefinedMenuItem::separator(app)?;
    let main = Submenu::with_items(
        app,
        "FlowDesk",
        true,
        &[
            &PredefinedMenuItem::hide(app, l("Ocultar FlowDesk", "Hide FlowDesk"))?,
            &PredefinedMenuItem::hide_others(app, l("Ocultar outras", "Hide Others"))?,
            &PredefinedMenuItem::show_all(app, l("Mostrar tudo", "Show All"))?,
            &sep,
            &PredefinedMenuItem::quit(app, l("Terminar FlowDesk", "Quit FlowDesk"))?,
        ],
    )?;
    let edit = Submenu::with_items(
        app,
        if pt { "Editar" } else { "Edit" },
        true,
        &[
            &PredefinedMenuItem::undo(app, l("Desfazer", "Undo"))?,
            &PredefinedMenuItem::redo(app, l("Refazer", "Redo"))?,
            &sep,
            &PredefinedMenuItem::cut(app, l("Cortar", "Cut"))?,
            &PredefinedMenuItem::copy(app, l("Copiar", "Copy"))?,
            &PredefinedMenuItem::paste(app, l("Colar", "Paste"))?,
            &PredefinedMenuItem::select_all(app, l("Selecionar tudo", "Select All"))?,
        ],
    )?;
    let window = Submenu::with_items(
        app,
        if pt { "Janela" } else { "Window" },
        true,
        &[
            &PredefinedMenuItem::minimize(app, l("Minimizar", "Minimize"))?,
            &PredefinedMenuItem::fullscreen(app, l("Ecrã inteiro", "Full Screen"))?,
            &PredefinedMenuItem::close_window(app, l("Fechar janela", "Close Window"))?,
        ],
    )?;
    app.set_menu(Menu::with_items(app, &[&main, &edit, &window])?)?;
    Ok(())
}
