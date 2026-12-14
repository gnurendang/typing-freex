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

//! Runtime OS/Distro/Format Detection and Data-Saving ETag Release Checker.
//! Isolated from `commands/` and `lib.rs` (UNIX Rule of Separation).

use serde::{Deserialize, Serialize};
use std::time::Duration;

pub const GITHUB_LATEST_RELEASE_API_URL: &str =
    "https://api.github.com/repos/gnurendang/typing-freex/releases/latest";
const MAX_RELEASE_PAYLOAD_BYTES: u64 = 128 * 1024;
const REQUEST_TIMEOUT_SECS: u64 = 5;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct RuntimeDistributionInfo {
    pub os: String,
    pub arch: String,
    pub distro_id: String,
    pub distro_name: String,
    pub package_format: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct ReleaseAssetInfo {
    pub name: String,
    pub size_bytes: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct UpdateCheckResponse {
    pub status: String,
    pub tag_name: Option<String>,
    pub published_at: Option<String>,
    pub etag: Option<String>,
    pub assets: Vec<ReleaseAssetInfo>,
    pub error_message: Option<String>,
}

#[derive(Debug, Clone)]
pub struct DistributionDetectionInput<'a> {
    pub os: &'a str,
    pub arch: &'a str,
    pub flatpak_id: Option<&'a str>,
    pub has_flatpak_info: bool,
    pub appimage_env: Option<&'a str>,
    pub appdir_env: Option<&'a str>,
    pub os_release_content: Option<&'a str>,
    pub exe_path: Option<&'a str>,
}

#[derive(Debug, Deserialize)]
struct GithubAssetRaw {
    name: String,
    size: Option<u64>,
}

#[derive(Debug, Deserialize)]
struct GithubReleaseRaw {
    tag_name: String,
    published_at: Option<String>,
    #[serde(default)]
    assets: Vec<GithubAssetRaw>,
}

fn parse_os_release(content: Option<&str>) -> (String, String) {
    let Some(raw) = content else {
        return ("unknown".to_string(), "GNU/Linux".to_string());
    };

    let mut id: Option<String> = None;
    let mut id_like: Option<String> = None;
    let mut pretty_name: Option<String> = None;
    let mut name: Option<String> = None;

    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        if let Some((k, v)) = trimmed.split_once('=') {
            let unquoted = v.trim().trim_matches('"').trim_matches('\'').trim();
            if unquoted.is_empty() {
                continue;
            }
            match k.trim() {
                "ID" => id = Some(unquoted.to_ascii_lowercase()),
                "ID_LIKE" => id_like = Some(unquoted.to_ascii_lowercase()),
                "PRETTY_NAME" => pretty_name = Some(unquoted.to_string()),
                "NAME" => name = Some(unquoted.to_string()),
                _ => {}
            }
        }
    }

    let resolved_id = match (id, id_like) {
        (Some(primary), Some(like)) if !like.is_empty() => format!("{primary} {like}"),
        (Some(primary), _) => primary,
        (None, Some(like)) => like,
        (None, None) => "unknown".to_string(),
    };

    let resolved_name = pretty_name
        .or(name)
        .unwrap_or_else(|| "GNU/Linux".to_string());

    (resolved_id, resolved_name)
}

fn is_debian_family_id(distro_id: &str) -> bool {
    distro_id.split_whitespace().any(|tok| {
        matches!(
            tok,
            "debian"
                | "ubuntu"
                | "linuxmint"
                | "pop"
                | "elementary"
                | "zorin"
                | "kali"
                | "neon"
                | "mx"
                | "antix"
                | "raspbian"
        )
    })
}

