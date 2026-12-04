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

use crate::error::AppResult;
use crate::platform::window_chrome::{
    current_window_chrome_info, ensure_sane_main_window_bounds, WindowChromeInfo,
};
use std::sync::{Arc, Condvar, Mutex};
use tauri::{AppHandle, LogicalSize, Manager, State};

/// Coordinates idempotent main-window reveal and shuts down the fail-safe reveal guard immediately.
#[derive(Clone)]
pub struct WindowRevealState {
    gate: Arc<(Mutex<bool>, Condvar)>,
}

impl Default for WindowRevealState {
    fn default() -> Self {
        Self::new()
    }
}

impl WindowRevealState {
    pub fn new() -> Self {
        Self {
            gate: Arc::new((Mutex::new(false), Condvar::new())),
        }
    }

    pub fn mark_revealed(&self) {
        if let Ok(mut revealed) = self.gate.0.lock()
            && !*revealed
        {
            *revealed = true;
            self.gate.1.notify_all();
        }
    }

    pub fn wait_or_timeout(&self, timeout: std::time::Duration) -> bool {
        let Ok(mut revealed) = self.gate.0.lock() else {
            return false;
        };
        let deadline = std::time::Instant::now() + timeout;
        while !*revealed {
            let now = std::time::Instant::now();
            if now >= deadline {
                return false;
            }
            let (guard, result) = match self.gate.1.wait_timeout(revealed, deadline - now) {
                Ok(pair) => pair,
                Err(_) => return false,
            };
            revealed = guard;
            if result.timed_out() && !*revealed {
                return false;
            }
        }
        true
    }
}

#[tauri::command]
pub fn window_reveal_main(
    app: AppHandle,
    reveal_state: State<'_, WindowRevealState>,
) -> AppResult<()> {
    reveal_state.mark_revealed();
    ensure_sane_main_window_bounds(&app);
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        if !window.is_visible().unwrap_or(false) {
            let _ = window.show();
        }
        let _ = window.set_focus();
    }
    Ok(())
}

#[tauri::command]
pub fn window_set_compact(app: AppHandle, compact: bool) -> AppResult<()> {
    if let Some(window) = app.get_webview_window("main") {
        if compact {
            let _ = window.set_size(LogicalSize::new(420.0, 360.0));
            let _ = window.set_always_on_top(true);
        } else {
            let _ = window.set_size(LogicalSize::new(1024.0, 720.0));
            let _ = window.set_always_on_top(false);
        }
    }
    Ok(())
}

#[tauri::command]
pub fn window_get_chrome_info() -> AppResult<WindowChromeInfo> {
    Ok(current_window_chrome_info())
}
