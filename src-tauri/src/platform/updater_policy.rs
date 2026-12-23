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

//! Pure In-App Updater Capability, Target Key, Progress Throttle & Error Policy.
//! Zero network, DOM, or Tauri runtime coupling (UNIX Rule of Separation).

use crate::platform::update_checker::RuntimeDistributionInfo;
use serde::Serialize;
use std::path::Path;

/// Minimum byte delta between throttled progress emissions (64 KiB).
pub const PROGRESS_MIN_BYTE_DELTA: u64 = 64 * 1024;
/// Minimum elapsed milliseconds between throttled progress emissions.
pub const PROGRESS_MIN_INTERVAL_MS: u128 = 50;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct InAppUpdateCapabilityInfo {
    pub supported: bool,
    pub reason: String,
    pub target_key: Option<String>,
    pub requires_admin_prompt: bool,
    pub reuses_webview2: bool,
    pub auto_restarts_on_install: bool,
}

#[derive(Debug, Clone)]
pub struct UpdaterCapabilityInput<'a> {
    pub os: &'a str,
    pub arch: &'a str,
    pub package_format: &'a str,
    pub pubkey_configured: bool,
    pub has_dpkg: bool,
    pub has_polkit_or_gui_sudo: bool,
    pub appimage_writable: bool,
    pub macos_updater_enabled: bool,
}

/// Validates that a Minisign public key string is non-empty and not a placeholder.
pub fn is_valid_pubkey_string(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.len() < 32 {
        return false;
    }
    let upper = trimmed.to_ascii_uppercase();
    if upper.contains("PLACEHOLDER") || upper.contains("YOUR_PUBLIC_KEY") || upper.contains("TODO")
    {
        return false;
    }
    true
}

/// Resolves the canonical `latest.json` target key for the detected OS/arch/format.
pub fn resolve_updater_target_key(os: &str, arch: &str, package_format: &str) -> Option<String> {
    let norm_arch = match arch {
        "aarch64" | "arm64" => "aarch64",
        "x86_64" | "x64" => "x86_64",
        _ => return None,
    };

    match (os, package_format) {
        ("windows", "exe") | ("windows", "nsis") => Some(format!("windows-{norm_arch}-nsis")),
        ("windows", "msi") => Some(format!("windows-{norm_arch}-msi")),
        ("linux", "appimage") => Some(format!("linux-{norm_arch}-appimage")),
        ("linux", "deb") => Some(format!("linux-{norm_arch}-deb")),
        ("macos", "dmg") | ("macos", "app") => Some(format!("darwin-{norm_arch}-app")),
        _ => None,
    }
}

/// Pure decision engine determining whether official in-app updates via
/// `tauri-plugin-updater` are supported, safe, and honest on this runtime.
pub fn resolve_in_app_update_capability(
    input: &UpdaterCapabilityInput<'_>,
) -> InAppUpdateCapabilityInfo {
    let unsupported = |reason: &str, reuses_webview2: bool| InAppUpdateCapabilityInfo {
        supported: false,
        reason: reason.to_string(),
        target_key: None,
        requires_admin_prompt: false,
        reuses_webview2,
        auto_restarts_on_install: false,
    };

    if input.os == "linux" && input.package_format == "flatpak" {
        return unsupported("managed_by_flatpak", false);
    }

    if input.os == "macos" && !input.macos_updater_enabled {
        return unsupported("macos_adhoc_unsigned", false);
    }

    let Some(target_key) = resolve_updater_target_key(input.os, input.arch, input.package_format)
    else {
        return unsupported("unsupported_format", false);
    };

    if !input.pubkey_configured {
        return unsupported("updater_unconfigured", input.os == "windows");
    }

    if input.os == "linux" && input.package_format == "appimage" && !input.appimage_writable {
        return unsupported("appimage_not_writable", false);
    }

    if input.os == "linux"
        && input.package_format == "deb"
        && (!input.has_dpkg || !input.has_polkit_or_gui_sudo)
    {
        return unsupported("missing_polkit_or_dpkg", false);
    }

    let is_windows = input.os == "windows";
    let is_deb = input.os == "linux" && input.package_format == "deb";
    let is_msi = is_windows && input.package_format == "msi";

    InAppUpdateCapabilityInfo {
        supported: true,
        reason: "ok".to_string(),
        target_key: Some(target_key),
        requires_admin_prompt: is_deb || is_msi,
        reuses_webview2: is_windows,
        auto_restarts_on_install: is_windows,
    }
}

fn binary_exists_in_path(name: &str) -> bool {
    let Some(path_var) = std::env::var_os("PATH") else {
        return false;
    };
    std::env::split_paths(&path_var).any(|dir| dir.join(name).is_file())
}

fn is_appimage_target_writable() -> bool {
    let Some(raw) = std::env::var_os("APPIMAGE") else {
        return false;
    };
    let appimage_path = Path::new(&raw);
    if !appimage_path.is_file() {
        return false;
    }
    let Some(parent) = appimage_path.parent() else {
        return false;
    };
    match std::fs::metadata(parent) {
        Ok(meta) => !meta.permissions().readonly(),
        Err(_) => false,
    }
}

