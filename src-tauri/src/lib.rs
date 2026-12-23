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

pub mod audio;
pub mod commands;
pub mod content_pack_codec;
pub mod db;
pub mod domain;
pub mod error;
pub mod logger;
pub mod platform;
pub mod text_import;

use commands::achievements::*;
use commands::advancements::*;
use commands::audio::*;
use commands::backup::*;
use commands::content::*;
use commands::custom_text::*;
use commands::external::*;
use commands::learning::*;
use commands::profile::*;
use commands::results::*;
use commands::settings::*;
use commands::stats::*;
use commands::tracking_state::*;
use commands::trophy_showcase::*;
use commands::update::*;
use commands::window::*;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    #[cfg(target_os = "linux")]
    platform::linux_webview::apply_linux_webview_env_policy();

    let builder = tauri::Builder::default().plugin(tauri_plugin_single_instance::init(
        |app, _args, _cwd| {
            use tauri::Manager;
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        },
    ));

    #[cfg(all(debug_assertions, feature = "mcp-dev"))]
    let builder = {
        use tauri_plugin_mcp_bridge::Builder as McpBridgeBuilder;
        builder.plugin(
            McpBridgeBuilder::new()
                .bind_address("127.0.0.1")
                .build(),
        )
    };

    use tauri_plugin_window_state::StateFlags;

    builder
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    StateFlags::SIZE
                        | StateFlags::POSITION
                        | StateFlags::MAXIMIZED
                        | StateFlags::FULLSCREEN,
                )
                .build(),
        )
        .setup(|app| {
            use tauri::Manager;
            let app_data_dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("Failed to resolve application data directory: {e}"))?;

            db::legacy_migrate::migrate_legacy_app_data_dir(&app_data_dir);

            let _ = logger::FileLogger::init_runtime(&app_data_dir, true);
            log_info!("init", "Starting Typing FreeX v{}", env!("CARGO_PKG_VERSION"));

            let db_manager = db::manager::DatabaseManager::new(app_data_dir).map_err(|e| {
                log_error!("init", "Failed to initialize DatabaseManager: {:?}", e);
                format!("Failed to initialize DatabaseManager: {e:?}")
            })?;

            if db_manager.get_active_profile().unwrap_or(None).is_none() {
                let profiles = db_manager.list_profiles().unwrap_or_default();
                if let Some(first) = profiles.first() {
                    if let Err(e) = db_manager.switch_profile(&first.uuid) {
                        log_error!("init", "Failed to switch to initial profile {}: {}", first.uuid, e);
                    }
                } else if let Err(e) = db_manager.create_profile("Default", "default") {
                    log_error!("init", "Failed to create default profile: {}", e);
                }
            }

            app.manage(db_manager);

            let audio_engine = audio::AudioEngine::new();
            app.manage(audio_engine);

            app.manage(platform::updater_service::UpdaterState::default());

            platform::window_chrome::apply_initial_window_chrome(app.handle());
            platform::window_icon::apply_runtime_window_icon(app.handle());

            let reveal_state = WindowRevealState::new();
            let reveal_guard = reveal_state.clone();
            let reveal_app = app.handle().clone();
            app.manage(reveal_state);

            // Fail-safe reveal guard: wakes immediately when frontend calls `window_reveal_main`,
            // or reveals after 2500ms if WebView boot fails so the process is never stuck hidden.
            let _ = std::thread::Builder::new()
                .name("window-reveal-guard".into())
                .spawn(move || {
                    if !reveal_guard.wait_or_timeout(std::time::Duration::from_millis(2500))
                        && let Some(window) = reveal_app.get_webview_window("main")
                        && !window.is_visible().unwrap_or(true)
                    {
                        log_warn!("init", "Fail-safe timer revealed main window after 2500ms timeout");
                        let _ = window.show();
                        let _ = window.set_focus();
                    }
                });

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // Audio commands
            audio_register_bundled_sample,
            audio_register_sample_raw,
            audio_register_sample,
            audio_play,
            audio_set_volume,
            audio_clear,
            audio_status,
            audio_rebuild_stream,
            // Profile commands
            profile_list,
            profile_create,
            profile_rename,
            profile_delete,
            profile_switch,
            profile_get_active,
            // Result commands
            result_save,
            result_list,
            result_get,
            result_delete,
            // Stats commands
            stats_summary,
            stats_series,
            stats_key_heatmap,
            stats_personal_bests,
            stats_daily_activity,
            // Settings commands
            settings_get,
            settings_set,
            // Content commands
            content_list_languages,
            content_get_wordlist,
            content_get_quotes,
            // Custom text commands
            custom_text_list,
            custom_text_get,
            custom_text_create,
            custom_text_update,
            custom_text_delete,
            custom_text_duplicate,
            custom_text_revisions,
            custom_text_restore,
            custom_text_revision_diff,
            custom_text_mark_used,
            custom_text_import_pick,
            custom_text_import_reencode,
            custom_text_import_commit,
            custom_text_import_cancel,
            custom_text_export,
            custom_text_export_to_file,
            // Database & Backup commands
            db_backup_export,
            db_import_pick,
            db_import_commit,
            db_integrity_check,
            // Window commands
            window_reveal_main,
            window_set_compact,
            window_get_chrome_info,
            // External allowlisted URL commands
            external_open_url,
            // Update checker, capability & Rust-only official updater commands
            update_get_distribution,
            update_check_latest,
            update_get_capability,
            update_download_and_install,
            update_cancel_install,
            update_restart_app,
            // Achievement, Advancement, State & Trophy commands
            achievement_list,
            achievement_batch_upsert,
            achievement_seed,
            advancement_list,
            advancement_batch_upsert,
            advancement_seed,
            tracking_state_load,
            tracking_state_save,
            trophy_showcase_get,
            trophy_showcase_set,
            // Learning Mode commands
            learning_progress_list,
            learning_progress_save,
            learning_key_mastery_list,
            learning_key_mastery_save,
            learning_certificate_list,
            learning_certificate_save,
            learning_progress_reset,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
