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
pub use crate::db::gamification_repo::{
    AdvancementDto, AdvancementSeedDto, AdvancementUpdateDto,
};
use crate::db::manager::DatabaseManager;
use crate::error::AppResult;

#[tauri::command]
pub async fn advancement_list(
    manager: State<'_, DatabaseManager>,
) -> AppResult<Vec<AdvancementDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile(|_uuid, conn| gamification_repo::list_advancements(conn))
    })
    .await
}

#[tauri::command]
pub async fn advancement_batch_upsert(
    manager: State<'_, DatabaseManager>,
    updates: Vec<AdvancementUpdateDto>,
) -> AppResult<()> {
    if updates.is_empty() {
        return Ok(());
    }
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_uuid, conn| {
            gamification_repo::batch_upsert_advancements(conn, updates)
        })
    })
    .await
}

#[tauri::command]
pub async fn advancement_seed(
    manager: State<'_, DatabaseManager>,
    definitions: Vec<AdvancementSeedDto>,
) -> AppResult<()> {
    if definitions.is_empty() {
        return Ok(());
    }
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_uuid, conn| {
            gamification_repo::seed_advancements(conn, definitions)
        })
    })
    .await
}
