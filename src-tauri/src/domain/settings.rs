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

use crate::error::AppError;

pub const ALLOWED_SETTING_KEYS: &[&str] = &[
    "ui.theme",
    "ui.locale",
    "test.target_language",
    "test.time_language",
    "test.words_language",
    "test.quote_language",
    "test.tech_language",
    "test.remember_language",
    "test.speed_unit",
    "test.caret_style",
    "test.backspace_through_words",
    "test.strict_space",
    "test.forgiving_accuracy",
    "test.stop_on_error",
    "test.blur_behavior",
    "ui.hand_guide.enabled",
    "ui.hand_guide.highlight_target",
    "ui.hand_guide.mode",
    "ui.hand_guide.preferred_mode",
    "ui.hand_guide.style",
    "ui.hand_guide.legend",
    "ui.hand_guide.hands",
    "ui.hand_guide.size",
    "ui.hand_guide.layout",
    "ui.keymap.enabled",
    "ui.keymap.mode",
    "ui.keymap.preferred_mode",
    "ui.keymap.style",
    "ui.keymap.legend",
    "ui.keymap.keys",
    "ui.keymap.size",
    "ui.keymap.layout",
    "ui.sidebar_collapsed",
    "app.first_run_done",
    "app.update.auto_check",
    "app.update.etag",
    "app.update.last_checked_at",
    "app.update.skipped_version",
    "app.update.cached_release_json",
    "test.font_size",
    "test.visible_lines",
    "test.arena_width",
    "test.smooth_caret",
    "test.highlight_active_word",
    "test.show_live_stats",
    "test.arena_cardless",
    "history.filter.enabled",
    "history.filter.min_speed",
    "history.filter.min_accuracy",
    "sound.enabled",
    "sound.click_pack",
    "sound.error_pack",
    "sound.volume",
    "sound.warning_seconds",
    "learning.pref.speed_unit",
    "learning.pref.caret_style",
    "learning.pref.smooth_caret",
    "learning.pref.show_live_targets",
    "learning.pref.keymap_enabled",
    "learning.pref.hand_guide_enabled",
    "learning.pref.coach_display",
    "learning.pref.keymap_mode",
    "learning.pref.keymap_style",
    "learning.pref.keymap_legend",
    "learning.pref.keymap_show_keys",
    "learning.pref.keymap_size",
    "learning.pref.hand_guide_mode",
    "learning.pref.hand_guide_style",
    "learning.pref.hand_guide_legend",
    "learning.pref.hand_guide_hands",
    "learning.pref.hand_guide_size",
    "learning.pref.hand_guide_tip_glow",
    "learning.pref.hand_guide_finger_labels",
    "learning.pref.sound_enabled",
    "learning.pref.sound_volume",
    "learning.pref.sound_click_pack",
    "learning.pref.sound_error_pack",
    "learning.pref.scale_v2_migrated",
];

fn validate_warning_seconds(value: &str) -> Result<(), AppError> {
    if !["1", "3", "5", "10"].contains(&value) {
        return Err(AppError::Validation(format!(
            "Invalid sound.warning_seconds value '{}'. Must be 1, 3, 5, or 10.",
            value
        )));
    }
    Ok(())
}

