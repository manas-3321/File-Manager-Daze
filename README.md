# Daze

A fast, minimal desktop file manager built with **Tauri 2**, **Rust**, and **Svelte 5 + TypeScript**. Designed for instant responsiveness across folders with 100k+ files, zero telemetry, and a flat dark blaze-orange theme with live customization.

## Features

- **Native Rust Backend**: Offloads directory traversal to `tokio::task::spawn_blocking` and streams entries in batches over Tauri IPC `Channel`s so the UI thread never blocks.
- **100k+ File Virtualized Views**: Fixed-row virtualized **List**, **Medium Icons**, and **Large Icons** views render only visible DOM elements, with image thumbnail previews via Tauri's `asset://` protocol.
- **Windows Drive & Quick Access Sidebar**: Native Win32 drive enumeration (`GetLogicalDrives`, `GetDriveTypeW`, `GetVolumeInformationW`, `GetDiskFreeSpaceExW`) with free/total space bars, plus cross-platform user directories.
- **File-Type Icons & OS Integration**: Distinct inline SVG line icons per file category (folders, symlinks/junctions, images, videos, audio, archives, code, documents, executables) and double-click / `Enter` to open files with the OS default application.
- **Context Menu & Properties**: Right-click menu for opening files/folders, copying paths, **Open Terminal Here** (PowerShell / Terminal), and viewing **Properties** with on-demand **SHA-256** checksum computation.
- **Sorting & Navigation**: Sort by Name, Size, Modified, or Type (ascending/descending), clickable breadcrumbs, direct path editing, Back/Forward history (`Alt+Left` / `Alt+Right`), Parent (`Backspace`), and hidden-file toggle.
- **Live Theme Customizer**: Built-in Theme Drawer with presets (Blaze, Solar Flare, etc.) and live controls for background, surface opacity/blur, accents, row height, font size/mode, border radius, and sidebar width.
- **Safety First**:
  - Never follows symlinks or NTFS junctions blindly (`FILE_ATTRIBUTE_REPARSE_POINT`).
  - Displays a warning banner when browsing system-protected directories (`Windows`, `Program Files`, `ProgramData`, etc.).
  - Graceful permission/IO error handling.
  - 100% offline, zero telemetry.

## Tech Stack

- **Backend**: Rust, Tauri 2 (`protocol-asset`), Tokio, `windows-sys`, `dirs`, `sha2`, `serde`
- **Frontend**: Svelte 5, TypeScript, Vite, plain CSS (no UI or animation libraries)

## Default Theme Palette (Blaze)

| Role | Color |
| --- | --- |
| Background | `#0D0D0D` |
| Surface / Panels | `#161616` |
| Borders | `#262626` |
| Primary Accent (Fire Orange) | `#FF5A1F` |
| Secondary Accent (Amber) | `#FFA31A` |
| Danger / Alert (Flame Red) | `#E63312` |
| Text / Muted | `#EDEDED` / `#8A8A8A` |

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://rustup.rs/) (`cargo` & `rustc`)
- [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Windows)
- WebView2 (pre-installed on Windows 10/11)

## Run Locally

```powershell
cd d:\daze
npm install
npm run tauri dev
```

## Build Release

```powershell
npm run tauri build
```

## Roadmap

- **Phase 1**: Project setup, sidebar, streaming directory listing, virtualized list & icon grid views, context menu, properties & SHA-256, theme customizer
- **Phase 2**: Copy, move, rename, delete (Recycle Bin), new file/folder, progress, cancel, conflict handling
- **Phase 3**: Instant search (NTFS MFT/USN or parallel walker + live watcher, <100 ms)
- **Phase 4**: Tabs, dual-pane, command palette (`Ctrl+K`), bulk rename, multi-select, undo
- **Phase 5**: Duplicate finder, large-files finder, disk usage view, file preview pane
- **Phase 6**: Settings, installer build, profiling
