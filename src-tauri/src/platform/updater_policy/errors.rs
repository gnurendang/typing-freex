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

//! Pure Updater Error Classification Policy.
//! Zero filesystem, environment, network, DOM, or Tauri runtime I/O.

/// Maps raw `tauri-plugin-updater` or OS error text to stable frontend error codes.
pub fn classify_updater_error(err_msg: &str) -> &'static str {
    let lower = err_msg.to_ascii_lowercase();
    if lower.contains("cancel") || lower.contains("dismissed") || lower.contains("aborted by user")
    {
        "user_cancelled"
    } else if lower.contains("trusted comment")
        || lower.contains("signed version")
        || lower.contains("version mismatch")
    {
        "version_mismatch"
    } else if lower.contains("signature") || lower.contains("minisign") {
        "signature_invalid"
    } else if lower.contains("target not found") || lower.contains("platform") {
        "target_not_found"
    } else if lower.contains("no space")
        || lower.contains("disk full")
        || lower.contains("os error 28")
        || lower.contains("os error 112")
    {
        "disk_full"
    } else if lower.contains("permission denied")
        || lower.contains("read-only")
        || lower.contains("access is denied")
        || lower.contains("os error 13")
        || lower.contains("os error 5")
    {
        "permission_denied"
    } else if lower.contains("dns")
        || lower.contains("timeout")
        || lower.contains("timed out")
        || lower.contains("network")
        || lower.contains("connect")
        || lower.contains("failed to fetch")
        || lower.contains("http")
        || lower.contains("reqwest")
    {
        "network_error"
    } else {
        "install_failed"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_error_classification() {
        assert_eq!(classify_updater_error("Invalid signature format"), "signature_invalid");
        assert_eq!(
            classify_updater_error("Signed version mismatch in trusted comment"),
            "version_mismatch"
        );
        assert_eq!(classify_updater_error("No space left on device (os error 28)"), "disk_full");
        assert_eq!(classify_updater_error("Permission denied (os error 13)"), "permission_denied");
        assert_eq!(classify_updater_error("Request timed out"), "network_error");
        assert_eq!(classify_updater_error("Request dismissed by user"), "user_cancelled");
        assert_eq!(classify_updater_error("Something unexpected"), "install_failed");
    }
}
