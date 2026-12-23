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

//! Host Runtime Capability Probe (OS I/O boundary for `updater_policy`).
//! Only module in `updater_policy` permitted to inspect `std::env`, `std::fs`, or `std::path`.

use super::capability::{
    InAppUpdateCapabilityInfo, UpdaterCapabilityInput, resolve_in_app_update_capability,
};
use crate::platform::update_checker::RuntimeDistributionInfo;
use std::path::Path;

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
