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

//! Pure Download Progress Throttle & Strict SemVer Ordering Policy.
//! Zero filesystem, environment, network, DOM, or Tauri runtime I/O.

/// Minimum byte delta between throttled progress emissions (64 KiB).
pub const PROGRESS_MIN_BYTE_DELTA: u64 = 64 * 1024;
/// Minimum elapsed milliseconds between throttled progress emissions.
pub const PROGRESS_MIN_INTERVAL_MS: u128 = 50;

/// Computes clamped download percentage (`0..=100`) or `None` when total size is unknown.
pub fn compute_progress_percent(downloaded_bytes: u64, total_bytes: Option<u64>) -> Option<u8> {
    let total = total_bytes?;
    if total == 0 {
        return None;
    }
    let ratio = (downloaded_bytes.min(total) as u128 * 100) / (total as u128);
    Some(ratio.min(100) as u8)
}

/// Throttles IPC progress channel events to stay silky smooth without flooding WebView.
pub fn should_emit_progress(
    prev_bytes: u64,
    prev_elapsed_ms: u128,
    next_bytes: u64,
    total_bytes: Option<u64>,
) -> bool {
    if next_bytes == 0 {
        return true;
    }
    if let Some(total) = total_bytes
        && next_bytes >= total
    {
        return true;
    }
    if next_bytes.saturating_sub(prev_bytes) >= PROGRESS_MIN_BYTE_DELTA {
        return true;
    }
    prev_elapsed_ms >= PROGRESS_MIN_INTERVAL_MS
}

/// Defense-in-depth strict SemVer check (`candidate > current`) stripping optional `v` / `+build`.
pub fn is_strictly_newer_semver(candidate: &str, current: &str) -> bool {
    fn parse(raw: &str) -> Option<(u64, u64, u64, Vec<String>)> {
        let stripped = raw.trim().trim_start_matches('v').trim_start_matches('V');
        let no_build = stripped.split('+').next()?.trim();
        let (core, pre) = match no_build.split_once('-') {
            Some((c, p)) => (c, Some(p)),
            None => (no_build, None),
        };
        let mut parts = core.split('.');
        let major = parts.next()?.parse::<u64>().ok()?;
        let minor = parts.next()?.parse::<u64>().ok()?;
        let patch = parts.next()?.parse::<u64>().ok()?;
        if parts.next().is_some() {
            return None;
        }
        let prerelease = pre
            .map(|p| {
                p.split('.')
                    .filter(|s| !s.is_empty())
                    .map(|s| s.to_ascii_lowercase())
                    .collect()
            })
            .unwrap_or_default();
        Some((major, minor, patch, prerelease))
    }

    let (Some((cm, cn, cp, cpre)), Some((lm, ln, lp, lpre))) = (parse(current), parse(candidate))
    else {
        return false;
    };

    if (lm, ln, lp) != (cm, cn, cp) {
        return (lm, ln, lp) > (cm, cn, cp);
    }

    match (lpre.is_empty(), cpre.is_empty()) {
        (true, true) => false,
        (true, false) => true,
        (false, true) => false,
        (false, false) => {
            let max_len = lpre.len().max(cpre.len());
            for idx in 0..max_len {
                match (lpre.get(idx), cpre.get(idx)) {
                    (None, Some(_)) => return false,
                    (Some(_), None) => return true,
                    (Some(a), Some(b)) if a == b => continue,
                    (Some(a), Some(b)) => match (a.parse::<u64>(), b.parse::<u64>()) {
                        (Ok(an), Ok(bn)) => return an > bn,
                        (Ok(_), Err(_)) => return false,
                        (Err(_), Ok(_)) => return true,
                        (Err(_), Err(_)) => return a > b,
                    },
                    (None, None) => return false,
                }
            }
            false
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_progress_percent_and_throttle() {
        assert_eq!(compute_progress_percent(0, Some(100)), Some(0));
        assert_eq!(compute_progress_percent(50, Some(100)), Some(50));
        assert_eq!(compute_progress_percent(150, Some(100)), Some(100));
        assert_eq!(compute_progress_percent(50, None), None);
        assert_eq!(compute_progress_percent(50, Some(0)), None);

        assert!(should_emit_progress(0, 0, 0, Some(1000)));
        assert!(!should_emit_progress(100, 10, 200, Some(100_000)));
        assert!(should_emit_progress(0, 10, PROGRESS_MIN_BYTE_DELTA, Some(100_000)));
        assert!(should_emit_progress(100, PROGRESS_MIN_INTERVAL_MS, 200, Some(100_000)));
        assert!(should_emit_progress(999, 0, 1000, Some(1000)));
    }

    #[test]
    fn test_strict_semver_comparison() {
        assert!(is_strictly_newer_semver("v0.1.6", "0.1.5"));
        assert!(!is_strictly_newer_semver("0.1.5", "0.1.5"));
        assert!(!is_strictly_newer_semver("0.1.4", "0.1.5"));
        assert!(is_strictly_newer_semver("0.2.0", "0.2.0-rc.1"));
    }
}
