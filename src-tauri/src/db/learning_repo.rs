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

use rusqlite::{params, Connection, OptionalExtension, Row};
use uuid::Uuid;

use crate::db::collect_rows;
use crate::db::migrate::chrono_now_iso;
use crate::domain::learning::{
    certificate_tier_rank, compute_mastery_score, LearningCertificateDto, LearningKeyMasteryDto,
    LearningKeyMasteryUpdateDto, LearningProgressDto, ValidatedLearningCertificate,
    ValidatedLearningProgress,
};
use crate::error::{AppError, AppResult};

fn map_progress_row(row: &Row<'_>) -> rusqlite::Result<LearningProgressDto> {
    Ok(LearningProgressDto {
        language: row.get(0)?,
        chapter_id: row.get(1)?,
        level_id: row.get(2)?,
        stars: row.get(3)?,
        best_wpm: row.get(4)?,
        best_accuracy: row.get(5)?,
        best_consistency: row.get(6)?,
        attempts_count: row.get(7)?,
        completed_count: row.get(8)?,
        total_time_seconds: row.get(9)?,
        first_completed_at: row.get(10)?,
        last_played_at: row.get(11)?,
    })
}

fn map_key_mastery_row(row: &Row<'_>) -> rusqlite::Result<LearningKeyMasteryDto> {
    Ok(LearningKeyMasteryDto {
        language: row.get(0)?,
        key_char: row.get(1)?,
        total_attempts: row.get(2)?,
        correct_attempts: row.get(3)?,
        total_latency_ms: row.get(4)?,
        mastery_score: row.get(5)?,
        updated_at: row.get(6)?,
    })
}

fn map_certificate_row(row: &Row<'_>) -> rusqlite::Result<LearningCertificateDto> {
    Ok(LearningCertificateDto {
        certificate_id: row.get(0)?,
        language: row.get(1)?,
        chapter_id: row.get(2)?,
        tier: row.get(3)?,
        wpm: row.get(4)?,
        accuracy: row.get(5)?,
        consistency: row.get(6)?,
        issued_at: row.get(7)?,
    })
}

pub fn list_progress(
    conn: &Connection,
    language: Option<&str>,
) -> AppResult<Vec<LearningProgressDto>> {
    if let Some(lang) = language {
        let mut stmt = conn
            .prepare(
                "SELECT language, chapter_id, level_id, stars, best_wpm, best_accuracy, best_consistency,
                        attempts_count, completed_count, total_time_seconds, first_completed_at, last_played_at
                 FROM learning_progress
                 WHERE language = ?1
                 ORDER BY chapter_id, level_id",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        let rows = stmt
            .query_map(params![lang], map_progress_row)
            .map_err(|e| AppError::Database(e.to_string()))?;
        collect_rows(rows)
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT language, chapter_id, level_id, stars, best_wpm, best_accuracy, best_consistency,
                        attempts_count, completed_count, total_time_seconds, first_completed_at, last_played_at
                 FROM learning_progress
                 ORDER BY language, chapter_id, level_id",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        let rows = stmt
            .query_map([], map_progress_row)
            .map_err(|e| AppError::Database(e.to_string()))?;
        collect_rows(rows)
    }
}

pub fn save_progress(
    conn: &Connection,
    entry: &ValidatedLearningProgress,
) -> AppResult<LearningProgressDto> {
    let now = chrono_now_iso();
    let first_completed = if entry.passed { Some(now.clone()) } else { None };
    let completed_inc: i64 = if entry.passed { 1 } else { 0 };

    conn.execute(
        "INSERT INTO learning_progress (
            language, chapter_id, level_id, stars, best_wpm, best_accuracy, best_consistency,
            attempts_count, completed_count, total_time_seconds, first_completed_at, last_played_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 1, ?8, ?9, ?10, ?11)
         ON CONFLICT(language, chapter_id, level_id) DO UPDATE SET
            stars = MAX(learning_progress.stars, excluded.stars),
            best_wpm = CASE
                WHEN excluded.stars > 0 AND (learning_progress.stars = 0 OR excluded.best_wpm > learning_progress.best_wpm)
                THEN excluded.best_wpm
                ELSE MAX(learning_progress.best_wpm, excluded.best_wpm)
            END,
            best_accuracy = MAX(learning_progress.best_accuracy, excluded.best_accuracy),
            best_consistency = CASE
                WHEN excluded.best_consistency IS NULL THEN learning_progress.best_consistency
                WHEN learning_progress.best_consistency IS NULL THEN excluded.best_consistency
                ELSE MAX(learning_progress.best_consistency, excluded.best_consistency)
            END,
            attempts_count = learning_progress.attempts_count + 1,
            completed_count = learning_progress.completed_count + excluded.completed_count,
            total_time_seconds = learning_progress.total_time_seconds + excluded.total_time_seconds,
            first_completed_at = COALESCE(learning_progress.first_completed_at, excluded.first_completed_at),
            last_played_at = excluded.last_played_at",
        params![
            entry.language,
            entry.chapter_id,
            entry.level_id,
            entry.stars,
            entry.wpm,
            entry.accuracy,
            entry.consistency,
            completed_inc,
            entry.duration_seconds,
            first_completed,
            now,
        ],
    )
    .map_err(|e| AppError::Database(format!("Failed to save learning progress: {}", e)))?;

    conn.query_row(
        "SELECT language, chapter_id, level_id, stars, best_wpm, best_accuracy, best_consistency,
                attempts_count, completed_count, total_time_seconds, first_completed_at, last_played_at
         FROM learning_progress
         WHERE language = ?1 AND chapter_id = ?2 AND level_id = ?3",
        params![entry.language, entry.chapter_id, entry.level_id],
        map_progress_row,
    )
    .map_err(|e| AppError::Database(e.to_string()))
}