/// Pure OS, architecture, Linux distribution, and package format detector.
/// Zero filesystem or environment I/O for deterministic unit tests.
pub fn detect_runtime_distribution_from(
    input: &DistributionDetectionInput<'_>,
) -> RuntimeDistributionInfo {
    let os = match input.os {
        "linux" => "linux",
        "windows" => "windows",
        "macos" => "macos",
        _ => "unknown",
    }
    .to_string();

    let arch = match input.arch {
        "aarch64" | "arm64" => "arm64",
        "x86_64" | "x64" => "x86_64",
        other if !other.trim().is_empty() => other,
        _ => "unknown",
    }
    .to_string();

    if os == "linux" {
        let (distro_id, distro_name) = parse_os_release(input.os_release_content);
        let has_flatpak = input.has_flatpak_info
            || input
                .flatpak_id
                .map(|v| !v.trim().is_empty())
                .unwrap_or(false);
        let has_appimage = input
            .appimage_env
            .map(|v| !v.trim().is_empty())
            .unwrap_or(false)
            || input
                .appdir_env
                .map(|v| !v.trim().is_empty())
                .unwrap_or(false);

        let package_format = if has_flatpak {
            "flatpak"
        } else if has_appimage {
            "appimage"
        } else {
            let exe = input.exe_path.unwrap_or("");
            if (exe.starts_with("/usr/bin/") || exe.starts_with("/opt/"))
                && is_debian_family_id(&distro_id)
            {
                "deb"
            } else {
                "unknown"
            }
        }
        .to_string();

        return RuntimeDistributionInfo {
            os,
            arch,
            distro_id,
            distro_name,
            package_format,
        };
    }

    if os == "windows" {
        let exe_lower = input.exe_path.unwrap_or("").to_ascii_lowercase();
        let package_format = if exe_lower.contains("\\program files\\") {
            "msi"
        } else {
            "exe"
        }
        .to_string();

        return RuntimeDistributionInfo {
            os,
            arch,
            distro_id: "windows".to_string(),
            distro_name: "Windows".to_string(),
            package_format,
        };
    }

    if os == "macos" {
        return RuntimeDistributionInfo {
            os,
            arch,
            distro_id: "macos".to_string(),
            distro_name: "macOS".to_string(),
            package_format: "dmg".to_string(),
        };
    }

    RuntimeDistributionInfo {
        os,
        arch,
        distro_id: "unknown".to_string(),
        distro_name: "Unknown".to_string(),
        package_format: "unknown".to_string(),
    }
}

/// Detects active runtime OS, architecture, Linux distribution, and bundle format.
pub fn current_runtime_distribution() -> RuntimeDistributionInfo {
    let flatpak_id = std::env::var("FLATPAK_ID").ok();
    let has_flatpak_info = std::path::Path::new("/.flatpak-info").exists();
    let appimage_env = std::env::var("APPIMAGE").ok();
    let appdir_env = std::env::var("APPDIR").ok();
    let os_release_content = if cfg!(target_os = "linux") {
        std::fs::read_to_string("/etc/os-release").ok()
    } else {
        None
    };
    let exe_path = std::env::current_exe()
        .ok()
        .map(|p| p.to_string_lossy().into_owned());

    detect_runtime_distribution_from(&DistributionDetectionInput {
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
        flatpak_id: flatpak_id.as_deref(),
        has_flatpak_info,
        appimage_env: appimage_env.as_deref(),
        appdir_env: appdir_env.as_deref(),
        os_release_content: os_release_content.as_deref(),
        exe_path: exe_path.as_deref(),
    })
}

fn sanitize_etag(raw: Option<&str>) -> Option<String> {
    let trimmed = raw?.trim();
    if trimmed.is_empty() || trimmed.len() > 128 {
        return None;
    }
    if trimmed.chars().any(|c| c.is_control()) {
        return None;
    }
    Some(trimmed.to_string())
}

