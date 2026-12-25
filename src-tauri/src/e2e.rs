//! Canal dos testes de ponta a ponta: lê JavaScript do stdin, um identificador (com `t` para o painel da barra de menus) e uma expressão por linha, e escreve o identificador e o resultado no stdout.
//! Existe apenas com a feature `e2e`, que nunca entra numa compilação de distribuição.
use crate::windows::{MAIN, TRAY};
use std::io::BufRead;
use tauri::{AppHandle, Manager};

#[cfg(not(debug_assertions))]
compile_error!("a feature `e2e` não pode ser usada em release");

pub fn start(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        for js in std::io::stdin().lock().lines().map_while(Result::ok) {
            let Some((id, js)) = js.split_once(' ') else { continue };
            let Some(w) = app.get_webview_window(if id.starts_with('t') { TRAY } else { MAIN }) else { continue };
            let id = id.to_string();
            if let Err(e) = w.eval_with_callback(js, move |r| println!("E2E {id} {r}")) {
                eprintln!("e2e: {e}");
            }
        }
        // Sem o teste do outro lado, a aplicação não fica a correr sozinha.
        app.exit(0);
    });
}
