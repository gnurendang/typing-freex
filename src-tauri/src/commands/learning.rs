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
use crate::db::learning_repo;
use crate::db::manager::DatabaseManager;
pub use crate::domain::learning::{
    LearningCertificateDto, LearningCertificateSaveDto, LearningKeyMasteryDto,
    LearningKeyMasteryUpdateDto, LearningProgressDto, LearningProgressSaveDto,
};
use crate::domain::learning::{
    normalize_non_empty, validate_learning_certificate, validate_learning_progress,
};
use crate::error::AppResult;

#[tauri::command]
pub async fn learning_progress_list(
    manager: State<'_, DatabaseManager>,
    language: Option<String>,
) -> AppResult<Vec<LearningProgressDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        let lang_filter = language.map(|l| l.trim().to_string()).filter(|l| !l.is_empty());
        mgr.with_active_profile(|_uuid, conn| learning_repo::list_progress(conn, lang_filter.as_deref()))
    })
    .await
}

#[tauri::command]
pub async fn learning_progress_save(
    manager: State<'_, DatabaseManager>,
    entry: LearningProgressSaveDto,
) -> AppResult<LearningProgressDto> {
    let validated = validate_learning_progress(&entry)?;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_uuid, conn| learning_repo::save_progress(conn, &validated))
    })
    .await
}

#[tauri::command]
pub async fn learning_key_mastery_list(
    manager: State<'_, DatabaseManager>,
    language: Option<String>,
) -> AppResult<Vec<LearningKeyMasteryDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        let lang_filter = language.map(|l| l.trim().to_string()).filter(|l| !l.is_empty());
        mgr.with_active_profile(|_uuid, conn| {
            learning_repo::list_key_mastery(conn, lang_filter.as_deref())
        })
    })
    .await
}

#[tauri::command]
pub async fn learning_key_mastery_save(
    manager: State<'_, DatabaseManager>,
    language: String,
    entries: Vec<LearningKeyMasteryUpdateDto>,
) -> AppResult<()> {
    if entries.is_empty() {
        return Ok(());
    }
    let lang = normalize_non_empty(&language, "language")?;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_uuid, conn| {
            learning_repo::save_key_mastery(conn, &lang, entries)
        })
    })
    .await
}

#[tauri::command]
pub async fn learning_certificate_list(
    manager: State<'_, DatabaseManager>,
    language: Option<String>,
) -> AppResult<Vec<LearningCertificateDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        let lang_filter = language.map(|l| l.trim().to_string()).filter(|l| !l.is_empty());
        mgr.with_active_profile(|_uuid, conn| {
            learning_repo::list_certificates(conn, lang_filter.as_deref())
        })
    })
    .await
}

#[tauri::command]
pub async fn learning_certificate_save(
    manager: State<'_, DatabaseManager>,
    cert: LearningCertificateSaveDto,
) -> AppResult<LearningCertificateDto> {
    let validated = validate_learning_certificate(&cert)?;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_uuid, conn| learning_repo::save_certificate(conn, validated))
    })
    .await
}

#[tauri::command]
pub async fn learning_progress_reset(
    manager: State<'_, DatabaseManager>,
    language: Option<String>,
) -> AppResult<()> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        let lang_filter = language.map(|l| l.trim().to_string()).filter(|l| !l.is_empty());
        mgr.with_active_profile_mut(|_uuid, conn| {
            learning_repo::reset_learning_progress(conn, lang_filter.as_deref())
        })
    })
    .await
}
