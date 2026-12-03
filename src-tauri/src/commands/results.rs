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

use tauri::{Emitter, State};

use crate::commands::spawn_blocking_task;
use crate::db::manager::DatabaseManager;
use crate::db::results_repo;
pub use crate::db::results_repo::{ResultSummaryDto, SaveResultResponse};
use crate::domain::results::{validate_test_result, TestResultDto};
use crate::error::{AppError, AppResult};

pub fn save_result_internal(
    manager: &DatabaseManager,
    result: TestResultDto,
) -> AppResult<SaveResultResponse> {
    if result.mode == "zen" {
        return Err(AppError::Validation(
            "Zen mode results are free typing and excluded from persistence".to_string(),
        ));
    }

    if !result.is_completed {
        return Ok(SaveResultResponse {
            id: 0,
            uuid: result.uuid,
            is_personal_best: false,
        });
    }

    validate_test_result(&result)?;

    manager.with_active_profile_mut(|_uuid, conn| results_repo::save_completed_result(conn, result))
}

#[tauri::command]
pub async fn result_save(
    app: tauri::AppHandle,
    manager: State<'_, DatabaseManager>,
    result: TestResultDto,
) -> AppResult<SaveResultResponse> {
    let mgr = manager.inner().clone();
    let saved = spawn_blocking_task(move || save_result_internal(&mgr, result)).await?;
    if saved.id > 0 {
        let _ = app.emit("typing-freex://analytics-changed", "result-saved");
    }
    Ok(saved)
}

pub fn list_results_internal(
    manager: &DatabaseManager,
    limit: Option<u32>,
    offset: Option<u32>,
    mode: Option<String>,
) -> AppResult<Vec<ResultSummaryDto>> {
    manager.with_active_profile(|_uuid, conn| results_repo::list_results(conn, limit, offset, mode))
}

#[tauri::command]
pub async fn result_list(
    manager: State<'_, DatabaseManager>,
    limit: Option<u32>,
    offset: Option<u32>,
    mode: Option<String>,
) -> AppResult<Vec<ResultSummaryDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || list_results_internal(&mgr, limit, offset, mode)).await
}

#[tauri::command]
pub async fn result_get(
    manager: State<'_, DatabaseManager>,
    uuid: String,
) -> AppResult<Option<TestResultDto>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile(|_p_uuid, conn| results_repo::get_result_by_uuid(conn, &uuid))
    })
    .await
}

