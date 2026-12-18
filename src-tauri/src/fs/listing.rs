use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::Arc;
use std::time::UNIX_EPOCH;

use tauri::ipc::Channel;

use crate::models::{DirBatch, FileEntry};

const FIRST_BATCH_SIZE: usize = 500;
const STREAM_BATCH_SIZE: usize = 2500;

pub fn is_system_protected_path(path: &Path) -> bool {
    let s = path.to_string_lossy();

    #[cfg(windows)]
    {
        let normalized = s.replace('/', "\\").to_ascii_lowercase();
        let without_drive = if normalized.len() >= 2 && normalized.as_bytes()[1] == b':' {
            &normalized[2..]
        } else {
            &normalized[..]
        };
        let protected_prefixes = [
            "\\windows",
            "\\program files",
            "\\program files (x86)",
            "\\programdata",
            "\\$recycle.bin",
            "\\system volume information",
        ];
        protected_prefixes.iter().any(|prefix| {
            without_drive == *prefix
                || without_drive.starts_with(&format!("{prefix}\\"))
        })
    }

    #[cfg(not(windows))]
    {
        let protected_prefixes = ["/bin", "/sbin", "/usr", "/etc", "/sys", "/proc", "/boot"];
        protected_prefixes
            .iter()
            .any(|prefix| s == *prefix || s.starts_with(&format!("{prefix}/")))
    }
}

fn friendly_io_error(err: &std::io::Error, path: &str) -> String {
    match err.kind() {
        std::io::ErrorKind::PermissionDenied => {
            format!("Access denied: {path}. You may need elevated permissions.")
        }
        std::io::ErrorKind::NotFound => {
            format!("Path not found: {path}")
        }
        _ => format!("Cannot read {path}: {err}"),
    }
}

fn metadata_modified_ms(meta: &std::fs::Metadata) -> i64 {
    meta.modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[cfg(windows)]
fn win_flags(meta: &std::fs::Metadata, _name: &str) -> (bool, bool) {
    use std::os::windows::fs::MetadataExt;
    let attrs = meta.file_attributes();
    const FILE_ATTRIBUTE_HIDDEN: u32 = 0x0002;
    const FILE_ATTRIBUTE_REPARSE_POINT: u32 = 0x0400;
    let is_hidden = (attrs & FILE_ATTRIBUTE_HIDDEN) != 0;
    let is_reparse = (attrs & FILE_ATTRIBUTE_REPARSE_POINT) != 0;
    (is_hidden, is_reparse)
}

#[cfg(not(windows))]
fn win_flags(_meta: &std::fs::Metadata, name: &str) -> (bool, bool) {
    (name.starts_with('.'), false)
}

pub fn stream_directory(
    path_str: String,
    request_id: u64,
    show_hidden: bool,
    current_request_id: Arc<AtomicU64>,
    on_batch: Channel<DirBatch>,
) {
    let path = Path::new(&path_str);
    let is_system_dir = is_system_protected_path(path);

    let read_dir = match std::fs::read_dir(path) {
        Ok(rd) => rd,
        Err(err) => {
            let _ = on_batch.send(DirBatch {
                request_id,
                entries: Vec::new(),
                done: true,
                total_count: 0,
                error: Some(friendly_io_error(&err, &path_str)),
                is_system_dir,
            });
            return;
        }
    };

    let mut batch: Vec<FileEntry> = Vec::with_capacity(FIRST_BATCH_SIZE);
    let mut batch_limit = FIRST_BATCH_SIZE;
    let mut total_count: usize = 0;

    for (idx, item) in read_dir.enumerate() {
        // Abort early if a newer directory request has been issued
        if (idx & 127) == 0 && current_request_id.load(Ordering::Relaxed) != request_id {
            return;
        }

        let entry = match item {
            Ok(e) => e,
            Err(_) => continue,
        };

        let name = entry.file_name().to_string_lossy().into_owned();
        let file_type = match entry.file_type() {
            Ok(ft) => ft,
            Err(_) => continue,
        };

        let mut is_symlink = file_type.is_symlink();
        let is_dir = file_type.is_dir();

        // Never follow symlinks/junctions when reading metadata
        let meta = if is_symlink {
            std::fs::symlink_metadata(entry.path()).ok()
        } else {
            entry.metadata().ok()
        };

        let (is_hidden, size, modified_ms) = match &meta {
            Some(m) => {
                let (hidden, reparse) = win_flags(m, &name);
                if reparse {
                    is_symlink = true;
                }
                let sz = if is_dir { 0 } else { m.len() };
                (hidden, sz, metadata_modified_ms(m))
            }
            None => (name.starts_with('.'), 0, 0),
        };

        if !show_hidden && is_hidden {
            continue;
        }

        let extension = if is_dir {
            String::new()
        } else {
            Path::new(&name)
                .extension()
                .and_then(|e| e.to_str())
                .map(|e| e.to_ascii_lowercase())
                .unwrap_or_default()
        };

        batch.push(FileEntry {
            name,
            path: entry.path().to_string_lossy().into_owned(),
            is_dir,
            is_symlink,
            is_hidden,
            size,
            modified_ms,
            extension,
        });
        total_count += 1;

        if batch.len() >= batch_limit {
            if current_request_id.load(Ordering::Relaxed) != request_id {
                return;
            }
            let to_send = std::mem::replace(&mut batch, Vec::with_capacity(STREAM_BATCH_SIZE));
            batch_limit = STREAM_BATCH_SIZE;
            if on_batch
                .send(DirBatch {
                    request_id,
                    entries: to_send,
                    done: false,
                    total_count,
                    error: None,
                    is_system_dir,
                })
                .is_err()
            {
                return;
            }
        }
    }

    if current_request_id.load(Ordering::Relaxed) != request_id {
        return;
    }

    let _ = on_batch.send(DirBatch {
        request_id,
        entries: batch,
        done: true,
        total_count,
        error: None,
        is_system_dir,
    });
}
