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
use crate::db::manager::DatabaseManager;
use crate::db::stats_repo;
pub use crate::db::stats_repo::{
    DailyActivity, KeyHeatmapEntry, PersonalBest, StatPoint, StatsSummary,
};
use crate::error::AppResult;

pub fn stats_summary_internal(
    manager: &DatabaseManager,
    range: Option<String>,
    mode: Option<String>,
) -> AppResult<StatsSummary> {
    manager.with_active_profile(|_uuid, conn| stats_repo::query_summary(conn, range, mode))
}

pub fn stats_series_internal(
    manager: &DatabaseManager,
    limit: Option<u32>,
    bucket: Option<String>,
    mode: Option<String>,
) -> AppResult<Vec<StatPoint>> {
    manager.with_active_profile(|_uuid, conn| stats_repo::query_series(conn, limit, bucket, mode))
}

pub fn stats_key_heatmap_internal(manager: &DatabaseManager) -> AppResult<Vec<KeyHeatmapEntry>> {
    manager.with_active_profile(|_uuid, conn| stats_repo::query_key_heatmap(conn))
}

pub fn stats_personal_bests_internal(
    manager: &DatabaseManager,
    mode: Option<String>,
) -> AppResult<Vec<PersonalBest>> {
    manager.with_active_profile(|_uuid, conn| stats_repo::query_personal_bests(conn, mode))
}

pub fn stats_daily_activity_internal(
    manager: &DatabaseManager,
    mode: Option<String>,
) -> AppResult<Vec<DailyActivity>> {
    manager.with_active_profile(|_uuid, conn| stats_repo::query_daily_activity(conn, mode))
}

// Tauri IPC Command wrappers
#[tauri::command]
pub async fn stats_summary(
    manager: State<'_, DatabaseManager>,
    profile_id: Option<String>,
    range: Option<String>,
    mode: Option<String>,
) -> AppResult<StatsSummary> {
    let _ = profile_id;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || stats_summary_internal(&mgr, range, mode)).await
}

#[tauri::command]
pub async fn stats_series(
    manager: State<'_, DatabaseManager>,
    profile_id: Option<String>,
    limit: Option<u32>,
    bucket: Option<String>,
    mode: Option<String>,
) -> AppResult<Vec<StatPoint>> {
    let _ = profile_id;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || stats_series_internal(&mgr, limit, bucket, mode)).await
}

#[tauri::command]
pub async fn stats_key_heatmap(
    manager: State<'_, DatabaseManager>,
    profile_id: Option<String>,
) -> AppResult<Vec<KeyHeatmapEntry>> {
    let _ = profile_id;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || stats_key_heatmap_internal(&mgr)).await
}

#[tauri::command]
pub async fn stats_personal_bests(
    manager: State<'_, DatabaseManager>,
    profile_id: Option<String>,
    mode: Option<String>,
) -> AppResult<Vec<PersonalBest>> {
    let _ = profile_id;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || stats_personal_bests_internal(&mgr, mode)).await
}

