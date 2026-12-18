use std::path::Path;
use std::sync::atomic::Ordering;

use tauri::ipc::Channel;
use tauri::State;

use crate::fs::{drives, listing};
use crate::models::{DirBatch, DriveInfo, QuickAccessItem};
use crate::AppState;

#[tauri::command]
pub async fn get_drives() -> Vec<DriveInfo> {
    tokio::task::spawn_blocking(drives::list_drives)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub async fn get_quick_access() -> Vec<QuickAccessItem> {
    tokio::task::spawn_blocking(drives::list_quick_access)
        .await
        .unwrap_or_default()
}

#[tauri::command]
pub async fn list_directory(
    path: String,
    request_id: u64,
    show_hidden: bool,
    on_batch: Channel<DirBatch>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state.current_request_id.store(request_id, Ordering::SeqCst);
    let current_id = state.current_request_id.clone();

    tokio::task::spawn_blocking(move || {
        listing::stream_directory(path, request_id, show_hidden, current_id, on_batch);
    })
    .await
    .map_err(|e| format!("Directory task failed: {e}"))?;

    Ok(())
}

#[tauri::command]
pub fn get_parent_path(path: String) -> Option<String> {
    let p = Path::new(&path);
    p.parent().map(|parent| parent.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn open_path(path: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &path])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Failed to open {path}: {e}"))?;
        return Ok(());
    }

    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open {path}: {e}"))?;
        return Ok(());
    }

    #[cfg(all(not(windows), not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open {path}: {e}"))?;
        return Ok(());
    }
}
