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

use crate::commands::spawn_blocking_task;
use crate::error::AppResult;
use crate::platform::update_checker::{
    check_latest_release, current_runtime_distribution, RuntimeDistributionInfo, UpdateCheckResponse,
};

#[tauri::command]
pub fn update_get_distribution() -> AppResult<RuntimeDistributionInfo> {
    Ok(current_runtime_distribution())
}

#[tauri::command]
pub async fn update_check_latest(etag: Option<String>) -> AppResult<UpdateCheckResponse> {
    spawn_blocking_task(move || Ok(check_latest_release(etag.as_deref()))).await
}
