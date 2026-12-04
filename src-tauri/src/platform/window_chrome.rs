// Typing FreeX — Offline Typing Test Engine
// Copyright (C) 2026 Typing FreeX Contributors
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

//! Cross-OS and Cross-DE window chrome policy and runtime initialization.
//! Keeps platform detection and decoration enforcement isolated from `lib.rs` (UNIX Rule of Separation).

use serde::Serialize;
use tauri::{AppHandle, LogicalSize, Manager};

pub const DEFAULT_WINDOW_WIDTH_PX: f64 = 1024.0;
pub const DEFAULT_WINDOW_HEIGHT_PX: f64 = 720.0;
pub const MIN_VALID_WINDOW_WIDTH_PX: u32 = 360;
pub const MIN_VALID_WINDOW_HEIGHT_PX: u32 = 320;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum WindowControlAlignment {
    Left,
    Right,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct WindowChromeInfo {
    pub platform: String,
    pub desktop_env: String,
    pub session_type: String,
    pub uses_custom_titlebar: bool,
    pub control_alignment: WindowControlAlignment,
    pub supports_edge_resize: bool,
}

/// Pure policy resolver: determines custom window chrome behavior from OS and desktop environment inputs.
/// Zero environment or window-handle I/O for deterministic unit testing.
pub fn resolve_window_chrome_info(
    os: &str,
    desktop_env: Option<&str>,
    session_type: Option<&str>,
    has_wayland_display: bool,
) -> WindowChromeInfo {
    let platform = match os {
        "linux" => "linux",
        "windows" => "windows",
        "macos" => "macos",
        _ => "unknown",
    }
    .to_string();

    let resolved_desktop = desktop_env
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .unwrap_or("unknown")
        .to_string();

    let resolved_session = if platform == "linux" {
        if has_wayland_display
            || session_type
                .map(|v| v.trim().eq_ignore_ascii_case("wayland"))
                .unwrap_or(false)
        {
            "wayland".to_string()
        } else if session_type
            .map(|v| v.trim().eq_ignore_ascii_case("x11"))
            .unwrap_or(false)
        {
            "x11".to_string()
        } else {
            "unknown".to_string()
        }
    } else if platform == "windows" || platform == "macos" {
        "native".to_string()
    } else {
        "unknown".to_string()
    };

    let control_alignment = if platform == "macos" {
        WindowControlAlignment::Left
    } else {
        WindowControlAlignment::Right
    };

    // Undecorated custom edge resize grips ensure Linux X11/Wayland WMs and Windows
    // always expose crisp resize borders even when DEs omit server-side handles.
    let supports_edge_resize = platform == "linux" || platform == "windows";

    WindowChromeInfo {
        platform,
        desktop_env: resolved_desktop,
        session_type: resolved_session,
        uses_custom_titlebar: true,
        control_alignment,
        supports_edge_resize,
    }
}

/// Reads current host OS/DE metadata and resolves the active `WindowChromeInfo`.
pub fn current_window_chrome_info() -> WindowChromeInfo {
    let desktop_env = std::env::var("XDG_CURRENT_DESKTOP")
        .ok()
        .or_else(|| std::env::var("DESKTOP_SESSION").ok());
    let session_type = std::env::var("XDG_SESSION_TYPE").ok();
    let has_wayland_display = std::env::var_os("WAYLAND_DISPLAY").is_some();

    resolve_window_chrome_info(
        std::env::consts::OS,
        desktop_env.as_deref(),
        session_type.as_deref(),
        has_wayland_display,
    )
}

/// Pure policy check: rejects zeroed, collapsed, or sub-minimum persisted window bounds
/// before revealing the main window (protects Wayland/X11/macOS/Windows against corrupt state).
pub fn should_reset_corrupt_window_size(width: u32, height: u32) -> bool {
    width < MIN_VALID_WINDOW_WIDTH_PX || height < MIN_VALID_WINDOW_HEIGHT_PX
}

/// Ensures the main window has valid non-collapsed bounds, falling back to 1024x720 centered
/// when persisted window-state or compositor hints report sub-minimum dimensions.
pub fn ensure_sane_main_window_bounds(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main")
        && let Ok(size) = window.inner_size()
        && should_reset_corrupt_window_size(size.width, size.height)
    {
        let _ = window.set_size(LogicalSize::new(
            DEFAULT_WINDOW_WIDTH_PX,
            DEFAULT_WINDOW_HEIGHT_PX,
        ));
        let _ = window.center();
    }
}

/// Enforces custom frameless chrome on the main window before reveal so stale cached
/// `window-state` files or WM defaults cannot re-enable disconnected native titlebars.
pub fn apply_initial_window_chrome(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_decorations(false);
        #[cfg(target_os = "windows")]
        let _ = window.set_shadow(true);
    }
    ensure_sane_main_window_bounds(app);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_linux_wayland_kde_uses_right_controls_and_edge_resize() {
        let info = resolve_window_chrome_info("linux", Some("KDE"), Some("wayland"), true);
        assert_eq!(info.platform, "linux");
        assert_eq!(info.desktop_env, "KDE");
        assert_eq!(info.session_type, "wayland");
        assert!(info.uses_custom_titlebar);
        assert_eq!(info.control_alignment, WindowControlAlignment::Right);
        assert!(info.supports_edge_resize);
    }

    #[test]
    fn test_linux_x11_gnome_uses_x11_session() {
        let info = resolve_window_chrome_info("linux", Some("GNOME"), Some("x11"), false);
        assert_eq!(info.platform, "linux");
        assert_eq!(info.desktop_env, "GNOME");
        assert_eq!(info.session_type, "x11");
        assert_eq!(info.control_alignment, WindowControlAlignment::Right);
        assert!(info.supports_edge_resize);
    }

    #[test]
    fn test_windows_uses_native_session_and_right_controls() {
        let info = resolve_window_chrome_info("windows", None, None, false);
        assert_eq!(info.platform, "windows");
        assert_eq!(info.session_type, "native");
        assert_eq!(info.control_alignment, WindowControlAlignment::Right);
        assert!(info.supports_edge_resize);
    }

    #[test]
    fn test_macos_uses_left_controls_without_custom_edge_resize() {
        let info = resolve_window_chrome_info("macos", None, None, false);
        assert_eq!(info.platform, "macos");
        assert_eq!(info.session_type, "native");
        assert_eq!(info.control_alignment, WindowControlAlignment::Left);
        assert!(!info.supports_edge_resize);
    }

    #[test]
    fn test_should_reset_corrupt_window_size_detects_zero_or_collapsed() {
        assert!(should_reset_corrupt_window_size(0, 0));
        assert!(should_reset_corrupt_window_size(359, 720));
        assert!(should_reset_corrupt_window_size(1024, 319));
        assert!(should_reset_corrupt_window_size(240, 36));
        assert!(!should_reset_corrupt_window_size(360, 320));
        assert!(!should_reset_corrupt_window_size(1024, 720));
    }
}
