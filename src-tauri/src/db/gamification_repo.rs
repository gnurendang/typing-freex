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
use serde::{Deserialize, Serialize};

use crate::db::collect_rows;
use crate::db::migrate::chrono_now_iso;
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AchievementDto {
    pub achievement_id: String,
    pub category: String,
    pub current_value: i64,
    pub target_value: i64,
    pub tier: i32,
    pub unlocked: bool,
    pub unlocked_at: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AchievementUpdateDto {
    pub achievement_id: String,
    pub current_value: i64,
    pub target_value: i64,
    pub tier: i32,
    pub unlocked: bool,
    pub unlocked_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AchievementSeedDto {
    pub achievement_id: String,
    pub category: String,
    pub target_value: i64,
    pub tier: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AdvancementDto {
    pub advancement_id: String,
    pub category: String,
    pub rank: i32,
    pub unlocked: bool,
    pub unlocked_at: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AdvancementUpdateDto {
    pub advancement_id: String,
    pub unlocked: bool,
    pub unlocked_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AdvancementSeedDto {
    pub advancement_id: String,
    pub category: String,
    pub rank: i32,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TrackingStateEntry {
    pub key: String,
    pub value: i64,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TrackingStateUpdateDto {
    pub key: String,
    pub value: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct TrophyShowcaseDto {
    pub slot: i32,
    pub item_id: Option<String>,
    pub item_type: Option<String>,
    pub pinned_at: Option<String>,
}

pub fn list_achievements(conn: &Connection) -> AppResult<Vec<AchievementDto>> {
    let mut stmt = conn
        .prepare(
            "SELECT achievement_id, category, current_value, target_value, tier, unlocked, unlocked_at, updated_at
             FROM achievements
             ORDER BY category, achievement_id",
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

    let rows = stmt
        .query_map([], |row| {
            let unlocked_int: i32 = row.get(5)?;
            Ok(AchievementDto {
                achievement_id: row.get(0)?,
                category: row.get(1)?,
                current_value: row.get(2)?,
                target_value: row.get(3)?,
                tier: row.get(4)?,
                unlocked: unlocked_int == 1,
                unlocked_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn batch_upsert_achievements(
    conn: &mut Connection,
    updates: Vec<AchievementUpdateDto>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(format!("Failed to begin transaction: {}", e)))?;

    {
        let mut stmt = tx
            .prepare(
                "UPDATE achievements
                 SET current_value = ?1,
                     target_value = ?2,
                     tier = ?3,
                     unlocked = ?4,
                     unlocked_at = ?5,
                     updated_at = ?6
                 WHERE achievement_id = ?7",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        for u in updates {
            let unlocked_int = if u.unlocked { 1 } else { 0 };
            stmt.execute(params![
                u.current_value,
                u.target_value,
                u.tier,
                unlocked_int,
                u.unlocked_at,
                now,
                u.achievement_id,
            ])
            .map_err(|e| {
                AppError::Database(format!(
                    "Failed to update achievement {}: {}",
                    u.achievement_id, e
                ))
            })?;
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(format!("Failed to commit batch upsert: {}", e)))?;
    Ok(())
}

pub fn seed_achievements(
    conn: &mut Connection,
    definitions: Vec<AchievementSeedDto>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(format!("Failed to begin transaction: {}", e)))?;

    {
        let mut stmt = tx
            .prepare(
                "INSERT OR IGNORE INTO achievements (
                    achievement_id, category, current_value, target_value, tier, unlocked, unlocked_at, updated_at
                 ) VALUES (?1, ?2, 0, ?3, ?4, 0, NULL, ?5)",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        for def in definitions {
            stmt.execute(params![
                def.achievement_id,
                def.category,
                def.target_value,
                def.tier,
                now,
            ])
            .map_err(|e| {
                AppError::Database(format!(
                    "Failed to seed achievement {}: {}",
                    def.achievement_id, e
                ))
            })?;
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(format!("Failed to commit seed: {}", e)))?;
    Ok(())
}

pub fn list_advancements(conn: &Connection) -> AppResult<Vec<AdvancementDto>> {
    let mut stmt = conn
        .prepare(
            "SELECT advancement_id, category, rank, unlocked, unlocked_at, updated_at
             FROM advancements
             ORDER BY category, advancement_id",
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

    let rows = stmt
        .query_map([], |row| {
            let unlocked_int: i32 = row.get(3)?;
            Ok(AdvancementDto {
                advancement_id: row.get(0)?,
                category: row.get(1)?,
                rank: row.get(2)?,
                unlocked: unlocked_int == 1,
                unlocked_at: row.get(4)?,
                updated_at: row.get(5)?,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn batch_upsert_advancements(
    conn: &mut Connection,
    updates: Vec<AdvancementUpdateDto>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(format!("Failed to begin transaction: {}", e)))?;

    {
        let mut stmt = tx
            .prepare(
                "UPDATE advancements
                 SET unlocked = ?1,
                     unlocked_at = ?2,
                     updated_at = ?3
                 WHERE advancement_id = ?4",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        for u in updates {
            let unlocked_int = if u.unlocked { 1 } else { 0 };
            stmt.execute(params![unlocked_int, u.unlocked_at, now, u.advancement_id])
                .map_err(|e| {
                    AppError::Database(format!(
                        "Failed to update advancement {}: {}",
                        u.advancement_id, e
                    ))
                })?;
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(format!("Failed to commit batch upsert: {}", e)))?;
    Ok(())
}

pub fn seed_advancements(
    conn: &mut Connection,
    definitions: Vec<AdvancementSeedDto>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(format!("Failed to begin transaction: {}", e)))?;

    {
        let mut stmt = tx
            .prepare(
                "INSERT OR IGNORE INTO advancements (
                    advancement_id, category, rank, unlocked, unlocked_at, updated_at
                 ) VALUES (?1, ?2, ?3, 0, NULL, ?4)",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        for def in definitions {
            stmt.execute(params![def.advancement_id, def.category, def.rank, now])
                .map_err(|e| {
                    AppError::Database(format!(
                        "Failed to seed advancement {}: {}",
                        def.advancement_id, e
                    ))
                })?;
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(format!("Failed to commit seed: {}", e)))?;
    Ok(())
}

pub fn load_tracking_state(conn: &Connection) -> AppResult<Vec<TrackingStateEntry>> {
    let mut stmt = conn
        .prepare("SELECT key, value, updated_at FROM tracking_state ORDER BY key")
        .map_err(|e| AppError::Database(e.to_string()))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(TrackingStateEntry {
                key: row.get(0)?,
                value: row.get(1)?,
                updated_at: row.get(2)?,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn save_tracking_state(
    conn: &mut Connection,
    entries: Vec<TrackingStateUpdateDto>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(format!("Failed to begin transaction: {}", e)))?;

    {
        let mut stmt = tx
            .prepare(
                "INSERT INTO tracking_state (key, value, updated_at)
                 VALUES (?1, ?2, ?3)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        for item in entries {
            stmt.execute(params![item.key, item.value, now]).map_err(|e| {
                AppError::Database(format!("Failed to save tracking state {}: {}", item.key, e))
            })?;
        }
    }

    tx.commit().map_err(|e| {
        AppError::Database(format!("Failed to commit tracking state save: {}", e))
    })?;
    Ok(())
}

pub fn get_trophy_showcase(conn: &Connection) -> AppResult<Vec<TrophyShowcaseDto>> {
    let mut slots_map = HashMap::new();

    let mut stmt = conn
        .prepare("SELECT slot, item_id, item_type, pinned_at FROM trophy_showcase ORDER BY slot")
        .map_err(|e| AppError::Database(e.to_string()))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(TrophyShowcaseDto {
                slot: row.get(0)?,
                item_id: row.get(1)?,
                item_type: row.get(2)?,
                pinned_at: row.get(3)?,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    for item in collect_rows(rows)? {
        slots_map.insert(item.slot, item);
    }

    let mut result = Vec::with_capacity(7);
    for slot in 1..=7 {
        if let Some(entry) = slots_map.remove(&slot) {
            result.push(entry);
        } else {
            result.push(TrophyShowcaseDto {
                slot,
                item_id: None,
                item_type: None,
                pinned_at: None,
            });
        }
    }

    Ok(result)
}

pub fn set_trophy_showcase(
    conn: &mut Connection,
    slot: i32,
    item_id: Option<String>,
    item_type: Option<String>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(e.to_string()))?;

    match (item_id, item_type) {
        (Some(ref id), Some(ref itype)) => {
            let is_unlocked: bool = match itype.as_str() {
                "achievement" => tx
                    .query_row(
                        "SELECT (unlocked = 1 OR tier > 0) FROM achievements WHERE achievement_id = ?1",
                        params![id],
                        |row| row.get(0),
                    )
                    .unwrap_or(false),
                "advancement" => tx
                    .query_row(
                        "SELECT (unlocked = 1) FROM advancements WHERE advancement_id = ?1",
                        params![id],
                        |row| row.get(0),
                    )
                    .unwrap_or(false),
                _ => {
                    return Err(AppError::Validation(format!(
                        "Invalid item_type '{}': must be 'achievement' or 'advancement'",
                        itype
                    )));
                }
            };

            if !is_unlocked {
                return Err(AppError::Validation(
                    "Cannot pin a locked trophy to showcase".to_string(),
                ));
            }

            tx.execute(
                "DELETE FROM trophy_showcase WHERE item_id = ?1 AND slot != ?2",
                params![id, slot],
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

            tx.execute(
                "INSERT INTO trophy_showcase (slot, item_id, item_type, pinned_at)
                 VALUES (?1, ?2, ?3, ?4)
                 ON CONFLICT(slot) DO UPDATE SET item_id = excluded.item_id, item_type = excluded.item_type, pinned_at = excluded.pinned_at",
                params![slot, id, itype, now],
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        }
        (None, None) => {
            tx.execute("DELETE FROM trophy_showcase WHERE slot = ?1", params![slot])
                .map_err(|e| AppError::Database(e.to_string()))?;
        }
        (Some(_), None) | (None, Some(_)) => {
            return Err(AppError::Validation(
                "Both item_id and item_type must be provided together or both omitted".to_string(),
            ));
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(e.to_string()))?;
    Ok(())
}
