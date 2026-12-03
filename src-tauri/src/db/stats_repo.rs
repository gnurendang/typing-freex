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

use rusqlite::Connection;
use serde::{Deserialize, Serialize};

use crate::db::collect_rows;
use crate::domain::units::wpm_to_cpm;
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatsSummary {
    pub total_tests: u64,
    pub total_time_seconds: f64,
    pub avg_wpm: f64,
    pub highest_wpm: f64,
    pub avg_accuracy: f64,
    pub avg_consistency: Option<f64>,
    pub total_words: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StatPoint {
    pub timestamp: String,
    pub wpm: f64,
    pub raw_wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    pub cpm: f64,
    pub raw_cpm: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KeyHeatmapEntry {
    pub key: String,
    pub total_presses: u64,
    pub errors: u64,
    pub error_rate: f64,
    pub avg_latency_ms: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersonalBest {
    pub mode: String,
    pub mode_variant: String,
    pub language: String,
    pub wpm: f64,
    pub cpm: f64,
    pub accuracy: f64,
    pub achieved_at: String,
    pub result_uuid: Option<String>,
    pub difficulty: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DailyActivity {
    pub date: String,
    pub tests_completed: u64,
    pub time_spent_seconds: f64,
    pub words_typed: u64,
    pub best_wpm: f64,
    pub avg_wpm: f64,
    #[serde(default)]
    pub avg_accuracy: f64,
}

pub fn query_summary(
    conn: &Connection,
    range: Option<String>,
    mode: Option<String>,
) -> AppResult<StatsSummary> {
    let mut query = String::from(
        "SELECT
            COUNT(*),
            COALESCE(SUM(duration_seconds), 0.0),
            COALESCE(AVG(wpm), 0.0),
            COALESCE(MAX(wpm), 0.0),
            COALESCE(AVG(accuracy), 0.0),
            AVG(consistency),
            COALESCE(SUM(character_count), 0) / 5
        FROM test_result
        WHERE mode NOT IN ('zen', 'custom') AND is_completed = 1",
    );

    let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

    if let Some(ref m) = mode
        && !m.is_empty()
        && m != "all"
    {
        query.push_str(" AND mode = ?");
        params_vec.push(Box::new(m.clone()));
    }

    if let Some(ref r) = range {
        match r.as_str() {
            "today" => query.push_str(" AND substr(completed_at, 1, 10) = date('now')"),
            "week" => query.push_str(
                " AND completed_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-7 days')",
            ),
            "month" => query.push_str(
                " AND completed_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')",
            ),
            _ => {}
        }
    }

    let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|b| b.as_ref()).collect();

    conn.query_row(&query, params_refs.as_slice(), |row| {
        let total_tests: i64 = row.get(0)?;
        let total_time_seconds: f64 = row.get(1)?;
        let avg_wpm: f64 = row.get(2)?;
        let highest_wpm: f64 = row.get(3)?;
        let avg_accuracy: f64 = row.get(4)?;
        let avg_consistency: Option<f64> = row.get(5)?;
        let total_words: i64 = row.get(6)?;

        Ok(StatsSummary {
            total_tests: total_tests.max(0) as u64,
            total_time_seconds: (total_time_seconds * 100.0).round() / 100.0,
            avg_wpm: (avg_wpm * 10.0).round() / 10.0,
            highest_wpm: (highest_wpm * 10.0).round() / 10.0,
            avg_accuracy: (avg_accuracy * 10.0).round() / 10.0,
            avg_consistency: avg_consistency.map(|c| (c * 10.0).round() / 10.0),
            total_words: total_words.max(0) as u64,
        })
    })
    .map_err(|e| AppError::Database(format!("Failed to compute stats summary: {}", e)))
}

fn map_stat_point_row(row: &rusqlite::Row<'_>) -> rusqlite::Result<StatPoint> {
    let timestamp: String = row.get(0)?;
    let wpm: f64 = row.get(1)?;
    let raw_wpm: f64 = row.get(2)?;
    let accuracy: f64 = row.get(3)?;
    let consistency: Option<f64> = row.get(4)?;

    Ok(StatPoint {
        timestamp,
        wpm: (wpm * 10.0).round() / 10.0,
        raw_wpm: (raw_wpm * 10.0).round() / 10.0,
        accuracy: (accuracy * 10.0).round() / 10.0,
        consistency: consistency.map(|c| (c * 10.0).round() / 10.0),
        cpm: (wpm_to_cpm(wpm) * 10.0).round() / 10.0,
        raw_cpm: (wpm_to_cpm(raw_wpm) * 10.0).round() / 10.0,
    })
}

pub fn query_series(
    conn: &Connection,
    limit: Option<u32>,
    bucket: Option<String>,
    mode: Option<String>,
) -> AppResult<Vec<StatPoint>> {
    let limit_val = limit.unwrap_or(50).min(500);
    let is_bucketed_day = bucket.as_deref() == Some("day");

    let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();
    let query = if is_bucketed_day {
        let mut inner_query = String::from(
            "SELECT
                substr(completed_at, 1, 10) as bucket_date,
                AVG(wpm) as avg_wpm,
                AVG(raw_wpm) as avg_raw_wpm,
                AVG(accuracy) as avg_acc,
                AVG(consistency) as avg_cons
            FROM test_result
            WHERE mode NOT IN ('zen', 'custom') AND is_completed = 1",
        );

        if let Some(ref m) = mode
            && !m.is_empty()
            && m != "all"
        {
            inner_query.push_str(" AND mode = ?");
            params_vec.push(Box::new(m.clone()));
        }

        inner_query.push_str(" GROUP BY bucket_date ORDER BY bucket_date DESC LIMIT ?");
        params_vec.push(Box::new(limit_val));

        format!(
            "SELECT bucket_date, avg_wpm, avg_raw_wpm, avg_acc, avg_cons FROM ({}) ORDER BY bucket_date ASC",
            inner_query
        )
    } else {
        let mut inner_query = String::from(
            "SELECT completed_at, wpm, raw_wpm, accuracy, consistency
             FROM test_result
             WHERE mode NOT IN ('zen', 'custom') AND is_completed = 1",
        );

        if let Some(ref m) = mode
            && !m.is_empty()
            && m != "all"
        {
            inner_query.push_str(" AND mode = ?");
            params_vec.push(Box::new(m.clone()));
        }

        inner_query.push_str(" ORDER BY completed_at DESC LIMIT ?");
        params_vec.push(Box::new(limit_val));

        format!(
            "SELECT completed_at, wpm, raw_wpm, accuracy, consistency FROM ({}) ORDER BY completed_at ASC",
            inner_query
        )
    };

    let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|b| b.as_ref()).collect();
    let mut stmt = conn
        .prepare(&query)
        .map_err(|e| AppError::Database(e.to_string()))?;
    let rows = stmt
        .query_map(params_refs.as_slice(), map_stat_point_row)
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn query_key_heatmap(conn: &Connection) -> AppResult<Vec<KeyHeatmapEntry>> {
    let mut stmt = conn
        .prepare(
            "SELECT key_char, total_attempts, total_errors, total_latency_ms
             FROM key_stat
             ORDER BY total_attempts DESC",
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

    let rows = stmt
        .query_map([], |row| {
            let key: String = row.get(0)?;
            let total_presses: i64 = row.get(1)?;
            let errors: i64 = row.get(2)?;
            let total_latency: i64 = row.get(3)?;

            let error_rate = if total_presses > 0 {
                (errors as f64 / total_presses as f64) * 100.0
            } else {
                0.0
            };

            let avg_latency_ms = if total_presses > 0 {
                total_latency as f64 / total_presses as f64
            } else {
                0.0
            };

            Ok(KeyHeatmapEntry {
                key,
                total_presses: total_presses.max(0) as u64,
                errors: errors.max(0) as u64,
                error_rate: (error_rate * 10.0).round() / 10.0,
                avg_latency_ms: (avg_latency_ms * 10.0).round() / 10.0,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn query_personal_bests(
    conn: &Connection,
    mode: Option<String>,
) -> AppResult<Vec<PersonalBest>> {
    let mut query = String::from(
        "WITH ranked AS (
            SELECT tr.mode, tr.mode_variant, tr.language, tr.wpm, tr.accuracy, tr.completed_at, tr.uuid,
                   COALESCE(json_extract(tr.payload_json, '$.config.difficulty'), 'normal') AS difficulty,
                   ROW_NUMBER() OVER (
                       PARTITION BY COALESCE(json_extract(tr.payload_json, '$.config.difficulty'), 'normal')
                       ORDER BY tr.wpm DESC, tr.accuracy DESC, tr.completed_at DESC
                   ) as rn
            FROM test_result tr
            WHERE tr.mode NOT IN ('zen', 'custom')
              AND tr.is_completed = 1",
    );
    let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();

    if let Some(ref m) = mode
        && !m.is_empty()
        && m != "all"
    {
        query.push_str(" AND tr.mode = ?");
        params_vec.push(Box::new(m.clone()));
    }

    query.push_str(
        ")
         SELECT mode, mode_variant, language, wpm, accuracy, completed_at, uuid, difficulty
         FROM ranked
         WHERE rn <= 3
         ORDER BY wpm DESC",
    );

    let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|b| b.as_ref()).collect();
    let mut stmt = conn
        .prepare(&query)
        .map_err(|e| AppError::Database(e.to_string()))?;
    let rows = stmt
        .query_map(params_refs.as_slice(), |row| {
            let mode: String = row.get(0)?;
            let mode_variant: String = row.get(1)?;
            let language: String = row.get(2)?;
            let wpm: f64 = row.get(3)?;
            let accuracy: f64 = row.get(4)?;
            let achieved_at: String = row.get(5)?;
            let result_uuid: Option<String> = row.get(6)?;
            let difficulty: Option<String> = row.get(7)?;

            Ok(PersonalBest {
                mode,
                mode_variant,
                language,
                wpm: (wpm * 10.0).round() / 10.0,
                cpm: (wpm_to_cpm(wpm) * 10.0).round() / 10.0,
                accuracy: (accuracy * 10.0).round() / 10.0,
                achieved_at,
                result_uuid,
                difficulty,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}

pub fn query_daily_activity(
    conn: &Connection,
    mode: Option<String>,
) -> AppResult<Vec<DailyActivity>> {
    let mut query = String::from(
        "SELECT
            COALESCE(date(completed_at, 'localtime'), substr(completed_at, 1, 10)) AS date,
            COUNT(*),
            COALESCE(SUM(duration_seconds), 0.0),
            COALESCE(SUM(character_count), 0) / 5,
            COALESCE(MAX(wpm), 0.0),
            COALESCE(AVG(wpm), 0.0),
            COALESCE(AVG(accuracy), 0.0)
        FROM test_result
        WHERE mode NOT IN ('zen', 'custom')
          AND is_completed = 1
          AND completed_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-380 days')",
    );

    let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = Vec::new();
    if let Some(ref m) = mode
        && !m.is_empty()
        && m != "all"
    {
        query.push_str(" AND mode = ?");
        params_vec.push(Box::new(m.clone()));
    }

    query.push_str(" GROUP BY date ORDER BY date ASC");
    let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|b| b.as_ref()).collect();

    let mut stmt = conn
        .prepare(&query)
        .map_err(|e| AppError::Database(e.to_string()))?;
    let rows = stmt
        .query_map(params_refs.as_slice(), |row| {
            let date: String = row.get(0)?;
            let tests_completed: i64 = row.get(1)?;
            let time_spent_seconds: f64 = row.get(2)?;
            let words_typed: i64 = row.get(3)?;
            let best_wpm: f64 = row.get(4)?;
            let avg_wpm: f64 = row.get(5)?;
            let avg_accuracy: f64 = row.get(6)?;

            Ok(DailyActivity {
                date,
                tests_completed: tests_completed.max(0) as u64,
                time_spent_seconds: (time_spent_seconds * 10.0).round() / 10.0,
                words_typed: words_typed.max(0) as u64,
                best_wpm: (best_wpm * 10.0).round() / 10.0,
                avg_wpm: (avg_wpm * 10.0).round() / 10.0,
                avg_accuracy: (avg_accuracy * 10.0).round() / 10.0,
            })
        })
        .map_err(|e| AppError::Database(e.to_string()))?;

    collect_rows(rows)
}
