// Typing FreeX — Offline Typing Test Engine
// Copyright (C) 2026 Typing FreeX Contributors
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU Affero General Public License as published by
// the Free Software Foundation, version 3 of the License.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU Affero General Public License for more details.
//
// You should have received a copy of the GNU Affero General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

//! Audio sample input validation and dev-mode asset fallback boundary.
//! Keeps `commands::audio` a thin Tauri IPC adapter free of path parsing,
//! size-limit duplication, and filesystem fallback logic.

use std::fs;
use std::path::Path;

use crate::audio::wav::MAX_WAV_BYTES;

/// HTTP/IPC header carrying the sample identifier for raw binary registration.
pub const SAMPLE_ID_HEADER: &str = "x-sample-id";

/// Sanitizes a bundled sound asset path so only normalized `sounds/*` paths pass.
pub fn sanitize_sound_asset_path(raw: &str) -> Option<&str> {
    let trimmed = raw.trim().trim_start_matches('/');
    if trimmed.is_empty()
        || trimmed.contains('\\')
        || trimmed.contains("..")
        || !trimmed.starts_with("sounds/")
    {
        return None;
    }
    Some(trimmed)
}

/// Trims and validates a non-empty sample identifier header value.
pub fn extract_sample_id(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return None;
    }
    Some(trimmed.to_string())
}

/// Dev-mode filesystem fallback for `tauri dev` before Vite emits `dist/` assets.
/// Skips missing, unreadable, or oversized files exceeding [`MAX_WAV_BYTES`].
pub fn load_dev_bundled_wav(rel_path: &str) -> Option<Vec<u8>> {
    let dev_candidates = [
        format!("static/{rel_path}"),
        format!("../static/{rel_path}"),
    ];
    for candidate in &dev_candidates {
        let p = Path::new(candidate);
        if p.is_file()
            && let Ok(meta) = fs::metadata(p)
            && meta.len() <= MAX_WAV_BYTES as u64
            && let Ok(bytes) = fs::read(p)
        {
            return Some(bytes);
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sanitize_sound_asset_path_accepts_valid_paths() {
        assert_eq!(sanitize_sound_asset_path("sounds/mech/1.wav"), Some("sounds/mech/1.wav"));
        assert_eq!(sanitize_sound_asset_path("/sounds/mech/1.wav"), Some("sounds/mech/1.wav"));
        assert_eq!(sanitize_sound_asset_path("  sounds/bell.wav  "), Some("sounds/bell.wav"));
    }

    #[test]
    fn test_sanitize_sound_asset_path_rejects_invalid_paths() {
        assert_eq!(sanitize_sound_asset_path(""), None);
        assert_eq!(sanitize_sound_asset_path("   "), None);
        assert_eq!(sanitize_sound_asset_path("../sounds/a.wav"), None);
        assert_eq!(sanitize_sound_asset_path("sounds/../secret.wav"), None);
        assert_eq!(sanitize_sound_asset_path("sounds\\mech\\1.wav"), None);
        assert_eq!(sanitize_sound_asset_path("images/logo.png"), None);
    }

    #[test]
    fn test_extract_sample_id_trims_and_rejects_empty() {
        assert_eq!(extract_sample_id("mech/1"), Some("mech/1".to_string()));
        assert_eq!(extract_sample_id("  mech/1  "), Some("mech/1".to_string()));
        assert_eq!(extract_sample_id(""), None);
        assert_eq!(extract_sample_id("   \t  "), None);
    }

    #[test]
    fn test_load_dev_bundled_wav_returns_none_for_missing_file() {
        assert_eq!(load_dev_bundled_wav("sounds/__nonexistent_test_file__.wav"), None);
    }
}
