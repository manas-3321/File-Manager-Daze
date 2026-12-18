use crate::models::{DriveInfo, QuickAccessItem};

pub fn list_quick_access() -> Vec<QuickAccessItem> {
    let candidates = [
        ("Home", dirs::home_dir(), "home"),
        ("Desktop", dirs::desktop_dir(), "desktop"),
        ("Documents", dirs::document_dir(), "documents"),
        ("Downloads", dirs::download_dir(), "downloads"),
        ("Pictures", dirs::picture_dir(), "pictures"),
        ("Music", dirs::audio_dir(), "music"),
        ("Videos", dirs::video_dir(), "videos"),
    ];

    candidates
        .into_iter()
        .filter_map(|(label, opt_path, icon)| {
            let p = opt_path?;
            if p.exists() {
                Some(QuickAccessItem {
                    label: label.to_string(),
                    path: p.to_string_lossy().into_owned(),
                    icon: icon.to_string(),
                })
            } else {
                None
            }
        })
        .collect()
}

#[cfg(windows)]
pub fn list_drives() -> Vec<DriveInfo> {
    use windows_sys::Win32::Storage::FileSystem::{
        GetDiskFreeSpaceExW, GetDriveTypeW, GetLogicalDrives, GetVolumeInformationW,
    };

    let mut drives = Vec::new();
    let mask = unsafe { GetLogicalDrives() };

    for i in 0..26u32 {
        if (mask & (1 << i)) == 0 {
            continue;
        }
        let letter = (b'A' + i as u8) as char;
        let mount = format!("{letter}:\\");
        let wide: Vec<u16> = mount.encode_utf16().chain(std::iter::once(0)).collect();

        let dtype = unsafe { GetDriveTypeW(wide.as_ptr()) };
        let drive_type = match dtype {
            2 => "Removable",
            3 => "Local Disk",
            4 => "Network",
            5 => "Optical",
            6 => "RAM Disk",
            _ => continue,
        };

        let mut vol_buf = [0u16; 261];
        let vol_ok = unsafe {
            GetVolumeInformationW(
                wide.as_ptr(),
                vol_buf.as_mut_ptr(),
                vol_buf.len() as u32,
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                std::ptr::null_mut(),
                0,
            )
        };

        let label = if vol_ok != 0 {
            let len = vol_buf.iter().position(|&c| c == 0).unwrap_or(0);
            String::from_utf16_lossy(&vol_buf[..len])
        } else {
            String::new()
        };

        let mut free_avail: u64 = 0;
        let mut total: u64 = 0;
        let space_ok = unsafe {
            GetDiskFreeSpaceExW(
                wide.as_ptr(),
                &mut free_avail,
                &mut total,
                std::ptr::null_mut(),
            )
        };

        if space_ok == 0 && dtype != 3 {
            // Unmounted optical or disconnected removable drive
            total = 0;
            free_avail = 0;
        }

        let name = if label.is_empty() {
            format!("{drive_type} ({letter}:)")
        } else {
            format!("{label} ({letter}:)")
        };

        drives.push(DriveInfo {
            name,
            mount_point: mount,
            drive_type: drive_type.to_string(),
            total_bytes: total,
            free_bytes: free_avail,
        });
    }

    drives
}

#[cfg(not(windows))]
pub fn list_drives() -> Vec<DriveInfo> {
    vec![DriveInfo {
        name: "Root (/)".to_string(),
        mount_point: "/".to_string(),
        drive_type: "Local Disk".to_string(),
        total_bytes: 0,
        free_bytes: 0,
    }]
}