/// Probes host runtime facts using zero subprocesses to compute honest capability metadata.
pub fn probe_updater_capability(
    dist: &RuntimeDistributionInfo,
    pubkey_configured: bool,
    macos_updater_enabled: bool,
) -> InAppUpdateCapabilityInfo {
    let has_dpkg = if dist.os == "linux" && dist.package_format == "deb" {
        Path::new("/usr/bin/dpkg").is_file() || binary_exists_in_path("dpkg")
    } else {
        false
    };

    let has_polkit_or_gui_sudo = if dist.os == "linux" && dist.package_format == "deb" {
        Path::new("/usr/bin/pkexec").is_file()
            || binary_exists_in_path("pkexec")
            || binary_exists_in_path("zenity")
            || binary_exists_in_path("kdialog")
    } else {
        false
    };

    let appimage_writable = if dist.os == "linux" && dist.package_format == "appimage" {
        is_appimage_target_writable()
    } else {
        false
    };

    resolve_in_app_update_capability(&UpdaterCapabilityInput {
        os: &dist.os,
        arch: &dist.arch,
        package_format: &dist.package_format,
        pubkey_configured,
        has_dpkg,
        has_polkit_or_gui_sudo,
        appimage_writable,
        macos_updater_enabled,
    })
}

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
    fn test_windows_nsis_and_msi_capabilities_and_webview2_reuse() {
        let nsis = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "windows",
            arch: "x86_64",
            package_format: "exe",
            pubkey_configured: true,
            has_dpkg: false,
            has_polkit_or_gui_sudo: false,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(nsis.supported);
        assert_eq!(nsis.target_key.as_deref(), Some("windows-x86_64-nsis"));
        assert!(nsis.reuses_webview2);
        assert!(nsis.auto_restarts_on_install);
        assert!(!nsis.requires_admin_prompt);

        let msi = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "windows",
            arch: "x86_64",
            package_format: "msi",
            pubkey_configured: true,
            has_dpkg: false,
            has_polkit_or_gui_sudo: false,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(msi.supported);
        assert_eq!(msi.target_key.as_deref(), Some("windows-x86_64-msi"));
        assert!(msi.reuses_webview2);
        assert!(msi.requires_admin_prompt);
    }

    #[test]
    fn test_linux_flatpak_deb_appimage_and_macos_capabilities() {
        let flatpak = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "linux",
            arch: "x86_64",
            package_format: "flatpak",
            pubkey_configured: true,
            has_dpkg: true,
            has_polkit_or_gui_sudo: true,
            appimage_writable: true,
            macos_updater_enabled: false,
        });
        assert!(!flatpak.supported);
        assert_eq!(flatpak.reason, "managed_by_flatpak");

        let deb_no_polkit = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "linux",
            arch: "x86_64",
            package_format: "deb",
            pubkey_configured: true,
            has_dpkg: true,
            has_polkit_or_gui_sudo: false,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(!deb_no_polkit.supported);
        assert_eq!(deb_no_polkit.reason, "missing_polkit_or_dpkg");

        let deb_ok = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "linux",
            arch: "x86_64",
            package_format: "deb",
            pubkey_configured: true,
            has_dpkg: true,
            has_polkit_or_gui_sudo: true,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(deb_ok.supported);
        assert!(deb_ok.requires_admin_prompt);
        assert_eq!(deb_ok.target_key.as_deref(), Some("linux-x86_64-deb"));

        let appimage_ro = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "linux",
            arch: "x86_64",
            package_format: "appimage",
            pubkey_configured: true,
            has_dpkg: false,
            has_polkit_or_gui_sudo: false,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(!appimage_ro.supported);
        assert_eq!(appimage_ro.reason, "appimage_not_writable");

        let mac_disabled = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "macos",
            arch: "arm64",
            package_format: "dmg",
            pubkey_configured: true,
            has_dpkg: false,
            has_polkit_or_gui_sudo: false,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(!mac_disabled.supported);
        assert_eq!(mac_disabled.reason, "macos_adhoc_unsigned");

        let unconfigured = resolve_in_app_update_capability(&UpdaterCapabilityInput {
            os: "windows",
            arch: "x86_64",
            package_format: "exe",
            pubkey_configured: false,
            has_dpkg: false,
            has_polkit_or_gui_sudo: false,
            appimage_writable: false,
            macos_updater_enabled: false,
        });
        assert!(!unconfigured.supported);
        assert_eq!(unconfigured.reason, "updater_unconfigured");
        assert!(unconfigured.reuses_webview2);
    }

    #[test]
    fn test_progress_percent_semver_and_error_classification() {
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

        assert!(is_strictly_newer_semver("v0.1.6", "0.1.5"));
        assert!(!is_strictly_newer_semver("0.1.5", "0.1.5"));
        assert!(!is_strictly_newer_semver("0.1.4", "0.1.5"));
        assert!(is_strictly_newer_semver("0.2.0", "0.2.0-rc.1"));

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

        assert!(!is_valid_pubkey_string(""));
        assert!(!is_valid_pubkey_string("YOUR_PUBLIC_KEY_CONTENT_HERE_1234567890"));
        assert!(is_valid_pubkey_string("dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk="));
    }
}
