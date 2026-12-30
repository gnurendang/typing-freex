// Typing FreeX — Offline Typing Test Engine
// Copyright (C) 2026 Typing FreeX Contributors
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, version 3 of the License.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

//! Rust-only official `tauri-plugin-updater` 2.14.1 adapter.
//! Exposes zero WebView `updater:*` permissions, enforces `requireSignedVersion`,
//! streams throttled real byte progress over `Channel`, checkpoints SQLite WAL
//! safely before install/restart, and supports cooperative download cancellation.

use crate::db::manager::DatabaseManager;
use crate::error::{AppError, AppResult};
use crate::platform::update_checker::current_runtime_distribution;
use crate::platform::updater_policy::{
    InAppUpdateCapabilityInfo, classify_updater_error, compute_progress_percent,
    is_strictly_newer_semver, is_valid_pubkey_string, matches_expected_version,
    probe_updater_capability, should_emit_progress,
};
use serde::Serialize;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::ipc::Channel;
use tauri::{AppHandle, Manager};
use tauri_plugin_updater::UpdaterExt;

/// Total download timeout (5 minutes) so slow links still complete 11-25 MB bundles.
const UPDATER_DOWNLOAD_TIMEOUT_SECS: u64 = 300;
/// macOS stays disabled by default while builds are ad-hoc signed (`signingIdentity: "-"`).
const MACOS_UPDATER_ENABLED: bool = false;

#[derive(Debug, Clone, Serialize)]
pub struct UpdateProgressEvent {
    pub phase: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub percent: Option<u8>,
    pub error_code: Option<String>,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct UpdateInstallResult {
    pub status: String,
    pub version: Option<String>,
    pub auto_restarting: bool,
    pub error_code: Option<String>,
    pub error_message: Option<String>,
}

#[derive(Clone, Default)]
pub struct UpdaterState {
    in_flight: Arc<AtomicBool>,
    cancelled: Arc<AtomicBool>,
    pending_restart: Arc<AtomicBool>,
    abort_handle: Arc<Mutex<Option<tauri::async_runtime::JoinHandle<()>>>>,
}

impl UpdaterState {
    fn try_begin(&self) -> bool {
        if self
            .in_flight
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .is_err()
        {
            return false;
        }
        self.cancelled.store(false, Ordering::SeqCst);
        true
    }

    fn finish(&self) {
        if let Ok(mut guard) = self.abort_handle.lock() {
            *guard = None;
        }
        self.in_flight.store(false, Ordering::SeqCst);
    }

    fn set_active_handle(&self, handle: tauri::async_runtime::JoinHandle<()>) {
        if let Ok(mut guard) = self.abort_handle.lock() {
            *guard = Some(handle);
        }
    }