pub fn validate_setting(key: &str, value: &str) -> Result<(), AppError> {
    if !ALLOWED_SETTING_KEYS.contains(&key) {
        return Err(AppError::Validation(format!(
            "Setting key '{}' is not recognized or allowed",
            key
        )));
    }

    match key {
        "ui.theme" => {
            if !["system", "light", "dark"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid ui.theme value '{}'. Must be system, light, or dark.",
                    value
                )));
            }
        }
        "ui.locale" => {
            if !["en", "id"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid {} value '{}'. Supported: en, id.",
                    key, value
                )));
            }
        }
        "test.target_language"
        | "test.time_language"
        | "test.words_language"
        | "test.quote_language"
        | "test.tech_language" => {
            let valid_len = (1..=64).contains(&value.len());
            let valid_chars = value
                .chars()
                .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_' || c == '-');
            if !valid_len || !valid_chars {
                return Err(AppError::Validation(format!(
                    "Invalid {} value '{}'. Must be 1-64 lowercase alphanumeric/underscore/hyphen characters.",
                    key, value
                )));
            }
        }
        "test.speed_unit" => {
            if !["wpm", "cpm"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid test.speed_unit value '{}'. Must be wpm or cpm.",
                    value
                )));
            }
        }
        "test.caret_style" => {
            if !["line", "block", "underline", "outline"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid test.caret_style value '{}'.",
                    value
                )));
            }
        }
        "test.backspace_through_words"
        | "test.strict_space"
        | "test.forgiving_accuracy"
        | "test.remember_language"
        | "ui.hand_guide.enabled"
        | "ui.hand_guide.highlight_target"
        | "ui.sidebar_collapsed"
        | "app.first_run_done"
        | "test.highlight_active_word"
        | "test.show_live_stats"
        | "test.arena_cardless"
        | "history.filter.enabled" => {
            if !["true", "false"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid boolean value '{}' for key '{}'",
                    value, key
                )));
            }
        }
        "test.smooth_caret" => {
            validate_one_of(key, value, &["off", "slow", "medium", "fast", "true", "false"])?;
        }
        "history.filter.min_speed" => {
            match value.parse::<f64>() {
                Ok(n) if (0.0..=300.0).contains(&n) => {}
                _ => {
                    return Err(AppError::Validation(format!(
                        "Invalid history.filter.min_speed value '{}'. Must be a number between 0 and 300.",
                        value
                    )));
                }
            }
        }
        "history.filter.min_accuracy" => {
            match value.parse::<f64>() {
                Ok(n) if (0.0..=100.0).contains(&n) => {}
                _ => {
                    return Err(AppError::Validation(format!(
                        "Invalid history.filter.min_accuracy value '{}'. Must be a number between 0 and 100.",
                        value
                    )));
                }
            }
        }
        "test.stop_on_error" => {
            if !["off", "word", "letter"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid test.stop_on_error value '{}'.",
                    value
                )));
            }
        }
        "test.blur_behavior" => {
            if !["pause", "continue", "cancel", "off"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid test.blur_behavior value '{}'.",
                    value
                )));
            }
        }
        "ui.hand_guide.mode" | "ui.hand_guide.preferred_mode" => {
            validate_one_of(key, value, &["static", "react", "next"])?;
        }
        "ui.hand_guide.style" => {
            validate_one_of(key, value, &["robot", "minimal", "cyber"])?;
        }
        "ui.hand_guide.legend" => {
            validate_one_of(key, value, &["keys", "finger_name", "blank", "dynamic"])?;
        }
        "ui.hand_guide.hands" => {
            validate_one_of(key, value, &["both", "left", "right"])?;
        }
        "ui.hand_guide.size" => {
            validate_f64_range(key, value, 0.5, 2.0)?;
        }
        "ui.hand_guide.layout" => {
            if value.trim().is_empty() || value.len() > 64 {
                return Err(AppError::Validation(format!(
                    "Invalid {} value '{}'.",
                    key, value
                )));
            }
        }
        "test.font_size" => {
            if !["xs", "sm", "md", "lg", "xl"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid test.font_size value '{}'.",
                    value
                )));
            }
        }
        "test.visible_lines" => {
            match value.parse::<u32>() {
                Ok(n) if (1..=5).contains(&n) => {}
                _ => {
                    return Err(AppError::Validation(format!(
                        "Invalid test.visible_lines value '{}'. Must be an integer between 1 and 5.",
                        value
                    )));
                }
            }
        }
        "test.arena_width" => {
            if !["sm", "md", "lg", "xl"].contains(&value) {
                return Err(AppError::Validation(format!(
                    "Invalid test.arena_width value '{}'.",
                    value
                )));
            }
        }
        "sound.enabled"
        | "ui.keymap.enabled"
        | "learning.pref.show_live_targets"
        | "learning.pref.keymap_enabled"
        | "learning.pref.hand_guide_enabled"
        | "learning.pref.hand_guide_tip_glow"
        | "learning.pref.hand_guide_finger_labels"
        | "learning.pref.sound_enabled"
        | "learning.pref.scale_v2_migrated" => validate_bool_setting(key, value)?,
        "ui.keymap.mode" | "ui.keymap.preferred_mode" => {
            validate_one_of(key, value, &["static", "react", "next"])?;
        }
        "ui.keymap.style" => {
            validate_one_of(
                key,
                value,
                &[
                    "staggered",
                    "alice",
                    "matrix",
                    "split",
                    "split_matrix",
                    "steno",
                    "steno_matrix",
                ],
            )?;
        }
        "ui.keymap.legend" => {
            validate_one_of(key, value, &["lowercase", "uppercase", "blank", "dynamic"])?;
        }
        "ui.keymap.keys" => {
            validate_one_of(key, value, &["minimal", "minimal_numrow", "full"])?;
        }
        "ui.keymap.size" => {
            validate_f64_range(key, value, 0.5, 2.0)?;
        }
        "ui.keymap.layout" => {
            if value.trim().is_empty() || value.len() > 64 {
                return Err(AppError::Validation(format!(
                    "Invalid {} value '{}'.",
                    key, value
                )));
            }
        }
        "sound.volume" | "learning.pref.sound_volume" => {
            validate_f64_range(key, value, 0.0, 2.0)?;
        }
        "sound.click_pack"
        | "sound.error_pack"
        | "learning.pref.sound_click_pack"
        | "learning.pref.sound_error_pack" => {
            validate_pack_id_setting(key, value)?;
        }
        "sound.warning_seconds" => validate_warning_seconds(value)?,
        "learning.pref.speed_unit" => {
            validate_one_of(key, value, &["wpm", "cpm"])?;
        }
        "learning.pref.caret_style" => {
            validate_one_of(key, value, &["line", "block", "underline", "outline"])?;
        }
        "learning.pref.smooth_caret" => {
            validate_one_of(key, value, &["off", "slow", "medium", "fast", "true", "false"])?;
        }
        "learning.pref.coach_display" => {
            validate_one_of(
                key,
                value,
                &[
                    "both",
                    "keymap",
                    "hands",
                    "off",
                    "hands_only",
                    "keymap_only",
                    "keymap_and_hands",
                ],
            )?;
        }
        "learning.pref.keymap_mode" | "learning.pref.hand_guide_mode" => {
            validate_one_of(key, value, &["static", "react", "next"])?;
        }
        "learning.pref.keymap_style" => {
            validate_one_of(
                key,
                value,
                &[
                    "staggered",
                    "alice",
                    "matrix",
                    "split",
                    "split_matrix",
                    "steno",
                    "steno_matrix",
                ],
            )?;
        }
        "learning.pref.keymap_legend" => {
            validate_one_of(key, value, &["lowercase", "uppercase", "blank", "dynamic"])?;
        }
        "learning.pref.keymap_show_keys" => {
            validate_one_of(key, value, &["minimal", "minimal_numrow", "full"])?;
        }
        "learning.pref.keymap_size" | "learning.pref.hand_guide_size" => {
            validate_f64_range(key, value, 0.5, 2.0)?;
        }
        "learning.pref.hand_guide_style" => {
            validate_one_of(key, value, &["robot", "minimal", "cyber"])?;
        }
        "learning.pref.hand_guide_legend" => {
            validate_one_of(key, value, &["keys", "finger_name", "blank", "dynamic"])?;
        }
        "learning.pref.hand_guide_hands" => {
            validate_one_of(key, value, &["both", "left", "right"])?;
        }
        "app.update.auto_check" => {
            validate_bool_setting(key, value)?;
        }
        "app.update.etag" => {
            if value.len() > 128 || value.chars().any(|c| c.is_control()) {
                return Err(AppError::Validation(
                    "Invalid app.update.etag value.".to_string(),
                ));
            }
        }
        "app.update.last_checked_at" => {
            if value.len() > 20 || (!value.is_empty() && !value.chars().all(|c| c.is_ascii_digit()))
            {
                return Err(AppError::Validation(
                    "Invalid app.update.last_checked_at value.".to_string(),
                ));
            }
        }
        "app.update.skipped_version" => {
            if value.len() > 32
                || !value
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '+')
            {
                return Err(AppError::Validation(
                    "Invalid app.update.skipped_version value.".to_string(),
                ));
            }
        }
        "app.update.cached_release_json" => {
            if value.len() > 8192 {
                return Err(AppError::Validation(
                    "app.update.cached_release_json exceeds 8192 bytes.".to_string(),
                ));
            }
            if !value.trim().is_empty() && serde_json::from_str::<serde_json::Value>(value).is_err()
            {
                return Err(AppError::Validation(
                    "Invalid JSON in app.update.cached_release_json.".to_string(),
                ));
            }
        }
        _ => {}
    }

    Ok(())
}

