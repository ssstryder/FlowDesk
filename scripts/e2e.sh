#!/usr/bin/env bash
# Conduz a aplicação verdadeira (WKWebView, IPC, motor, SQLite) numa pasta pessoal temporária.
set -euo pipefail
cd "$(dirname "$0")/.."
export PATH="$HOME/.cargo/bin:$PATH"
npm run -s build
cargo build --manifest-path src-tauri/Cargo.toml -p flowdesk --features e2e --target-dir src-tauri/target/e2e
node --test e2e/*.test.mjs