    pub fn cancel_active(&self) -> bool {
        if !self.in_flight.load(Ordering::SeqCst) {
            return false;
        }
        self.cancelled.store(true, Ordering::SeqCst);
        if let Ok(mut guard) = self.abort_handle.lock()
            && let Some(handle) = guard.take()
        {
            handle.abort();
        }
        true
    }
}

/// Checks `tauri.conf.json` `plugins.updater.pubkey` without decoding or panicking.
pub fn is_pubkey_configured(app: &AppHandle) -> bool {
    app.config()
        .plugins
        .0
        .get("updater")
        .and_then(|cfg| cfg.get("pubkey"))
        .and_then(|v| v.as_str())
        .map(is_valid_pubkey_string)
        .unwrap_or(false)
}

/// Returns honest runtime capability information for the current OS/format.
pub fn current_updater_capability(app: &AppHandle) -> InAppUpdateCapabilityInfo {
    let dist = current_runtime_distribution();
    probe_updater_capability(&dist, is_pubkey_configured(app), MACOS_UPDATER_ENABLED)
}

fn emit_event(channel: &Channel<UpdateProgressEvent>, event: UpdateProgressEvent) {
    let _ = channel.send(event);
}

fn make_error_result(code: &'static str, message: String) -> UpdateInstallResult {
    UpdateInstallResult {
        status: "error".to_string(),
        version: None,
        auto_restarting: false,
        error_code: Some(code.to_string()),
        error_message: Some(message),
    }
}

/// Downloads, cryptographically verifies (Minisign + signed version), checkpoints SQLite WAL,
/// and installs the latest matching release artifact via `tauri-plugin-updater`.
pub async fn download_and_install_update(
    app: AppHandle,
    state: UpdaterState,
    expected_version: Option<String>,
    on_progress: Channel<UpdateProgressEvent>,
) -> AppResult<UpdateInstallResult> {
    let capability = current_updater_capability(&app);
    if !capability.supported {
        return Err(AppError::Validation(format!(
            "In-app updates are unavailable on this distribution ({}).",
            capability.reason
        )));
    }

    let Some(target_key) = capability.target_key else {
        return Err(AppError::Validation(
            "Unable to resolve updater target key.".to_string(),
        ));
    };

    if !state.try_begin() {
        return Err(AppError::Conflict(
            "An update download is already in progress.".to_string(),
        ));
    }

    let result = run_update_pipeline(app, state.clone(), target_key, expected_version, on_progress)
        .await;
    state.finish();
    result
}

async fn run_update_pipeline(
    app: AppHandle,
    state: UpdaterState,
    target_key: String,
    expected_version: Option<String>,
    on_progress: Channel<UpdateProgressEvent>,
) -> AppResult<UpdateInstallResult> {
    if let Some(ref wanted) = expected_version {
        crate::log_info!("update", "Starting manual in-app update targeting {wanted}");
    }
    emit_event(
        &on_progress,
        UpdateProgressEvent {
            phase: "starting".to_string(),
            downloaded_bytes: 0,
            total_bytes: None,
            percent: None,
            error_code: None,
            error_message: None,
        },
    );

    let db_for_exit = app.state::<DatabaseManager>().inner().clone();
    let app_for_exit = app.clone();

    let updater = match app
        .updater_builder()
        .target(target_key)
        .timeout(Duration::from_secs(UPDATER_DOWNLOAD_TIMEOUT_SECS))
        .on_before_exit(move || {
            db_for_exit.checkpoint_all_for_exit();
            app_for_exit.cleanup_before_exit();
        })
        .build()
    {
        Ok(u) => u,
        Err(err) => {
            let msg = err.to_string();
            let code = classify_updater_error(&msg);
            emit_event(
                &on_progress,
                UpdateProgressEvent {
                    phase: "error".to_string(),
                    downloaded_bytes: 0,
                    total_bytes: None,
                    percent: None,
                    error_code: Some(code.to_string()),
                    error_message: Some(msg.clone()),
                },
            );
            return Ok(make_error_result(code, msg));
        }
    };

    let (check_tx, check_rx) = std::sync::mpsc::channel();
    let check_handle = tauri::async_runtime::spawn(async move {
        let res = updater.check().await;
        let _ = check_tx.send(res);
    });
    state.set_active_handle(check_handle);

    let check_outcome = tauri::async_runtime::spawn_blocking(move || check_rx.recv())
        .await
        .map_err(|e| AppError::Internal(format!("Updater check task join failed: {e}")))?;

    if state.cancelled.load(Ordering::SeqCst) {
        emit_event(
            &on_progress,
            UpdateProgressEvent {
                phase: "cancelled".to_string(),
                downloaded_bytes: 0,
                total_bytes: None,
                percent: None,
                error_code: None,
                error_message: None,
            },
        );
        return Ok(UpdateInstallResult {
            status: "cancelled".to_string(),
            version: None,
            auto_restarting: false,
            error_code: None,
            error_message: None,
        });
    }

    let update = match check_outcome {
        Ok(Ok(Some(upd))) => upd,
        Ok(Ok(None)) => {
            return Ok(UpdateInstallResult {
                status: "up_to_date".to_string(),
                version: None,
                auto_restarting: false,
                error_code: None,
                error_message: None,
            });
        }
        Ok(Err(err)) => {
            let msg = err.to_string();
            let code = classify_updater_error(&msg);
            emit_event(
                &on_progress,
                UpdateProgressEvent {
                    phase: "error".to_string(),
                    downloaded_bytes: 0,
                    total_bytes: None,
                    percent: None,
                    error_code: Some(code.to_string()),
                    error_message: Some(msg.clone()),
                },
            );
            return Ok(make_error_result(code, msg));
        }
        Err(_) => {
            emit_event(
                &on_progress,
                UpdateProgressEvent {
                    phase: "cancelled".to_string(),
                    downloaded_bytes: 0,
                    total_bytes: None,
                    percent: None,
                    error_code: None,
                    error_message: None,
                },
            );
            return Ok(UpdateInstallResult {
                status: "cancelled".to_string(),
                version: None,
                auto_restarting: false,
                error_code: None,
                error_message: None,
            });
        }
    };

    if !matches_expected_version(expected_version.as_deref(), &update.version) {
        let wanted = expected_version.as_deref().unwrap_or_default();
        let msg = format!(
            "Update version mismatch: expected '{}', manifest offered '{}'.",
            wanted, update.version
        );
        emit_event(
            &on_progress,
            UpdateProgressEvent {
                phase: "error".to_string(),
                downloaded_bytes: 0,
                total_bytes: None,
                percent: None,
                error_code: Some("version_mismatch".to_string()),
                error_message: Some(msg.clone()),
            },
        );
        return Ok(make_error_result("version_mismatch", msg));
    }

    if !is_strictly_newer_semver(&update.version, env!("CARGO_PKG_VERSION")) {
        let msg = format!(
            "Refused non-newer update version '{}' (current '{}').",
            update.version,
            env!("CARGO_PKG_VERSION")
        );
        emit_event(
            &on_progress,
            UpdateProgressEvent {
                phase: "error".to_string(),
                downloaded_bytes: 0,
                total_bytes: None,
                percent: None,
                error_code: Some("version_mismatch".to_string()),
                error_message: Some(msg.clone()),
            },
        );
        return Ok(make_error_result("version_mismatch", msg));
    }

    let target_version = update.version.clone();
    let progress_channel = on_progress.clone();
    let start_instant = Instant::now();
    let last_emit_ms = Arc::new(Mutex::new(0u128));
    let last_emit_bytes = Arc::new(Mutex::new(0u64));
    let total_downloaded = Arc::new(Mutex::new(0u64));
    let known_total = Arc::new(Mutex::new(None::<u64>));
    let started_emitted = Arc::new(AtomicBool::new(false));

    let dl_channel = progress_channel.clone();
    let dl_last_ms = last_emit_ms.clone();
    let dl_last_bytes = last_emit_bytes.clone();
    let dl_total_bytes = total_downloaded.clone();
    let dl_known_total = known_total.clone();
    let dl_started = started_emitted.clone();
    let finish_channel = progress_channel.clone();
    let finish_total = total_downloaded.clone();
    let finish_known = known_total.clone();

    let (dl_tx, dl_rx) = std::sync::mpsc::channel();
    let dl_handle = tauri::async_runtime::spawn(async move {
        let res = update
            .download(
                move |chunk_length, content_length| {
                    let mut acc = dl_total_bytes.lock().unwrap_or_else(|e| e.into_inner());
                    *acc = acc.saturating_add(chunk_length as u64);
                    let current = *acc;
                    drop(acc);

                    let mut tot = dl_known_total.lock().unwrap_or_else(|e| e.into_inner());
                    if content_length.is_some() {
                        *tot = content_length;
                    }
                    let total_opt = *tot;
                    drop(tot);

                    if !dl_started.swap(true, Ordering::SeqCst) {
                        emit_event(
                            &dl_channel,
                            UpdateProgressEvent {
                                phase: "downloading".to_string(),
                                downloaded_bytes: 0,
                                total_bytes: total_opt,
                                percent: compute_progress_percent(0, total_opt),
                                error_code: None,
                                error_message: None,
                            },
                        );
                    }

                    let elapsed_ms = start_instant.elapsed().as_millis();
                    let mut prev_ms = dl_last_ms.lock().unwrap_or_else(|e| e.into_inner());
                    let mut prev_bytes = dl_last_bytes.lock().unwrap_or_else(|e| e.into_inner());

                    if should_emit_progress(
                        *prev_bytes,
                        elapsed_ms.saturating_sub(*prev_ms),
                        current,
                        total_opt,
                    ) {
                        *prev_ms = elapsed_ms;
                        *prev_bytes = current;
                        emit_event(
                            &dl_channel,
                            UpdateProgressEvent {
                                phase: "downloading".to_string(),
                                downloaded_bytes: current,
                                total_bytes: total_opt,
                                percent: compute_progress_percent(current, total_opt),
                                error_code: None,
                                error_message: None,
                            },
                        );
                    }
                },
                move || {
                    let downloaded = *finish_total.lock().unwrap_or_else(|e| e.into_inner());
                    let total_opt = *finish_known.lock().unwrap_or_else(|e| e.into_inner());
                    emit_event(
                        &finish_channel,
                        UpdateProgressEvent {
                            phase: "verifying".to_string(),
                            downloaded_bytes: downloaded,
                            total_bytes: total_opt.or(Some(downloaded)),
                            percent: Some(100),
                            error_code: None,
                            error_message: None,
                        },
                    );
                },
            )
            .await
            .map(|bytes| (update, bytes));
        let _ = dl_tx.send(res);
    });
    state.set_active_handle(dl_handle);

    let dl_outcome = tauri::async_runtime::spawn_blocking(move || dl_rx.recv())
        .await
        .map_err(|e| AppError::Internal(format!("Updater download task join failed: {e}")))?;

    let downloaded_now = *total_downloaded.lock().unwrap_or_else(|e| e.into_inner());
    let total_now = *known_total.lock().unwrap_or_else(|e| e.into_inner());

    if state.cancelled.load(Ordering::SeqCst) {
        emit_event(
            &on_progress,
            UpdateProgressEvent {
                phase: "cancelled".to_string(),
                downloaded_bytes: downloaded_now,
                total_bytes: total_now,
                percent: compute_progress_percent(downloaded_now, total_now),
                error_code: None,
                error_message: None,
            },
        );
        return Ok(UpdateInstallResult {
            status: "cancelled".to_string(),
            version: Some(target_version),
            auto_restarting: false,
            error_code: None,
            error_message: None,
        });
    }

    let (verified_update, bytes) = match dl_outcome {
        Ok(Ok(pair)) => pair,
        Ok(Err(err)) => {
            let msg = err.to_string();
            let code = classify_updater_error(&msg);
            emit_event(
                &on_progress,
                UpdateProgressEvent {
                    phase: "error".to_string(),
                    downloaded_bytes: downloaded_now,
                    total_bytes: total_now,
                    percent: compute_progress_percent(downloaded_now, total_now),
                    error_code: Some(code.to_string()),
                    error_message: Some(msg.clone()),
                },
            );
            return Ok(make_error_result(code, msg));
        }
        Err(_) => {
            emit_event(
                &on_progress,
                UpdateProgressEvent {
                    phase: "cancelled".to_string(),
                    downloaded_bytes: downloaded_now,
                    total_bytes: total_now,
                    percent: compute_progress_percent(downloaded_now, total_now),
                    error_code: None,
                    error_message: None,
                },
            );
            return Ok(UpdateInstallResult {
                status: "cancelled".to_string(),
                version: Some(target_version),
                auto_restarting: false,
                error_code: None,
                error_message: None,
            });
        }
    };

    // Keep DB handles open during install so a cancelled pkexec dialog never crashes the app.
    app.state::<DatabaseManager>().checkpoint_all_passive();

    emit_event(
        &on_progress,
        UpdateProgressEvent {
            phase: "installing".to_string(),
            downloaded_bytes: bytes.len() as u64,
            total_bytes: total_now.or(Some(bytes.len() as u64)),
            percent: Some(100),
            error_code: None,
            error_message: None,
        },
    );

    let install_result =
        tauri::async_runtime::spawn_blocking(move || verified_update.install(bytes))
            .await
            .map_err(|e| AppError::Internal(format!("Updater install task join failed: {e}")))?;

    if let Err(err) = install_result {
        let msg = err.to_string();
        let code = classify_updater_error(&msg);
        emit_event(
            &on_progress,
            UpdateProgressEvent {
                phase: "error".to_string(),
                downloaded_bytes: downloaded_now,
                total_bytes: total_now,
                percent: Some(100),
                error_code: Some(code.to_string()),
                error_message: Some(msg.clone()),
            },
        );
        return Ok(make_error_result(code, msg));
    }

    state.pending_restart.store(true, Ordering::SeqCst);
    emit_event(
        &on_progress,
        UpdateProgressEvent {
            phase: "ready_to_restart".to_string(),
            downloaded_bytes: downloaded_now,
            total_bytes: total_now.or(Some(downloaded_now)),
            percent: Some(100),
            error_code: None,
            error_message: None,
        },
    );

    Ok(UpdateInstallResult {
        status: "ready_to_restart".to_string(),
        version: Some(target_version),
        auto_restarting: cfg!(target_os = "windows"),
        error_code: None,
        error_message: None,
    })
}

/// Flushes SQLite WAL frames cleanly and restarts the application onto the updated binary.
pub fn restart_after_update(app: &AppHandle) -> ! {
    app.state::<DatabaseManager>().checkpoint_all_for_exit();
    app.restart();
}
