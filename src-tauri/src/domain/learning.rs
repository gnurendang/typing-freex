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

use serde::{Deserialize, Serialize};
use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LearningProgressDto {
    pub language: String,
    pub chapter_id: String,
    pub level_id: String,
    pub stars: i32,
    pub best_wpm: f64,
    pub best_accuracy: f64,
    pub best_consistency: Option<f64>,
    pub attempts_count: i64,
    pub completed_count: i64,
    pub total_time_seconds: f64,
    pub first_completed_at: Option<String>,
    pub last_played_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LearningProgressSaveDto {
    pub language: String,
    pub chapter_id: String,
    pub level_id: String,
    pub stars: i32,
    pub wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    pub duration_seconds: f64,
    pub passed: bool,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LearningKeyMasteryDto {
    pub language: String,
    pub key_char: String,
    pub total_attempts: i64,
    pub correct_attempts: i64,
    pub total_latency_ms: i64,
    pub mastery_score: f64,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LearningKeyMasteryUpdateDto {
    pub key_char: String,
    pub attempts: i64,
    pub correct: i64,
    pub latency_ms: i64,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LearningCertificateDto {
    pub certificate_id: String,
    pub language: String,
    pub chapter_id: String,
    pub tier: String,
    pub wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    pub issued_at: String,
    #[serde(default)]
    pub earned_stars: Option<i32>,
    #[serde(default)]
    pub max_stars: Option<i32>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LearningCertificateSaveDto {
    pub language: String,
    pub chapter_id: String,
    pub tier: String,
    pub wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    #[serde(default)]
    pub earned_stars: Option<i32>,
    #[serde(default)]
    pub max_stars: Option<i32>,
}

/// Normalized validated progress input ready for persistence.
pub struct ValidatedLearningProgress {
    pub language: String,
    pub chapter_id: String,
    pub level_id: String,
    pub stars: i32,
    pub wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    pub duration_seconds: f64,
    pub passed: bool,
}

/// Normalized validated certificate input ready for persistence.
pub struct ValidatedLearningCertificate {
    pub language: String,
    pub chapter_id: String,
    pub tier: String,
    pub wpm: f64,
    pub accuracy: f64,
    pub consistency: Option<f64>,
    pub earned_stars: Option<i32>,
    pub max_stars: Option<i32>,
}

/// Validates and trims a required non-empty identifier field.
pub fn normalize_non_empty(value: &str, field: &str) -> AppResult<String> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(AppError::Validation(format!(
            "Field '{}' must not be empty",
            field
        )));
    }
    Ok(trimmed.to_string())
}

/// Validates that a certificate tier is one of `silver`, `gold`, or `distinction`.
pub fn validate_certificate_tier(tier: &str) -> AppResult<String> {
    match tier {
        "silver" | "gold" | "distinction" => Ok(tier.to_string()),
        _ => Err(AppError::Validation(format!(
            "Invalid certificate tier '{}': expected silver, gold, or distinction",
            tier
        ))),
    }
}

/// Returns numeric precedence for comparing certificate tiers.
pub fn certificate_tier_rank(tier: &str) -> i32 {
    match tier {
        "silver" => 1,
        "gold" => 2,
        "distinction" => 3,
        _ => 0,
    }
}

/// Validates and clamps a learning progress save payload.
pub fn validate_learning_progress(
    entry: &LearningProgressSaveDto,
) -> AppResult<ValidatedLearningProgress> {
    Ok(ValidatedLearningProgress {
        language: normalize_non_empty(&entry.language, "language")?,
        chapter_id: normalize_non_empty(&entry.chapter_id, "chapter_id")?,
        level_id: normalize_non_empty(&entry.level_id, "level_id")?,
        stars: if entry.passed {
            entry.stars.clamp(1, 3)
        } else {
            entry.stars.clamp(0, 3)
        },
        wpm: entry.wpm.clamp(0.0, 500.0),
        accuracy: entry.accuracy.clamp(0.0, 100.0),
        consistency: entry.consistency.map(|c| c.clamp(0.0, 100.0)),
        duration_seconds: entry.duration_seconds.clamp(0.0, 86400.0),
        passed: entry.passed,
    })
}

/// Validates and clamps a learning certificate save payload.
pub fn validate_learning_certificate(
    cert: &LearningCertificateSaveDto,
) -> AppResult<ValidatedLearningCertificate> {
    let max_stars = cert.max_stars.map(|m| m.max(0));
    let earned_stars = cert.earned_stars.map(|e| {
        let clamped_low = e.max(0);
        match max_stars {
            Some(max) => clamped_low.min(max),
            None => clamped_low,
        }
    });

    Ok(ValidatedLearningCertificate {
        language: normalize_non_empty(&cert.language, "language")?,
        chapter_id: normalize_non_empty(&cert.chapter_id, "chapter_id")?,
        tier: validate_certificate_tier(&cert.tier)?,
        wpm: cert.wpm.clamp(0.0, 500.0),
        accuracy: cert.accuracy.clamp(0.0, 100.0),
        consistency: cert.consistency.map(|c| c.clamp(0.0, 100.0)),
        earned_stars,
        max_stars,
    })
}

/// Computes weighted mastery score `[0.0, 100.0]` from cumulative accuracy, latency, and volume.
pub fn compute_mastery_score(
    total_attempts: i64,
    correct_attempts: i64,
    total_latency_ms: i64,
) -> f64 {
    if total_attempts <= 0 {
        return 0.0;
    }
    let accuracy_ratio = (correct_attempts as f64 / total_attempts as f64).clamp(0.0, 1.0);
    let avg_latency = (total_latency_ms as f64 / total_attempts as f64).max(0.0);
    // Speed factor: <= 180ms yields full bonus (1.0), >= 900ms yields 0.35
    let speed_factor = (1.0 - ((avg_latency - 180.0).max(0.0) / 1100.0)).clamp(0.35, 1.0);
    // Volume confidence ramps up over first 25 attempts
    let confidence = (total_attempts as f64 / 25.0).clamp(0.25, 1.0);
    let raw = (accuracy_ratio * 82.0 + speed_factor * 18.0) * (0.4 + 0.6 * confidence);
    (raw * 10.0).round() / 10.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mastery_score_zero_attempts_is_zero() {
        assert_eq!(compute_mastery_score(0, 0, 0), 0.0);
    }

    #[test]
    fn mastery_score_perfect_fast_volume_hits_100() {
        assert_eq!(compute_mastery_score(30, 30, 30 * 150), 100.0);
    }

    #[test]
    fn certificate_tier_ordering_is_monotonic() {
        assert!(certificate_tier_rank("silver") < certificate_tier_rank("gold"));
        assert!(certificate_tier_rank("gold") < certificate_tier_rank("distinction"));
        assert!(validate_certificate_tier("platinum").is_err());
    }
}
