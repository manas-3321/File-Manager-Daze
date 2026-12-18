pub mod commands;
pub mod fs;
pub mod models;

use std::sync::atomic::AtomicU64;
use std::sync::Arc;

pub struct AppState {
    pub current_request_id: Arc<AtomicU64>,
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(AppState {
            current_request_id: Arc::new(AtomicU64::new(0)),
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_drives,
            commands::get_quick_access,
            commands::list_directory,
            commands::get_parent_path,
            commands::open_path,
            commands::open_terminal,
            commands::compute_sha256,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Daze");
}