pub fn list_key_mastery(
    conn: &Connection,
    language: Option<&str>,
) -> AppResult<Vec<LearningKeyMasteryDto>> {
    if let Some(lang) = language {
        let mut stmt = conn
            .prepare(
                "SELECT language, key_char, total_attempts, correct_attempts, total_latency_ms, mastery_score, updated_at
                 FROM learning_key_mastery
                 WHERE language = ?1
                 ORDER BY mastery_score ASC, key_char ASC",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        let rows = stmt
            .query_map(params![lang], map_key_mastery_row)
            .map_err(|e| AppError::Database(e.to_string()))?;
        collect_rows(rows)
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT language, key_char, total_attempts, correct_attempts, total_latency_ms, mastery_score, updated_at
                 FROM learning_key_mastery
                 ORDER BY language, mastery_score ASC, key_char ASC",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        let rows = stmt
            .query_map([], map_key_mastery_row)
            .map_err(|e| AppError::Database(e.to_string()))?;
        collect_rows(rows)
    }
}

pub fn save_key_mastery(
    conn: &mut Connection,
    language: &str,
    entries: Vec<LearningKeyMasteryUpdateDto>,
) -> AppResult<()> {
    let now = chrono_now_iso();
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Database(format!("Failed to begin transaction: {}", e)))?;

    {
        let mut select_stmt = tx
            .prepare(
                "SELECT total_attempts, correct_attempts, total_latency_ms
                 FROM learning_key_mastery
                 WHERE language = ?1 AND key_char = ?2",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        let mut upsert_stmt = tx
            .prepare(
                "INSERT INTO learning_key_mastery (
                    language, key_char, total_attempts, correct_attempts, total_latency_ms, mastery_score, updated_at
                 ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
                 ON CONFLICT(language, key_char) DO UPDATE SET
                    total_attempts = excluded.total_attempts,
                    correct_attempts = excluded.correct_attempts,
                    total_latency_ms = excluded.total_latency_ms,
                    mastery_score = excluded.mastery_score,
                    updated_at = excluded.updated_at",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;

        for item in entries {
            if item.key_char.is_empty() || item.attempts <= 0 {
                continue;
            }
            let existing: Option<(i64, i64, i64)> = select_stmt
                .query_row(params![language, &item.key_char], |r| {
                    Ok((r.get(0)?, r.get(1)?, r.get(2)?))
                })
                .optional()
                .map_err(|e| AppError::Database(e.to_string()))?;

            let (prev_attempts, prev_correct, prev_latency) = existing.unwrap_or((0, 0, 0));
            let new_attempts = prev_attempts + item.attempts.max(0);
            let new_correct = prev_correct + item.correct.clamp(0, item.attempts.max(0));
            let new_latency = prev_latency + item.latency_ms.max(0);
            let score = compute_mastery_score(new_attempts, new_correct, new_latency);

            upsert_stmt
                .execute(params![
                    language,
                    &item.key_char,
                    new_attempts,
                    new_correct,
                    new_latency,
                    score,
                    &now,
                ])
                .map_err(|e| AppError::Database(e.to_string()))?;
        }
    }

    tx.commit()
        .map_err(|e| AppError::Database(format!("Failed to commit key mastery: {}", e)))?;
    Ok(())
}

pub fn list_certificates(
    conn: &Connection,
    language: Option<&str>,
) -> AppResult<Vec<LearningCertificateDto>> {
    if let Some(lang) = language {
        let mut stmt = conn
            .prepare(
                "SELECT certificate_id, language, chapter_id, tier, wpm, accuracy, consistency, issued_at
                 FROM learning_certificate
                 WHERE language = ?1
                 ORDER BY issued_at DESC",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        let rows = stmt
            .query_map(params![lang], map_certificate_row)
            .map_err(|e| AppError::Database(e.to_string()))?;
        collect_rows(rows)
    } else {
        let mut stmt = conn
            .prepare(
                "SELECT certificate_id, language, chapter_id, tier, wpm, accuracy, consistency, issued_at
                 FROM learning_certificate
                 ORDER BY issued_at DESC",
            )
            .map_err(|e| AppError::Database(e.to_string()))?;
        let rows = stmt
            .query_map([], map_certificate_row)
            .map_err(|e| AppError::Database(e.to_string()))?;
        collect_rows(rows)
    }
}

pub fn save_certificate(
    conn: &Connection,
    cert: ValidatedLearningCertificate,
) -> AppResult<LearningCertificateDto> {
    let now = chrono_now_iso();
    let existing: Option<(String, String, f64, f64, Option<f64>, String)> = conn
        .query_row(
            "SELECT certificate_id, tier, wpm, accuracy, consistency, issued_at
             FROM learning_certificate
             WHERE language = ?1 AND chapter_id = ?2",
            params![&cert.language, &cert.chapter_id],
            |row| {
                Ok((
                    row.get(0)?,
                    row.get(1)?,
                    row.get(2)?,
                    row.get(3)?,
                    row.get(4)?,
                    row.get(5)?,
                ))
            },
        )
        .optional()
        .map_err(|e| AppError::Database(e.to_string()))?;

    if let Some((
        existing_id,
        existing_tier,
        existing_wpm,
        existing_acc,
        existing_cons,
        existing_issued,
    )) = existing
    {
        let incoming_better = certificate_tier_rank(&cert.tier)
            > certificate_tier_rank(&existing_tier)
            || (certificate_tier_rank(&cert.tier) == certificate_tier_rank(&existing_tier)
                && cert.wpm > existing_wpm);

        if !incoming_better {
            return Ok(LearningCertificateDto {
                certificate_id: existing_id,
                language: cert.language,
                chapter_id: cert.chapter_id,
                tier: existing_tier,
                wpm: existing_wpm,
                accuracy: existing_acc,
                consistency: existing_cons,
                issued_at: existing_issued,
            });
        }

        conn.execute(
            "UPDATE learning_certificate
             SET tier = ?1, wpm = ?2, accuracy = ?3, consistency = ?4, issued_at = ?5
             WHERE certificate_id = ?6",
            params![
                cert.tier,
                cert.wpm,
                cert.accuracy,
                cert.consistency,
                now,
                existing_id
            ],
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

        return Ok(LearningCertificateDto {
            certificate_id: existing_id,
            language: cert.language,
            chapter_id: cert.chapter_id,
            tier: cert.tier,
            wpm: cert.wpm,
            accuracy: cert.accuracy,
            consistency: cert.consistency,
            issued_at: now,
        });
    }

    let certificate_id = Uuid::new_v4().to_string();
    conn.execute(
        "INSERT INTO learning_certificate (
            certificate_id, language, chapter_id, tier, wpm, accuracy, consistency, issued_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            certificate_id,
            cert.language,
            cert.chapter_id,
            cert.tier,
            cert.wpm,
            cert.accuracy,
            cert.consistency,
            now
        ],
    )
    .map_err(|e| AppError::Database(format!("Failed to save certificate: {}", e)))?;

    Ok(LearningCertificateDto {
        certificate_id,
        language: cert.language,
        chapter_id: cert.chapter_id,
        tier: cert.tier,
        wpm: cert.wpm,
        accuracy: cert.accuracy,
        consistency: cert.consistency,
        issued_at: now,
    })
}

pub fn reset_learning_progress(conn: &Connection, language: Option<&str>) -> AppResult<()> {
    if let Some(lang) = language {
        conn.execute("DELETE FROM learning_progress WHERE language = ?1", params![lang])
            .map_err(|e| AppError::Database(e.to_string()))?;
        conn.execute(
            "DELETE FROM learning_key_mastery WHERE language = ?1",
            params![lang],
        )
        .map_err(|e| AppError::Database(e.to_string()))?;
        conn.execute(
            "DELETE FROM learning_certificate WHERE language = ?1",
            params![lang],
        )
        .map_err(|e| AppError::Database(e.to_string()))?;
    } else {
        conn.execute("DELETE FROM learning_progress", [])
            .map_err(|e| AppError::Database(e.to_string()))?;
        conn.execute("DELETE FROM learning_key_mastery", [])
            .map_err(|e| AppError::Database(e.to_string()))?;
        conn.execute("DELETE FROM learning_certificate", [])
            .map_err(|e| AppError::Database(e.to_string()))?;
    }
    Ok(())
}
