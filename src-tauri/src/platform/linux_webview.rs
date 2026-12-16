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

//! Pure Linux WebKitGTK GPU & Session Quirk Policy.
//!
//! Avoids globally disabling DMA-BUF hardware acceleration on Intel/AMD Mesa systems
//! (where DMA-BUF provides fast zero-copy composition) while safely engaging SHM and
//! explicit-sync mitigations on proprietary NVIDIA / Wayland stacks to prevent blank
//! surfaces and Wayland Protocol Error 71 / SEGVs.

#[cfg(target_os = "linux")]
use std::fs;
#[cfg(target_os = "linux")]
use std::path::Path;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LinuxGpuVendor {
    Nvidia,
    NonNvidia,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct LinuxWebviewEnvInput {
    pub vendor: LinuxGpuVendor,
    pub is_wayland: bool,
    pub has_disable_dmabuf_override: bool,
    pub has_force_shm_override: bool,
    pub has_nv_explicit_sync_override: bool,
    pub has_gst_audio_sink_override: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct LinuxWebviewEnvDecision {
    pub force_shm: bool,
    pub nv_disable_explicit_sync: bool,
    pub gst_audio_sink_auto: bool,
}

/// Pure helper: treats `"1"` / `"true"` / `"yes"` as an explicit disable-DMABUF override,
/// while `"0"` / `"false"` / empty (e.g. legacy runtime defaults) do not suppress SHM safety.
pub fn is_truthy_env_override(raw: Option<&str>) -> bool {
    matches!(
        raw.map(str::trim).map(str::to_ascii_lowercase).as_deref(),
        Some("1" | "true" | "yes" | "on")
    )
}

/// Pure policy resolver: decides which Linux WebKitGTK/GStreamer environment variables
/// should be injected before WebView initialization. Zero filesystem or env I/O.
pub fn resolve_linux_webview_env(input: &LinuxWebviewEnvInput) -> LinuxWebviewEnvDecision {
    let is_nvidia = input.vendor == LinuxGpuVendor::Nvidia;
    let is_unknown_wayland =
        input.vendor == LinuxGpuVendor::Unknown && input.is_wayland;
    let user_set_dmabuf_mode =
        input.has_disable_dmabuf_override || input.has_force_shm_override;

    LinuxWebviewEnvDecision {
        force_shm: (is_nvidia || is_unknown_wayland) && !user_set_dmabuf_mode,
        nv_disable_explicit_sync: is_nvidia
            && input.is_wayland
            && !input.has_nv_explicit_sync_override,
        gst_audio_sink_auto: !input.has_gst_audio_sink_override,
    }
}

/// Pure classification helper for DRM PCI vendor IDs (`0x10de` = NVIDIA).
pub fn classify_drm_vendors<'a, I>(vendors: I, has_proc_nvidia: bool) -> LinuxGpuVendor
where
    I: IntoIterator<Item = &'a str>,
{
    if has_proc_nvidia {
        return LinuxGpuVendor::Nvidia;
    }

    let mut saw_any_drm = false;
    for raw in vendors {
        let trimmed = raw.trim();
        if trimmed.is_empty() {
            continue;
        }
        saw_any_drm = true;
        if trimmed.eq_ignore_ascii_case("0x10de") {
            return LinuxGpuVendor::Nvidia;
        }
    }

    if saw_any_drm {
        LinuxGpuVendor::NonNvidia
    } else {
        LinuxGpuVendor::Unknown
    }
}

/// Pure classification helper for PCI display controller vendor IDs (`0x03*` class devices).
pub fn classify_pci_display_vendors<'a, I>(entries: I) -> LinuxGpuVendor
where
    I: IntoIterator<Item = (&'a str, &'a str)>,
{
    let mut saw_display = false;
    for (pci_class, vendor) in entries {
        let class_trimmed = pci_class.trim();
        let vendor_trimmed = vendor.trim();
        if !class_trimmed.to_ascii_lowercase().starts_with("0x03") || vendor_trimmed.is_empty() {
            continue;
        }
        saw_display = true;
        if vendor_trimmed.eq_ignore_ascii_case("0x10de") {
            return LinuxGpuVendor::Nvidia;
        }
    }

    if saw_display {
        LinuxGpuVendor::NonNvidia
    } else {
        LinuxGpuVendor::Unknown
    }
}

#[cfg(target_os = "linux")]
fn detect_linux_gpu_vendor() -> LinuxGpuVendor {
    let has_proc_nvidia = Path::new("/proc/driver/nvidia/version").exists();
    if has_proc_nvidia {
        return LinuxGpuVendor::Nvidia;
    }

    let mut vendors = Vec::new();
    if let Ok(entries) = fs::read_dir("/sys/class/drm") {
        for entry in entries.flatten() {
            let name = entry.file_name();
            let name_str = name.to_string_lossy();
            if !name_str.starts_with("card") || name_str.contains('-') {
                continue;
            }
            let vendor_path = entry.path().join("device").join("vendor");
            if let Ok(content) = fs::read_to_string(vendor_path) {
                vendors.push(content);
            }
        }
    }

    let refs: Vec<&str> = vendors.iter().map(|s| s.as_str()).collect();
    let drm_vendor = classify_drm_vendors(refs, false);
    if drm_vendor != LinuxGpuVendor::Unknown {
        return drm_vendor;
    }

    let mut pci_pairs: Vec<(String, String)> = Vec::new();
    if let Ok(pci_entries) = fs::read_dir("/sys/bus/pci/devices") {
        for entry in pci_entries.flatten() {
            let base = entry.path();
            if let (Ok(class_id), Ok(vendor_id)) = (
                fs::read_to_string(base.join("class")),
                fs::read_to_string(base.join("vendor")),
            ) {
                pci_pairs.push((class_id, vendor_id));
            }
        }
    }
    let pci_refs: Vec<(&str, &str)> = pci_pairs
        .iter()
        .map(|(c, v)| (c.as_str(), v.as_str()))
        .collect();
    classify_pci_display_vendors(pci_refs)
}

#[cfg(target_os = "linux")]
pub fn apply_linux_webview_env_policy() {
    let is_wayland = std::env::var_os("WAYLAND_DISPLAY").is_some()
        || std::env::var("XDG_SESSION_TYPE")
            .map(|v| v.eq_ignore_ascii_case("wayland"))
            .unwrap_or(false);

    let disable_dmabuf_val = std::env::var("WEBKIT_DISABLE_DMABUF_RENDERER").ok();
    let input = LinuxWebviewEnvInput {
        vendor: detect_linux_gpu_vendor(),
        is_wayland,
        has_disable_dmabuf_override: is_truthy_env_override(disable_dmabuf_val.as_deref()),
        has_force_shm_override: std::env::var_os("WEBKIT_DMABUF_RENDERER_FORCE_SHM").is_some(),
        has_nv_explicit_sync_override: std::env::var_os("__NV_DISABLE_EXPLICIT_SYNC").is_some(),
        has_gst_audio_sink_override: std::env::var_os("GST_AUDIO_SINK").is_some(),
    };

    let decision = resolve_linux_webview_env(&input);

    if decision.force_shm {
        // SAFETY: Called once at process startup before spawning background threads or GTK/WebKit.
        unsafe { std::env::set_var("WEBKIT_DMABUF_RENDERER_FORCE_SHM", "1") };
    }
    if decision.nv_disable_explicit_sync {
        // SAFETY: Called once at process startup before spawning background threads or GTK/WebKit.
        unsafe { std::env::set_var("__NV_DISABLE_EXPLICIT_SYNC", "1") };
    }
    if decision.gst_audio_sink_auto {
        // SAFETY: Ensures WebKitGTK / GStreamer routes Web Audio streams through PipeWire/Pulse/ALSA.
        unsafe { std::env::set_var("GST_AUDIO_SINK", "autoaudiosink") };
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_intel_amd_keeps_dmabuf_enabled() {
        let decision = resolve_linux_webview_env(&LinuxWebviewEnvInput {
            vendor: LinuxGpuVendor::NonNvidia,
            is_wayland: true,
            has_disable_dmabuf_override: false,
            has_force_shm_override: false,
            has_nv_explicit_sync_override: false,
            has_gst_audio_sink_override: false,
        });

        assert!(!decision.force_shm);
        assert!(!decision.nv_disable_explicit_sync);
        assert!(decision.gst_audio_sink_auto);
    }

    #[test]
    fn test_nvidia_wayland_engages_shm_and_explicit_sync_fix() {
        let decision = resolve_linux_webview_env(&LinuxWebviewEnvInput {
            vendor: LinuxGpuVendor::Nvidia,
            is_wayland: true,
            has_disable_dmabuf_override: false,
            has_force_shm_override: false,
            has_nv_explicit_sync_override: false,
            has_gst_audio_sink_override: true,
        });

        assert!(decision.force_shm);
        assert!(decision.nv_disable_explicit_sync);
        assert!(!decision.gst_audio_sink_auto);
    }

    #[test]
    fn test_user_env_overrides_are_respected() {
        let decision = resolve_linux_webview_env(&LinuxWebviewEnvInput {
            vendor: LinuxGpuVendor::Nvidia,
            is_wayland: true,
            has_disable_dmabuf_override: true,
            has_force_shm_override: false,
            has_nv_explicit_sync_override: true,
            has_gst_audio_sink_override: false,
        });

        assert!(!decision.force_shm);
        assert!(!decision.nv_disable_explicit_sync);
        assert!(decision.gst_audio_sink_auto);
    }

    #[test]
    fn test_classify_drm_vendors() {
        assert_eq!(
            classify_drm_vendors(["0x8086"], false),
            LinuxGpuVendor::NonNvidia
        );
        assert_eq!(
            classify_drm_vendors(["0x1002", "0x10de"], false),
            LinuxGpuVendor::Nvidia
        );
        assert_eq!(
            classify_drm_vendors(["0x8086"], true),
            LinuxGpuVendor::Nvidia
        );
        assert_eq!(classify_drm_vendors([], false), LinuxGpuVendor::Unknown);
    }

    #[test]
    fn test_unknown_wayland_engages_shm_safety_and_zero_override_is_ignored() {
        assert!(!is_truthy_env_override(None));
        assert!(!is_truthy_env_override(Some("0")));
        assert!(!is_truthy_env_override(Some("false")));
        assert!(is_truthy_env_override(Some("1")));
        assert!(is_truthy_env_override(Some("true")));

        let decision = resolve_linux_webview_env(&LinuxWebviewEnvInput {
            vendor: LinuxGpuVendor::Unknown,
            is_wayland: true,
            has_disable_dmabuf_override: is_truthy_env_override(Some("0")),
            has_force_shm_override: false,
            has_nv_explicit_sync_override: false,
            has_gst_audio_sink_override: false,
        });

        assert!(decision.force_shm);
        assert!(!decision.nv_disable_explicit_sync);
    }

    #[test]
    fn test_classify_pci_display_vendors_filters_non_display_and_detects_nvidia() {
        // Non-display Intel USB/chipset (0x0c03) must not mask NVIDIA or classify as GPU
        assert_eq!(
            classify_pci_display_vendors([("0x0c0300", "0x8086")]),
            LinuxGpuVendor::Unknown
        );
        // Intel/AMD display controllers classify as NonNvidia
        assert_eq!(
            classify_pci_display_vendors([("0x030000", "0x8086"), ("0x040300", "0x1022")]),
            LinuxGpuVendor::NonNvidia
        );
        // NVIDIA 3D/VGA controller wins even when paired with integrated Intel GPU
        assert_eq!(
            classify_pci_display_vendors([("0x030000", "0x8086"), ("0x030200", "0x10de")]),
            LinuxGpuVendor::Nvidia
        );
    }
}
