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

use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

use crate::db::collect_rows;
use crate::domain::results::TestResultDto;
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, Deserialize)]
pub struct SaveResultResponse {
    pub id: i64,
    pub uuid: String,
    pub is_personal_best: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ResultSummaryDto {
    pub id: i64,
    pub uuid: String,
    pub mode: String,
    pub mode_variant: String,
    pub language: String,
    pub wpm: f64,
    pub raw_wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    pub duration_seconds: f64,
    pub completed_at: String,
    pub difficulty: Option<String>,
}

pub fn save_completed_result(
    conn: &mut Connection,
    result: TestResultDto,
) -> AppResult<SaveResultResponse> {
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(e.to_string()))?;

    tx.execute(
        "INSERT INTO test_result (
            uuid, mode, mode_variant, language, wpm, raw_wpm, accuracy, consistency,
            duration_seconds, character_count, keystroke_count, correct_keystrokes,
            error_keystrokes, completed_at, is_completed, payload_json, payload_version
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, 1)",
        params![
            result.uuid,
            result.mode,
            result.mode_variant,
            result.language,
            result.wpm,
            result.raw_wpm,
            result.accuracy,
            result.consistency,
            result.duration_seconds,
            result.character_count,
            result.keystroke_count,
            result.correct_keystrokes,
            result.error_keystrokes,
            result.completed_at,
            if result.is_completed { 1 } else { 0 },
            result.payload_json,
        ],
    )
    .map_err(|e| AppError::Database(format!("Failed to insert test_result: {}", e)))?;

    let result_id = tx.last_insert_rowid();

    let mut is_pb = false;
    let is_analytics_mode = result.mode != "custom";
    let parsed_payload = if is_analytics_mode {
        serde_json::from_str::<serde_json::Value>(&result.payload_json).ok()
    } else {
        None
    };

    if is_analytics_mode && result.is_completed {
        let difficulty: String = parsed_payload
            .as_ref()
            .and_then(|v| {
                v.get("config")
                    .and_then(|c| c.get("difficulty"))
                    .and_then(|d| d.as_str().map(String::from))
            })
            .unwrap_or_else(|| "normal".to_string());

        let prev_best_wpm: Option<f64> = tx
            .query_row(
                "SELECT MAX(wpm) FROM test_result
                 WHERE mode = ?1 AND mode_variant = ?2 AND language = ?3
                   AND COALESCE(json_extract(payload_json, '$.config.difficulty'), 'normal') = ?4
                   AND is_completed = 1 AND id != ?5",
                params![
                    result.mode,
                    result.mode_variant,
                    result.language,
                    difficulty,
                    result_id
                ],
                |row| row.get(0),
            )
            .ok();

        if prev_best_wpm.is_none_or(|best| result.wpm > best) {
            is_pb = true;
        }
    }

    if is_analytics_mode
        && let Some(ref val) = parsed_payload
        && let Some(key_stats) = val.get("keyStats").and_then(|k| k.as_object())
    {
        for (k, stat) in key_stats {
            let total = stat.get("total").and_then(|v| v.as_i64()).unwrap_or(0);
            let errors = stat.get("errors").and_then(|v| v.as_i64()).unwrap_or(0);
            let latency = stat
                .get("totalLatencyMs")
                .and_then(|v| v.as_i64())
                .unwrap_or(0);
            if total > 0 {
                tx.execute(
                    "INSERT INTO key_stat (key_char, total_attempts, total_errors, total_latency_ms, updated_at)
                     VALUES (?1, ?2, ?3, ?4, ?5)
                     ON CONFLICT(key_char) DO UPDATE SET
                        total_attempts = key_stat.total_attempts + excluded.total_attempts,
                        total_errors = key_stat.total_errors + excluded.total_errors,
                        total_latency_ms = key_stat.total_latency_ms + excluded.total_latency_ms,
                        updated_at = excluded.updated_at",
                    params![k, total, errors, latency, result.completed_at],
                )
                .map_err(|e| AppError::Database(format!("Failed to update key_stat: {}", e)))?;
            }
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(format!("Failed to commit result_save: {}", e)))?;

    Ok(SaveResultResponse {
        id: result_id,
        uuid: result.uuid,
        is_personal_best: is_pb,
    })
}

pub fn list_results(
    conn: &Connection,
    limit: Option<u32>,
    offset: Option<u32>,
    mode: Option<String>,
) -> AppResult<Vec<ResultSummaryDto>> {
    let limit_val = limit.unwrap_or(50).min(200);
    let offset_val = offset.unwrap_or(0);

    let mut sql = "SELECT id, uuid, mode, mode_variant, language, wpm, raw_wpm, accuracy, consistency, duration_seconds, completed_at, json_extract(payload_json, '$.config.difficulty') FROM test_result WHERE mode != 'zen' AND is_completed = 1".to_string();
    let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

    if let Some(m) = mode
        && !m.is_empty()
        && m != "all"
    {
        sql.push_str(" AND mode = ?1");
        params_vec.push(Box::new(m));
    }

    sql.push_str(&format!(
        " ORDER BY completed_at DESC LIMIT {} OFFSET {}",
        limit_val, offset_val
    ));

    let params_slice: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|b| b.as_ref()).collect();
    let mut stmt = conn
        .prepare(&sql)
        .map_err(|e| AppError::Database(e.to_string()))?;

    let rows = stmt
        .query_map(params_slice.as_slice(), |row| {
            Ok(ResultSummaryDto {
                id: row.get(0)?,
                uuid: row.get(1)?,
                mode: row.get(2)?,
                mode_variant: row.get(3)?,
                language: row.get(4)?,
                wpm: row.get(5)?,
                raw_wpm: row.get(6)?,
                accuracy: row.get(7)?,
                consistency: row.get(8)?,
                duration_seconds: row.get(9)?,
                completed_at: row.get(10)?,
                difficulty: row.get(11)?,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn get_result_by_uuid(conn: &Connection, uuid: &str) -> AppResult<Option<TestResultDto>> {
    let mut stmt = conn
        .prepare(
            "SELECT uuid, mode, mode_variant, language, wpm, raw_wpm, accuracy, consistency,
                    duration_seconds, character_count, keystroke_count, correct_keystrokes,
                    error_keystrokes, completed_at, is_completed, payload_json
             FROM test_result WHERE uuid = ?1",
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

    let result = stmt
        .query_row([uuid], |row| {
            let is_comp_i: i64 = row.get(14)?;
            Ok(TestResultDto {
                uuid: row.get(0)?,
                mode: row.get(1)?,
                mode_variant: row.get(2)?,
                language: row.get(3)?,
                wpm: row.get(4)?,
                raw_wpm: row.get(5)?,
                accuracy: row.get(6)?,
                consistency: row.get(7)?,
                duration_seconds: row.get(8)?,
                character_count: row.get(9)?,
                keystroke_count: row.get(10)?,
                correct_keystrokes: row.get(11)?,
                error_keystrokes: row.get(12)?,
                completed_at: row.get(13)?,
                is_completed: is_comp_i == 1,
                payload_json: row.get(15)?,
            })
        })
        .ok();

    Ok(result)
}

pub fn delete_results(conn: &mut Connection, uuids: &[String]) -> AppResult<()> {
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(e.to_string()))?;
    for u in uuids {
        tx.execute("DELETE FROM test_result WHERE uuid = ?1", [u])
            .map_err(|e| AppError::Database(e.to_string()))?;
    }
    tx.commit()
        .map_err(|e| AppError::Database(e.to_string()))?;
    Ok(())
}
