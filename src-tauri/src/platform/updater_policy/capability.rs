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

//! Pure In-App Updater Pubkey, Target Key & Capability Decision Policy.
//! Zero filesystem, environment, network, DOM, or Tauri runtime I/O.

use serde::Serialize;

const PLACEHOLDER_PUBKEY_MARKERS: &[&str] = &["PLACEHOLDER", "YOUR_PUBLIC_KEY", "TODO"];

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

/// Verifies an optional expected version tag/semver matches the offered manifest version.
/// Normalizes whitespace and an optional leading `'v'`/`'V'`.
pub fn matches_expected_version(expected_version: Option<&str>, actual_version: &str) -> bool {
    let Some(raw_expected) = expected_version else {
        return true;
    };
    let norm_expected = raw_expected.trim().trim_start_matches(['v', 'V']);
    if norm_expected.is_empty() {
        return true;
    }
    let norm_actual = actual_version.trim().trim_start_matches(['v', 'V']);
    norm_expected == norm_actual
}

/// Validates that a Minisign public key string is non-empty and not a placeholder.
pub fn is_valid_pubkey_string(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.len() < 32 {
        return false;
    }
    let upper = trimmed.to_ascii_uppercase();
    !PLACEHOLDER_PUBKEY_MARKERS
        .iter()
        .any(|marker| upper.contains(marker))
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
    fn test_pubkey_string_validation() {
        assert!(!is_valid_pubkey_string(""));
        assert!(!is_valid_pubkey_string("short_key"));
        assert!(!is_valid_pubkey_string("YOUR_PUBLIC_KEY_CONTENT_HERE_1234567890"));
        assert!(!is_valid_pubkey_string("placeholder_minisign_public_key_1234567890"));
        assert!(!is_valid_pubkey_string("todo_replace_with_real_minisign_key_123456"));
        assert!(is_valid_pubkey_string("dW50cnVzdGVkIGNvbW1lbnQ6IG1pbmlzaWduIHB1YmxpYyBrZXk="));
    }

    #[test]
    fn test_matches_expected_version_normalizes_leading_v() {
        assert!(matches_expected_version(None, "0.2.0"));
        assert!(matches_expected_version(Some("   "), "0.2.0"));
        assert!(matches_expected_version(Some("0.2.0"), "0.2.0"));
        assert!(matches_expected_version(Some("v0.2.0"), "0.2.0"));
        assert!(matches_expected_version(Some("V0.2.0"), "v0.2.0"));
        assert!(!matches_expected_version(Some("0.2.0"), "0.2.1"));
        assert!(!matches_expected_version(Some("v0.1.9"), "0.2.0"));
    }
}
