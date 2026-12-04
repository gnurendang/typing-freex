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

//! Allowlisted external URL validation and OS default browser launcher.
//! Isolated from `commands/` and `lib.rs` (UNIX Rule of Separation).

use crate::error::{AppError, AppResult};
use std::process::{Command, Stdio};

pub const ALLOWED_EXTERNAL_URLS: &[&str] = &["https://trakteer.id/gnurendang"];

/// Validates that `url` matches an entry in `ALLOWED_EXTERNAL_URLS` and returns
/// the static string slice so arbitrary user input never reaches OS launchers.
pub fn validate_external_url(url: &str) -> AppResult<&'static str> {
    let trimmed = url.trim();
    ALLOWED_EXTERNAL_URLS
        .iter()
        .copied()
        .find(|allowed| *allowed == trimmed)
        .ok_or_else(|| AppError::Validation("External URL is not in the allowlist.".to_string()))
}

/// Spawns the OS default browser non-blockingly for an allowlisted external URL.
pub fn open_external_url_in_browser(url: &str) -> AppResult<()> {
    let safe_url = validate_external_url(url)?;

    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(safe_url)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| AppError::Io(format!("Failed to launch xdg-open: {e}")))?;
        return Ok(());
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(safe_url)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| AppError::Io(format!("Failed to launch open: {e}")))?;
        return Ok(());
    }

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x0800_0000;

        Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", safe_url])
            .creation_flags(CREATE_NO_WINDOW)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| AppError::Io(format!("Failed to launch rundll32: {e}")))?;
        return Ok(());
    }

    #[cfg(not(any(target_os = "linux", target_os = "macos", target_os = "windows")))]
    {
        let _ = safe_url;
        Err(AppError::Io(
            "Unsupported operating system for external URL launch.".to_string(),
        ))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_validate_external_url_allows_trakteer() {
        assert_eq!(
            validate_external_url("https://trakteer.id/gnurendang").unwrap(),
            "https://trakteer.id/gnurendang"
        );
        assert_eq!(
            validate_external_url("  https://trakteer.id/gnurendang  ").unwrap(),
            "https://trakteer.id/gnurendang"
        );
    }

    #[test]
    fn test_validate_external_url_rejects_unlisted_urls() {
        assert!(validate_external_url("").is_err());
        assert!(validate_external_url("http://trakteer.id/gnurendang").is_err());
        assert!(validate_external_url("https://trakteer.id/other").is_err());
        assert!(validate_external_url("https://example.com").is_err());
        assert!(validate_external_url("javascript:alert(1)").is_err());
        assert!(validate_external_url("file:///etc/passwd").is_err());
    }
}