/// Pure JSON parser for GitHub latest release payloads (capped & zero network I/O).
pub fn parse_github_release_payload(
    json_body: &str,
    response_etag: Option<&str>,
) -> Result<UpdateCheckResponse, String> {
    let parsed: GithubReleaseRaw =
        serde_json::from_str(json_body).map_err(|e| format!("Invalid release JSON: {e}"))?;
    let tag_name = parsed.tag_name.trim().to_string();
    if tag_name.is_empty() {
        return Err("Release payload missing tag_name".to_string());
    }

    let assets = parsed
        .assets
        .into_iter()
        .take(32)
        .filter_map(|a| {
            let name = a.name.trim().to_string();
            if name.is_empty() {
                return None;
            }
            Some(ReleaseAssetInfo {
                name,
                size_bytes: a.size.unwrap_or(0),
            })
        })
        .collect();

    Ok(UpdateCheckResponse {
        status: "ok".to_string(),
        tag_name: Some(tag_name),
        published_at: parsed.published_at,
        etag: sanitize_etag(response_etag),
        assets,
        error_message: None,
    })
}

/// Checks the latest release metadata using HTTP conditional GET (`If-None-Match` ETag)
/// strictly against `GITHUB_LATEST_RELEASE_API_URL` (zero arbitrary URLs, 5s timeout, 128 KiB cap).
pub fn check_latest_release(etag: Option<&str>) -> UpdateCheckResponse {
    let config = ureq::Agent::config_builder()
        .timeout_global(Some(Duration::from_secs(REQUEST_TIMEOUT_SECS)))
        .http_status_as_error(false)
        .build();
    let agent: ureq::Agent = config.into();

    let user_agent = format!("TypingFreeX/{}", env!("CARGO_PKG_VERSION"));
    let mut request = agent
        .get(GITHUB_LATEST_RELEASE_API_URL)
        .header("Accept", "application/vnd.github+json")
        .header("X-GitHub-Api-Version", "2022-11-28")
        .header("User-Agent", &user_agent);

    if let Some(clean_etag) = sanitize_etag(etag) {
        request = request.header("If-None-Match", &clean_etag);
    }

    let mut response = match request.call() {
        Ok(resp) => resp,
        Err(err) => {
            let is_transport = matches!(
                err,
                ureq::Error::HostNotFound
                    | ureq::Error::ConnectionFailed
                    | ureq::Error::Timeout(_)
                    | ureq::Error::Io(_)
            );
            return UpdateCheckResponse {
                status: if is_transport { "offline" } else { "error" }.to_string(),
                tag_name: None,
                published_at: None,
                etag: sanitize_etag(etag),
                assets: Vec::new(),
                error_message: Some(err.to_string()),
            };
        }
    };

    let status_code = response.status().as_u16();
    let next_etag = response
        .headers()
        .get("etag")
        .and_then(|v| v.to_str().ok())
        .map(str::to_string);

    if status_code == 304 {
        return UpdateCheckResponse {
            status: "not_modified".to_string(),
            tag_name: None,
            published_at: None,
            etag: sanitize_etag(next_etag.as_deref()).or_else(|| sanitize_etag(etag)),
            assets: Vec::new(),
            error_message: None,
        };
    }

    if !(200..300).contains(&status_code) {
        return UpdateCheckResponse {
            status: "error".to_string(),
            tag_name: None,
            published_at: None,
            etag: sanitize_etag(etag),
            assets: Vec::new(),
            error_message: Some(format!("HTTP {status_code}")),
        };
    }

    let body_text = match response
        .body_mut()
        .with_config()
        .limit(MAX_RELEASE_PAYLOAD_BYTES)
        .read_to_string()
    {
        Ok(text) => text,
        Err(err) => {
            return UpdateCheckResponse {
                status: "error".to_string(),
                tag_name: None,
                published_at: None,
                etag: sanitize_etag(etag),
                assets: Vec::new(),
                error_message: Some(format!("Failed to read release body: {err}")),
            };
        }
    };

    match parse_github_release_payload(&body_text, next_etag.as_deref()) {
        Ok(parsed) => parsed,
        Err(err) => UpdateCheckResponse {
            status: "error".to_string(),
            tag_name: None,
            published_at: None,
            etag: sanitize_etag(etag),
            assets: Vec::new(),
            error_message: Some(err),
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_detect_linux_flatpak() {
        let info = detect_runtime_distribution_from(&DistributionDetectionInput {
            os: "linux",
            arch: "x86_64",
            flatpak_id: Some("com.typing_freex.app"),
            has_flatpak_info: true,
            appimage_env: None,
            appdir_env: None,
            os_release_content: Some("ID=org.gnome.Platform\nPRETTY_NAME=\"GNOME 51\"\n"),
            exe_path: Some("/app/bin/typing_freex"),
        });
        assert_eq!(info.os, "linux");
        assert_eq!(info.arch, "x86_64");
        assert_eq!(info.package_format, "flatpak");
    }

    #[test]
    fn test_detect_linux_appimage_on_debian() {
        let info = detect_runtime_distribution_from(&DistributionDetectionInput {
            os: "linux",
            arch: "x86_64",
            flatpak_id: None,
            has_flatpak_info: false,
            appimage_env: Some("/home/user/TypingFreeX.AppImage"),
            appdir_env: Some("/tmp/.mount_Typing"),
            os_release_content: Some("ID=debian\nPRETTY_NAME=\"Debian GNU/Linux 13\"\n"),
            exe_path: Some("/tmp/.mount_Typing/usr/bin/typing_freex"),
        });
        assert_eq!(info.package_format, "appimage");
        assert_eq!(info.distro_id, "debian");
        assert_eq!(info.distro_name, "Debian GNU/Linux 13");
    }

    #[test]
    fn test_detect_linux_deb_on_ubuntu() {
        let info = detect_runtime_distribution_from(&DistributionDetectionInput {
            os: "linux",
            arch: "x86_64",
            flatpak_id: None,
            has_flatpak_info: false,
            appimage_env: None,
            appdir_env: None,
            os_release_content: Some("ID=ubuntu\nID_LIKE=debian\nPRETTY_NAME=\"Ubuntu 24.04 LTS\"\n"),
            exe_path: Some("/usr/bin/typing_freex"),
        });
        assert_eq!(info.package_format, "deb");
        assert_eq!(info.distro_id, "ubuntu debian");
    }

    #[test]
    fn test_detect_macos_arm64_and_windows() {
        let mac = detect_runtime_distribution_from(&DistributionDetectionInput {
            os: "macos",
            arch: "aarch64",
            flatpak_id: None,
            has_flatpak_info: false,
            appimage_env: None,
            appdir_env: None,
            os_release_content: None,
            exe_path: Some("/Applications/Typing FreeX.app/Contents/MacOS/typing_freex"),
        });
        assert_eq!(mac.os, "macos");
        assert_eq!(mac.arch, "arm64");
        assert_eq!(mac.package_format, "dmg");

        let win = detect_runtime_distribution_from(&DistributionDetectionInput {
            os: "windows",
            arch: "x86_64",
            flatpak_id: None,
            has_flatpak_info: false,
            appimage_env: None,
            appdir_env: None,
            os_release_content: None,
            exe_path: Some("C:\\Users\\Alice\\AppData\\Local\\Typing FreeX\\typing_freex.exe"),
        });
        assert_eq!(win.os, "windows");
        assert_eq!(win.arch, "x86_64");
        assert_eq!(win.package_format, "exe");
    }

    #[test]
    fn test_parse_github_release_payload_extracts_assets() {
        let payload = r#"{
            "tag_name": "v0.1.3",
            "published_at": "2026-10-01T10:00:00Z",
            "assets": [
                { "name": "TypingFreeX-0.1.3-gnu-linux-x86_64.AppImage", "size": 24000000 },
                { "name": "TypingFreeX-0.1.3-gnu-linux-x86_64.deb", "size": 12000000 }
            ]
        }"#;
        let parsed = parse_github_release_payload(payload, Some("\"abc123\"")).unwrap();
        assert_eq!(parsed.status, "ok");
        assert_eq!(parsed.tag_name.as_deref(), Some("v0.1.3"));
        assert_eq!(parsed.etag.as_deref(), Some("\"abc123\""));
        assert_eq!(parsed.assets.len(), 2);
        assert_eq!(parsed.assets[0].size_bytes, 24000000);
    }
}
