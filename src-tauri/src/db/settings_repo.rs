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

use std::collections::HashMap;
use rusqlite::{params, Connection};

use crate::db::manager::DatabaseManager;
use crate::db::migrate::chrono_now_iso;
use crate::db::registry::{get_all_app_settings, set_app_setting};
use crate::domain::settings::validate_setting;
use crate::error::{AppError, AppResult};

fn read_all_profile_settings(conn: &Connection) -> AppResult<HashMap<String, String>> {
    let mut stmt = conn
        .prepare("SELECT key, value FROM setting")
        .map_err(|e| AppError::Database(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|e| AppError::Database(e.to_string()))?;
    let mut map = HashMap::new();
    for pair in rows.flatten() {
        map.insert(pair.0, pair.1);
    }
    Ok(map)
}

pub fn get_settings(
    manager: &DatabaseManager,
    keys: &[String],
) -> AppResult<HashMap<String, String>> {
    if keys.is_empty() {
        return Ok(HashMap::new());
    }

    let need_profile = keys.iter().any(|k| !k.starts_with("app."));
    let profile_map: HashMap<String, String> = if need_profile {
        manager
            .with_active_profile(|_uuid, conn| read_all_profile_settings(conn))
            .unwrap_or_default()
    } else {
        HashMap::new()
    };

    let need_registry = keys.iter().any(|k| {
        k.starts_with("app.")
            || ((k == "ui.theme" || k == "ui.locale") && !profile_map.contains_key(k))
    });

    let registry_map: HashMap<String, String> = if need_registry {
        manager.with_registry(get_all_app_settings)?
    } else {
        HashMap::new()
    };

    let mut results = HashMap::with_capacity(keys.len());
    for key in keys {
        if key.starts_with("app.") {
            if let Some(val) = registry_map.get(key) {
                results.insert(key.clone(), val.clone());
            }
        } else if let Some(val) = profile_map.get(key) {
            results.insert(key.clone(), val.clone());
        } else if (key == "ui.theme" || key == "ui.locale")
            && let Some(global_val) = registry_map.get(key)
        {
            results.insert(key.clone(), global_val.clone());
        }
    }

    Ok(results)
}

pub fn set_settings(
    manager: &DatabaseManager,
    entries: &HashMap<String, String>,
) -> AppResult<()> {
    // 1. Validate all entries upfront before modifying any database state
    for (key, value) in entries {
        validate_setting(key, value)?;
    }

    let now = chrono_now_iso();

    // 2. Write global/fallback settings to registry
    for (key, value) in entries {
        if key.starts_with("app.") || key == "ui.theme" || key == "ui.locale" {
            manager.with_registry(|conn| set_app_setting(conn, key, value))?;
        }
    }

    // 3. Write profile-scoped settings atomically in a single transaction
    let profile_entries: Vec<(&String, &String)> = entries
        .iter()
        .filter(|(k, _)| !k.starts_with("app."))
        .collect();

    if !profile_entries.is_empty() {
        let res = manager.with_active_profile_mut(|_uuid, conn| {
            let tx = conn.transaction().map_err(|e| {
                AppError::Database(format!("Failed to begin settings transaction: {}", e))
            })?;

            for (key, value) in &profile_entries {
                tx.execute(
                    "INSERT INTO setting (key, value, updated_at) VALUES (?1, ?2, ?3)
                     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
                    params![key, value, now],
                )
                .map_err(|e| AppError::Database(format!("Failed to save setting {}: {}", key, e)))?;
            }

            tx.commit().map_err(|e| {
                AppError::Database(format!("Failed to commit settings transaction: {}", e))
            })?;
            Ok(())
        });

        if let Err(err) = res {
            let only_global_ui = profile_entries
                .iter()
                .all(|(k, _)| *k == "ui.theme" || *k == "ui.locale");
            match err {
                AppError::NotFound(_) if only_global_ui => {}
                other => return Err(other),
            }
        }
    }

    Ok(())
}
