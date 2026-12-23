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
use crate::platform::updater_policy::InAppUpdateCapabilityInfo;
use crate::platform::updater_service::{
    current_updater_capability, download_and_install_update, restart_after_update,
    UpdateInstallResult, UpdateProgressEvent, UpdaterState,
};
use tauri::ipc::Channel;
use tauri::{AppHandle, State};

#[tauri::command]
pub fn update_get_distribution() -> AppResult<RuntimeDistributionInfo> {
    Ok(current_runtime_distribution())
}

#[tauri::command]
pub async fn update_check_latest(etag: Option<String>) -> AppResult<UpdateCheckResponse> {
    spawn_blocking_task(move || Ok(check_latest_release(etag.as_deref()))).await
}

#[tauri::command]
pub fn update_get_capability(app: AppHandle) -> AppResult<InAppUpdateCapabilityInfo> {
    Ok(current_updater_capability(&app))
}

#[tauri::command]
pub async fn update_download_and_install(
    app: AppHandle,
    state: State<'_, UpdaterState>,
    expected_version: Option<String>,
    on_progress: Channel<UpdateProgressEvent>,
) -> AppResult<UpdateInstallResult> {
    download_and_install_update(app, state.inner().clone(), expected_version, on_progress).await
}

#[tauri::command]
pub fn update_cancel_install(state: State<'_, UpdaterState>) -> AppResult<bool> {
    Ok(state.cancel_active())
}

#[tauri::command]
pub fn update_restart_app(app: AppHandle) -> AppResult<()> {
    restart_after_update(&app)
}