#[tauri::command]
pub async fn result_delete(
    app: tauri::AppHandle,
    manager: State<'_, DatabaseManager>,
    uuids: Vec<String>,
) -> AppResult<()> {
    if uuids.is_empty() {
        return Ok(());
    }
    if uuids.len() > 500 {
        return Err(AppError::Validation(
            "Cannot delete more than 500 results at once".to_string(),
        ));
    }

    let mgr = manager.inner().clone();
    spawn_blocking_task(move || {
        mgr.with_active_profile_mut(|_p_uuid, conn| results_repo::delete_results(conn, &uuids))
    })
    .await?;

    let _ = app.emit("typing-freex://analytics-changed", "result-deleted");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::path::PathBuf;
    use std::time::Instant;
    use uuid::Uuid;

    fn temp_test_dir(name: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("tfrx_res_{}_{}", name, Uuid::new_v4()));
        let _ = fs::remove_dir_all(&p);
        p
    }

    #[test]
    fn test_result_save_sla_and_aggregates() {
        let base_dir = temp_test_dir("save_sla");
        let manager = DatabaseManager::new(base_dir.clone()).unwrap();
        manager.create_profile("Tester", "tester").unwrap();

        let result1 = TestResultDto {
            uuid: "res-001".to_string(),
            mode: "words".to_string(),
            mode_variant: "25".to_string(),
            language: "en".to_string(),
            wpm: 75.0,
            raw_wpm: 80.0,
            accuracy: 98.0,
            consistency: Some(85.0),
            duration_seconds: 20.0,
            character_count: 125,
            keystroke_count: 130,
            correct_keystrokes: 125,
            error_keystrokes: 5,
            completed_at: "2026-03-30T10:00:00Z".to_string(),
            is_completed: true,
            payload_json: "{}".to_string(),
        };

        // Measure result_save latency (NFR-PERF-012: <= 20ms)
        let start = Instant::now();
        let save_resp = save_result_internal(&manager, result1).unwrap();
        let duration = start.elapsed();

        assert_eq!(save_resp.uuid, "res-001");
        assert!(save_resp.is_personal_best);
        assert!(duration.as_millis() <= 20, "result_save exceeded 20ms budget: {:?}", duration);

        // Verify aggregates computed from test_result via stats summary
        let summary = crate::commands::stats::stats_summary_internal(&manager, None, None).unwrap();
        assert_eq!(summary.total_tests, 1);
        assert_eq!(summary.total_words, 25);
        assert_eq!(summary.highest_wpm, 75.0);

        // Save second result with higher WPM -> new PB
        let result2 = TestResultDto {
            uuid: "res-002".to_string(),
            mode: "words".to_string(),
            mode_variant: "25".to_string(),
            language: "en".to_string(),
            wpm: 90.0,
            raw_wpm: 95.0,
            accuracy: 99.0,
            consistency: Some(88.0),
            duration_seconds: 16.0,
            character_count: 125,
            keystroke_count: 128,
            correct_keystrokes: 125,
            error_keystrokes: 3,
            completed_at: "2026-03-30T10:05:00Z".to_string(),
            is_completed: true,
            payload_json: "{}".to_string(),
        };

        let save_resp2 = save_result_internal(&manager, result2).unwrap();
        assert!(save_resp2.is_personal_best);

        // Verify list returns both results ordered by completed_at desc
        let list = list_results_internal(&manager, None, None, None).unwrap();
        assert_eq!(list.len(), 2);
        assert_eq!(list[0].uuid, "res-002");
        assert_eq!(list[1].uuid, "res-001");

        // Verify zen mode result save is rejected
        let zen_result = TestResultDto {
            uuid: "res-zen".to_string(),
            mode: "zen".to_string(),
            mode_variant: "".to_string(),
            language: "en".to_string(),
            wpm: 120.0,
            raw_wpm: 120.0,
            accuracy: 100.0,
            consistency: None,
            duration_seconds: 30.0,
            character_count: 200,
            keystroke_count: 200,
            correct_keystrokes: 200,
            error_keystrokes: 0,
            completed_at: "2026-03-30T10:10:00Z".to_string(),
            is_completed: true,
            payload_json: "{}".to_string(),
        };
        assert!(save_result_internal(&manager, zen_result).is_err());

        // Verify incomplete / failed test result save is a no-op and never saved to db or history
        let incomplete_result = TestResultDto {
            uuid: "res-failed".to_string(),
            mode: "words".to_string(),
            mode_variant: "25".to_string(),
            language: "en".to_string(),
            wpm: 60.0,
            raw_wpm: 65.0,
            accuracy: 90.0,
            consistency: Some(80.0),
            duration_seconds: 10.0,
            character_count: 50,
            keystroke_count: 55,
            correct_keystrokes: 50,
            error_keystrokes: 5,
            completed_at: "2026-03-30T10:15:00Z".to_string(),
            is_completed: false,
            payload_json: "{}".to_string(),
        };
        let save_incomplete_resp = save_result_internal(&manager, incomplete_result).unwrap();
        assert_eq!(save_incomplete_resp.id, 0);
        assert!(!save_incomplete_resp.is_personal_best);

        let list_after_failed = list_results_internal(&manager, None, None, None).unwrap();
        assert_eq!(list_after_failed.len(), 2);

        let _ = fs::remove_dir_all(&base_dir);
    }

    #[test]
    fn test_tech_mode_result_save_and_history_filtering() {
        let base_dir = temp_test_dir("tech_mode");
        let manager = DatabaseManager::new(base_dir.clone()).unwrap();
        manager.create_profile("Techie", "techie").unwrap();

        let tech_result = TestResultDto {
            uuid: "res-tech-001".to_string(),
            mode: "tech".to_string(),
            mode_variant: "short".to_string(),
            language: "docker".to_string(),
            wpm: 68.0,
            raw_wpm: 72.0,
            accuracy: 97.5,
            consistency: Some(82.0),
            duration_seconds: 14.5,
            character_count: 85,
            keystroke_count: 90,
            correct_keystrokes: 85,
            error_keystrokes: 5,
            completed_at: "2026-03-30T11:00:00Z".to_string(),
            is_completed: true,
            payload_json: "{}".to_string(),
        };

        // 1. Must successfully save into database
        let save_resp = save_result_internal(&manager, tech_result).unwrap();
        assert_eq!(save_resp.uuid, "res-tech-001");
        assert!(save_resp.is_personal_best);

        // 2. Querying history with mode: Some("tech") returns exactly this result
        let tech_list = list_results_internal(&manager, None, None, Some("tech".to_string())).unwrap();
        assert_eq!(tech_list.len(), 1);
        assert_eq!(tech_list[0].uuid, "res-tech-001");
        assert_eq!(tech_list[0].mode, "tech");
        assert_eq!(tech_list[0].mode_variant, "short");
        assert_eq!(tech_list[0].language, "docker");

        // 3. Querying history with mode: Some("quote") returns 0 results (proper isolation)
        let quote_list = list_results_internal(&manager, None, None, Some("quote".to_string())).unwrap();
        assert_eq!(quote_list.len(), 0);

        // 4. Querying history with mode: None / "all" returns the tech result
        let all_list = list_results_internal(&manager, None, None, None).unwrap();
        assert_eq!(all_list.len(), 1);
        assert_eq!(all_list[0].uuid, "res-tech-001");

        let _ = fs::remove_dir_all(&base_dir);
    }
}
