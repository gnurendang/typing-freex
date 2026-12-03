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

use tauri::State;

use crate::commands::spawn_blocking_task;
use crate::db::gamification_repo;
pub use crate::db::gamification_repo::TrophyShowcaseDto;
use crate::db::manager::DatabaseManager;
use crate::error::{AppError, AppResult};

#[tauri::command]
pub async fn trophy_showcase_get(
    manager: State<'_, DatabaseManager>,
) -> AppResult<Vec<TrophyShowcaseDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile(|_uuid, conn| gamification_repo::get_trophy_showcase(conn))
    })
    .await
}

#[tauri::command]
pub async fn trophy_showcase_set(
    manager: State<'_, DatabaseManager>,
    slot: i32,
    item_id: Option<String>,
    item_type: Option<String>,
) -> AppResult<()> {
    if !(1..=7).contains(&slot) {
        return Err(AppError::Validation("Slot must be between 1 and 7".to_string()));
    }
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_uuid, conn| {
            gamification_repo::set_trophy_showcase(conn, slot, item_id, item_type)
        })
    })
    .await
}