fn validate_bool_setting(key: &str, value: &str) -> Result<(), AppError> {
    if !["true", "false"].contains(&value) {
        return Err(AppError::Validation(format!(
            "Invalid boolean value '{}' for key '{}'",
            value, key
        )));
    }
    Ok(())
}

fn validate_f64_range(key: &str, value: &str, min: f64, max: f64) -> Result<(), AppError> {
    match value.parse::<f64>() {
        Ok(n) if n.is_finite() && (min..=max).contains(&n) => Ok(()),
        _ => Err(AppError::Validation(format!(
            "Invalid {} value '{}'. Must be a number between {} and {}.",
            key, value, min, max
        ))),
    }
}

fn validate_pack_id_setting(key: &str, value: &str) -> Result<(), AppError> {
    if value.trim().is_empty() || value.len() > 64 {
        return Err(AppError::Validation(format!(
            "Invalid {} value '{}'.",
            key, value
        )));
    }
    Ok(())
}

fn validate_one_of(key: &str, value: &str, allowed: &[&str]) -> Result<(), AppError> {
    if !allowed.contains(&value) {
        return Err(AppError::Validation(format!(
            "Invalid {} value '{}'.",
            key, value
        )));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_setting_validation() {
        assert!(validate_setting("ui.theme", "dark").is_ok());
        assert!(validate_setting("ui.theme", "neon").is_err());
        assert!(validate_setting("test.speed_unit", "cpm").is_ok());
        assert!(validate_setting("test.speed_unit", "mph").is_err());
        assert!(validate_setting("test.target_language", "id").is_ok());
        assert!(validate_setting("test.target_language", "en").is_ok());
        assert!(validate_setting("test.target_language", "fr").is_ok());
        assert!(validate_setting("test.target_language", "invalid lang!").is_err());
        assert!(validate_setting("test.time_language", "indonesian_1k").is_ok());
        assert!(validate_setting("test.words_language", "english_1k").is_ok());
        assert!(validate_setting("test.tech_language", "c").is_ok());
        assert!(validate_setting("test.tech_language", "r").is_ok());
        assert!(validate_setting("test.tech_language", "rust_1k").is_ok());
        assert!(validate_setting("test.tech_language", "").is_err());
        assert!(validate_setting("test.remember_language", "true").is_ok());
        assert!(validate_setting("test.remember_language", "false").is_ok());
        assert!(validate_setting("test.remember_language", "yes").is_err());
        assert!(validate_setting("ui.locale", "fr").is_err());
        assert!(validate_setting("test.forgiving_accuracy", "true").is_ok());
        assert!(validate_setting("test.forgiving_accuracy", "false").is_ok());
        assert!(validate_setting("test.forgiving_accuracy", "invalid").is_err());
        assert!(validate_setting("ui.sidebar_collapsed", "true").is_ok());
        assert!(validate_setting("test.font_size", "md").is_ok());
        assert!(validate_setting("test.font_size", "2xl").is_err());
        assert!(validate_setting("test.visible_lines", "3").is_ok());
        assert!(validate_setting("test.visible_lines", "5").is_ok());
        assert!(validate_setting("test.visible_lines", "6").is_err());
        assert!(validate_setting("test.arena_width", "lg").is_ok());
        assert!(validate_setting("test.arena_width", "fluid").is_err());
        assert!(validate_setting("test.smooth_caret", "off").is_ok());
        assert!(validate_setting("test.smooth_caret", "slow").is_ok());
        assert!(validate_setting("test.smooth_caret", "medium").is_ok());
        assert!(validate_setting("test.smooth_caret", "fast").is_ok());
        assert!(validate_setting("test.smooth_caret", "true").is_ok());
        assert!(validate_setting("test.smooth_caret", "false").is_ok());
        assert!(validate_setting("test.smooth_caret", "turbo").is_err());
        assert!(validate_setting("test.highlight_active_word", "false").is_ok());
        assert!(validate_setting("test.show_live_stats", "true").is_ok());
        assert!(validate_setting("test.arena_cardless", "true").is_ok());
        assert!(validate_setting("test.arena_cardless", "false").is_ok());
        assert!(validate_setting("test.arena_cardless", "invalid").is_err());
        assert!(validate_setting("test.quote_language", "en").is_ok());
        assert!(validate_setting("history.filter.enabled", "true").is_ok());
        assert!(validate_setting("history.filter.enabled", "false").is_ok());
        assert!(validate_setting("history.filter.enabled", "invalid").is_err());
        assert!(validate_setting("history.filter.min_speed", "0").is_ok());
        assert!(validate_setting("history.filter.min_speed", "120.5").is_ok());
        assert!(validate_setting("history.filter.min_speed", "300").is_ok());
        assert!(validate_setting("history.filter.min_speed", "301").is_err());
        assert!(validate_setting("history.filter.min_speed", "-1").is_err());
        assert!(validate_setting("history.filter.min_accuracy", "0").is_ok());
        assert!(validate_setting("history.filter.min_accuracy", "95.5").is_ok());
        assert!(validate_setting("history.filter.min_accuracy", "100").is_ok());
        assert!(validate_setting("history.filter.min_accuracy", "101").is_err());
        assert!(validate_setting("history.filter.min_accuracy", "-5").is_err());
        assert!(validate_setting("sound.volume", "0.0").is_ok());
        assert!(validate_setting("sound.volume", "1.5").is_ok());
        assert!(validate_setting("sound.volume", "2.0").is_ok());
        assert!(validate_setting("sound.volume", "2.1").is_err());
        assert!(validate_setting("sound.volume", "-0.1").is_err());
        assert!(validate_setting("sound.enabled", "true").is_ok());
        assert!(validate_setting("sound.click_pack", "nk-creams").is_ok());
        assert!(validate_setting("sound.warning_seconds", "3").is_ok());
        assert!(validate_setting("learning.pref.sound_enabled", "true").is_ok());
        assert!(validate_setting("learning.pref.sound_enabled", "maybe").is_err());
        assert!(validate_setting("learning.pref.sound_volume", "0.0").is_ok());
        assert!(validate_setting("learning.pref.sound_volume", "1.25").is_ok());
        assert!(validate_setting("learning.pref.sound_volume", "2.0").is_ok());
        assert!(validate_setting("learning.pref.sound_volume", "2.1").is_err());
        assert!(validate_setting("learning.pref.sound_volume", "-0.1").is_err());
        assert!(validate_setting("learning.pref.sound_volume", "NaN").is_err());
        assert!(validate_setting("learning.pref.sound_click_pack", "cherry-mx-blue").is_ok());
        assert!(validate_setting("learning.pref.sound_click_pack", "   ").is_err());
        assert!(validate_setting("learning.pref.sound_error_pack", "error-damage").is_ok());
        assert!(validate_setting("learning.pref.font_size", "md").is_err());
        assert!(validate_setting("learning.pref.speed_unit", "wpm").is_ok());
        assert!(validate_setting("learning.pref.speed_unit", "cpm").is_ok());
        assert!(validate_setting("learning.pref.speed_unit", "kph").is_err());
        assert!(validate_setting("learning.pref.caret_style", "line").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "off").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "slow").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "medium").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "fast").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "true").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "false").is_ok());
        assert!(validate_setting("learning.pref.smooth_caret", "turbo").is_err());
        assert!(validate_setting("learning.pref.keymap_style", "staggered").is_ok());
        assert!(validate_setting("learning.pref.keymap_size", "1.5").is_ok());
        assert!(validate_setting("learning.pref.hand_guide_tip_glow", "true").is_ok());
        assert!(validate_setting("learning.pref.hand_guide_tip_glow", "false").is_ok());
        assert!(validate_setting("learning.pref.hand_guide_tip_glow", "maybe").is_err());
        assert!(validate_setting("learning.pref.hand_guide_finger_labels", "true").is_ok());
        assert!(validate_setting("learning.pref.hand_guide_finger_labels", "false").is_ok());
        assert!(validate_setting("learning.pref.hand_guide_finger_labels", "1").is_err());
        assert!(validate_setting("ui.keymap.enabled", "true").is_ok());
        assert!(validate_setting("ui.keymap.mode", "next").is_ok());
        assert!(validate_setting("ui.keymap.style", "split_matrix").is_ok());
        assert!(validate_setting("ui.keymap.legend", "dynamic").is_ok());
        assert!(validate_setting("ui.keymap.legend", "neon").is_err());
        assert!(validate_setting("ui.keymap.keys", "full").is_ok());
        assert!(validate_setting("ui.keymap.size", "1.2").is_ok());
        assert!(validate_setting("ui.keymap.size", "2.5").is_err());
        assert!(validate_setting("ui.keymap.layout", "qwerty-us").is_ok());
        assert!(validate_setting("ui.hand_guide.enabled", "true").is_ok());
        assert!(validate_setting("ui.hand_guide.mode", "next").is_ok());
        assert!(validate_setting("ui.hand_guide.preferred_mode", "react").is_ok());
        assert!(validate_setting("ui.hand_guide.mode", "invalid").is_err());
        assert!(validate_setting("ui.hand_guide.style", "robot").is_ok());
        assert!(validate_setting("ui.hand_guide.style", "minimal").is_ok());
        assert!(validate_setting("ui.hand_guide.style", "cyber").is_ok());
        assert!(validate_setting("ui.hand_guide.style", "neon").is_err());
        assert!(validate_setting("ui.hand_guide.legend", "keys").is_ok());
        assert!(validate_setting("ui.hand_guide.legend", "finger_name").is_ok());
        assert!(validate_setting("ui.hand_guide.legend", "blank").is_ok());
        assert!(validate_setting("ui.hand_guide.legend", "dynamic").is_ok());
        assert!(validate_setting("ui.hand_guide.legend", "emoji").is_err());
        assert!(validate_setting("ui.hand_guide.hands", "both").is_ok());
        assert!(validate_setting("ui.hand_guide.hands", "left").is_ok());
        assert!(validate_setting("ui.hand_guide.hands", "right").is_ok());
        assert!(validate_setting("ui.hand_guide.hands", "none").is_err());
        assert!(validate_setting("ui.hand_guide.size", "0.5").is_ok());
        assert!(validate_setting("ui.hand_guide.size", "1.2").is_ok());
        assert!(validate_setting("ui.hand_guide.size", "2.0").is_ok());
        assert!(validate_setting("ui.hand_guide.size", "2.5").is_err());
        assert!(validate_setting("ui.hand_guide.size", "0.4").is_err());
        assert!(validate_setting("ui.hand_guide.layout", "qwerty-us").is_ok());
        assert!(validate_setting("ui.hand_guide.layout", "   ").is_err());
        assert!(validate_setting("app.update.auto_check", "true").is_ok());
        assert!(validate_setting("app.update.auto_check", "false").is_ok());
        assert!(validate_setting("app.update.auto_check", "yes").is_err());
        assert!(validate_setting("app.update.etag", "\"abc123\"").is_ok());
        assert!(validate_setting("app.update.etag", "bad\netag").is_err());
        assert!(validate_setting("app.update.last_checked_at", "1734160000000").is_ok());
        assert!(validate_setting("app.update.last_checked_at", "not-a-num").is_err());
        assert!(validate_setting("app.update.skipped_version", "0.1.3").is_ok());
        assert!(validate_setting("app.update.skipped_version", "").is_ok());
        assert!(validate_setting("app.update.skipped_version", "v0.1.3!").is_err());
        assert!(validate_setting("app.update.cached_release_json", "{\"tagName\":\"v0.1.3\"}").is_ok());
        assert!(validate_setting("app.update.cached_release_json", "{invalid").is_err());
        assert!(validate_setting("unknown.key", "true").is_err());
    }
}
