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

//! Cross-OS runtime window icon policy and assignment.
//! Ensures X11 (`_NET_WM_ICON`), Windows, and `tauri dev` windows always receive
//! the high-resolution embedded `default_window_icon()` even with `decorations: false`.

use tauri::{AppHandle, Manager};

/// Pure validator for runtime RGBA icon dimensions and byte buffer integrity.
/// Keeps verification testable without requiring an active display server.
pub fn is_valid_runtime_icon_buffer(width: u32, height: u32, rgba_byte_len: usize) -> bool {
    if width == 0 || height == 0 || width != height {
        return false;
    }
    let Some(expected_bytes) = (width as usize)
        .checked_mul(height as usize)
        .and_then(|px| px.checked_mul(4))
    else {
        return false;
    };
    rgba_byte_len == expected_bytes
}

/// Applies the embedded high-resolution default icon to the main window at startup.
pub fn apply_runtime_window_icon(app: &AppHandle) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    let Some(icon) = app.default_window_icon().cloned() else {
        return;
    };

    if is_valid_runtime_icon_buffer(icon.width(), icon.height(), icon.rgba().len()) {
        let _ = window.set_icon(icon);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_accepts_square_rgba_icon_buffers() {
        assert!(is_valid_runtime_icon_buffer(512, 512, 512 * 512 * 4));
        assert!(is_valid_runtime_icon_buffer(256, 256, 256 * 256 * 4));
        assert!(is_valid_runtime_icon_buffer(32, 32, 32 * 32 * 4));
    }

    #[test]
    fn test_rejects_empty_non_square_or_truncated_buffers() {
        assert!(!is_valid_runtime_icon_buffer(0, 0, 0));
        assert!(!is_valid_runtime_icon_buffer(32, 64, 32 * 64 * 4));
        assert!(!is_valid_runtime_icon_buffer(128, 128, 128 * 128 * 3));
        assert!(!is_valid_runtime_icon_buffer(u32::MAX, u32::MAX, 0));
    }
}
