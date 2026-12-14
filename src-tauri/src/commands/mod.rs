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

pub mod achievements;
pub mod advancements;
pub mod audio;
pub mod backup;
pub mod content;
pub mod custom_text;
pub mod external;
pub mod learning;
pub mod profile;
pub mod results;
pub mod settings;
pub mod stats;
pub mod tracking_state;
pub mod trophy_showcase;
pub mod update;
pub mod window;

use crate::error::{AppError, AppResult};

/// Runs a blocking database or filesystem closure on Tauri's async runtime pool.
pub async fn spawn_blocking_task<T, F>(f: F) -> AppResult<T>
where
    F: FnOnce() -> AppResult<T> + Send + 'static,
    T: Send + 'static,
{
    tauri::async_runtime::spawn_blocking(f)
        .await
        .map_err(|e| AppError::Internal(format!("Task join error: {}", e)))?
}