#[tauri::command]
pub async fn stats_daily_activity(
    manager: State<'_, DatabaseManager>,
    profile_id: Option<String>,
    mode: Option<String>,
) -> AppResult<Vec<DailyActivity>> {
    let _ = profile_id;
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || stats_daily_activity_internal(&mgr, mode)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::path::PathBuf;
    use uuid::Uuid;
    use crate::commands::results::save_result_internal;
    use crate::domain::results::TestResultDto;

    fn temp_test_dir(name: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("tfrx_stats_{}_{}", name, Uuid::new_v4()));
        let _ = fs::remove_dir_all(&p);
        p
    }

    #[test]
    fn test_stats_aggregation_and_series() {
        let base_dir = temp_test_dir("stats_test");
        let manager = DatabaseManager::new(base_dir).unwrap();
        manager.create_profile("Stats Tester", "stats-tester").unwrap();

        // Initially zero
        let summary = stats_summary_internal(&manager, None, None).unwrap();
        assert_eq!(summary.total_tests, 0);
        assert_eq!(summary.avg_wpm, 0.0);

        // Save two results with keyStats
        let payload1 = serde_json::json!({
            "keyStats": {
                "e": { "total": 10, "correct": 9, "errors": 1, "totalLatencyMs": 1200 },
                "t": { "total": 5, "correct": 5, "errors": 0, "totalLatencyMs": 500 }
            }
        }).to_string();

        let r1 = TestResultDto {
            uuid: "res-stat-1".to_string(),
            mode: "time".to_string(),
            mode_variant: "15".to_string(),
            language: "en".to_string(),
            wpm: 60.0,
            raw_wpm: 65.0,
            accuracy: 98.0,
            consistency: Some(85.0),
            duration_seconds: 15.0,
            character_count: 75,
            keystroke_count: 80,
            correct_keystrokes: 75,
            error_keystrokes: 2,
            completed_at: "2026-03-30T10:00:00Z".to_string(),
            is_completed: true,
            payload_json: payload1.clone(),
        };
        save_result_internal(&manager, r1).unwrap();

        let payload2 = serde_json::json!({
            "keyStats": {
                "e": { "total": 5, "correct": 3, "errors": 2, "totalLatencyMs": 800 }
            }
        }).to_string();

        let r2 = TestResultDto {
            uuid: "res-stat-2".to_string(),
            mode: "time".to_string(),
            mode_variant: "15".to_string(),
            language: "en".to_string(),
            wpm: 80.0,
            raw_wpm: 85.0,
            accuracy: 96.0,
            consistency: Some(90.0),
            duration_seconds: 15.0,
            character_count: 100,
            keystroke_count: 105,
            correct_keystrokes: 98,
            error_keystrokes: 4,
            completed_at: "2026-03-30T11:00:00Z".to_string(),
            is_completed: true,
            payload_json: payload2.clone(),
        };
        save_result_internal(&manager, r2).unwrap();

        // Check summary
        let summary2 = stats_summary_internal(&manager, None, None).unwrap();
        assert_eq!(summary2.total_tests, 2);
        assert_eq!(summary2.avg_wpm, 70.0);
        assert_eq!(summary2.highest_wpm, 80.0);
        assert_eq!(summary2.avg_accuracy, 97.0);

        // Check series
        let series = stats_series_internal(&manager, Some(10), None, None).unwrap();
        assert_eq!(series.len(), 2);
        assert_eq!(series[0].wpm, 60.0);
        assert_eq!(series[0].cpm, 300.0);
        assert_eq!(series[1].wpm, 80.0);
        assert_eq!(series[1].cpm, 400.0);

        // Check key heatmap
        let heatmap = stats_key_heatmap_internal(&manager).unwrap();
        let e_stat = heatmap.iter().find(|h| h.key == "e").unwrap();
        assert_eq!(e_stat.total_presses, 15);
        assert_eq!(e_stat.errors, 3);
        assert_eq!(e_stat.error_rate, 20.0);

        // Check personal bests (ranked top runs per difficulty)
        let pbs = stats_personal_bests_internal(&manager, None).unwrap();
        assert_eq!(pbs.len(), 2);
        assert_eq!(pbs[0].wpm, 80.0);
        assert_eq!(pbs[0].cpm, 400.0);
        assert_eq!(pbs[1].wpm, 60.0);
        assert_eq!(pbs[1].cpm, 300.0);

        // Test custom mode: must NOT enter analytics, but CAN enter history
        let r_custom = TestResultDto {
            uuid: "res-custom-1".to_string(),
            mode: "custom".to_string(),
            mode_variant: "infinity".to_string(),
            language: "en".to_string(),
            wpm: 120.0,
            raw_wpm: 125.0,
            accuracy: 99.0,
            consistency: Some(95.0),
            duration_seconds: 30.0,
            character_count: 200,
            keystroke_count: 205,
            correct_keystrokes: 200,
            error_keystrokes: 2,
            completed_at: "2026-03-30T12:00:00Z".to_string(),
            is_completed: true,
            payload_json: payload2,
        };
        let save_resp = save_result_internal(&manager, r_custom).unwrap();
        // Custom mode must not be flagged as personal best
        assert!(!save_resp.is_personal_best);

        // Summary must STILL be 2 (custom not counted)
        let summary3 = stats_summary_internal(&manager, None, None).unwrap();
        assert_eq!(summary3.total_tests, 2);

        // Series must STILL be 2 (custom not counted)
        let series3 = stats_series_internal(&manager, Some(10), None, None).unwrap();
        assert_eq!(series3.len(), 2);

        // Personal best must STILL be 2 with wpm 80 and 60 (custom not counted)
        let pbs3 = stats_personal_bests_internal(&manager, None).unwrap();
        assert_eq!(pbs3.len(), 2);
        assert_eq!(pbs3[0].wpm, 80.0);
        assert_eq!(pbs3[1].wpm, 60.0);

        // Check daily activity (custom mode should NOT be included, total 2 tests)
        let activity = stats_daily_activity_internal(&manager, None).unwrap();
        assert_eq!(activity.len(), 1);
        assert_eq!(activity[0].date, "2026-03-30");
        assert_eq!(activity[0].tests_completed, 2);
        assert_eq!(activity[0].best_wpm, 80.0);
        assert_eq!(activity[0].avg_wpm, 70.0);
        assert_eq!(activity[0].avg_accuracy, 97.0);

        // Mode-filtered daily activity must filter strictly by mode
        let activity_words = stats_daily_activity_internal(&manager, Some("words".to_string())).unwrap();
        assert!(activity_words.is_empty());
        let activity_time = stats_daily_activity_internal(&manager, Some("time".to_string())).unwrap();
        assert_eq!(activity_time.len(), 1);
        assert_eq!(activity_time[0].tests_completed, 2);

        // History (list_results_internal) MUST include the custom mode result (total 3 results)
        let history = crate::commands::results::list_results_internal(&manager, None, None, None).unwrap();
        assert_eq!(history.len(), 3);
        assert!(history.iter().any(|h| h.mode == "custom"));

        // Incomplete / failed test (e.g. expert/master failure) must NEVER enter stats or history
        let r_failed = TestResultDto {
            uuid: "res-failed-1".to_string(),
            mode: "words".to_string(),
            mode_variant: "25".to_string(),
            language: "en".to_string(),
            wpm: 150.0,
            raw_wpm: 155.0,
            accuracy: 99.0,
            consistency: Some(95.0),
            duration_seconds: 15.0,
            character_count: 100,
            keystroke_count: 105,
            correct_keystrokes: 100,
            error_keystrokes: 1,
            completed_at: "2026-03-30T13:00:00Z".to_string(),
            is_completed: false,
            payload_json: payload1,
        };
        let _ = crate::commands::results::save_result_internal(&manager, r_failed).unwrap();

        // Summary, Series, Daily Activity, Personal Bests, and History counts must remain completely unchanged
        let summary_after_fail = stats_summary_internal(&manager, None, None).unwrap();
        assert_eq!(summary_after_fail.total_tests, 2);

        let series_after_fail = stats_series_internal(&manager, Some(10), None, None).unwrap();
        assert_eq!(series_after_fail.len(), 2);

        let pbs_after_fail = stats_personal_bests_internal(&manager, None).unwrap();
        assert_eq!(pbs_after_fail.len(), 2);

        let activity_after_fail = stats_daily_activity_internal(&manager, None).unwrap();
        assert_eq!(activity_after_fail[0].tests_completed, 2);

        let history_after_fail = crate::commands::results::list_results_internal(&manager, None, None, None).unwrap();
        assert_eq!(history_after_fail.len(), 3);
    }

    #[test]
    fn test_stats_series_latest_n_and_iso_range_filter() {
        let base_dir = temp_test_dir("series_range");
        let manager = DatabaseManager::new(base_dir.clone()).unwrap();
        manager.create_profile("Series Tester", "series-tester").unwrap();

        let payload = serde_json::json!({ "wpmHistory": [], "keyStats": [] }).to_string();
        let today_iso = crate::db::migrate::chrono_now_iso();
        let samples = [
            ("2025-01-01T10:00:00.000Z", 50.0),
            ("2025-01-02T10:00:00.000Z", 60.0),
            ("2025-01-03T10:00:00.000Z", 70.0),
            ("2025-01-04T10:00:00.000Z", 80.0),
            (today_iso.as_str(), 90.0),
        ];

        for (ts, wpm) in samples {
            let dto = TestResultDto {
                uuid: Uuid::new_v4().to_string(),
                mode: "time".to_string(),
                mode_variant: "15".to_string(),
                language: "en".to_string(),
                wpm,
                raw_wpm: wpm + 2.0,
                accuracy: 98.0,
                consistency: Some(92.0),
                duration_seconds: 15.0,
                character_count: 100,
                keystroke_count: 102,
                correct_keystrokes: 100,
                error_keystrokes: 2,
                completed_at: ts.to_string(),
                is_completed: true,
                payload_json: payload.clone(),
            };
            let _ = save_result_internal(&manager, dto).unwrap();
        }

        // Raw series with limit=3 must return latest 3 in ascending chronological order
        let raw_latest = stats_series_internal(&manager, Some(3), None, Some("time".to_string())).unwrap();
        assert_eq!(raw_latest.len(), 3);
        let raw_wpms: Vec<f64> = raw_latest.iter().map(|p| p.wpm).collect();
        assert_eq!(raw_wpms, vec![70.0, 80.0, 90.0]);

        // Daily bucketed series with limit=3 must return latest 3 days in ascending chronological order
        let day_latest =
            stats_series_internal(&manager, Some(3), Some("day".to_string()), Some("time".to_string()))
                .unwrap();
        assert_eq!(day_latest.len(), 3);
        let day_wpms: Vec<f64> = day_latest.iter().map(|p| p.wpm).collect();
        assert_eq!(day_wpms, vec![70.0, 80.0, 90.0]);

        // ISO-8601 'T' timestamp matches "today", "week", and "month" range filters while excluding 2025 rows
        for range in ["today", "week", "month"] {
            let s = stats_summary_internal(&manager, Some(range.to_string()), None).unwrap();
            assert_eq!(s.total_tests, 1, "Range '{}' should include only today's ISO result", range);
            assert_eq!(s.highest_wpm, 90.0);
        }

        let _ = fs::remove_dir_all(&base_dir);
    }
}
