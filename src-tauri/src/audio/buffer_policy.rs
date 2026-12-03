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

use cpal::{BufferSize, HostId, SupportedBufferSize};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum HostBackendKind {
    WindowsWasapi,
    LinuxPulseOrPipewire,
    LinuxAlsa,
    MacOsCoreAudio,
    Other,
}

pub fn classify_host_id(host_id: HostId) -> HostBackendKind {
    let name = format!("{:?}", host_id).to_lowercase();
    if name.contains("wasapi") {
        HostBackendKind::WindowsWasapi
    } else if name.contains("pulse") || name.contains("pipewire") {
        HostBackendKind::LinuxPulseOrPipewire
    } else if name.contains("alsa") {
        HostBackendKind::LinuxAlsa
    } else if name.contains("coreaudio") {
        HostBackendKind::MacOsCoreAudio
    } else {
        HostBackendKind::Other
    }
}

/// Computes an XRUN-free, low-latency CPAL `BufferSize` policy tailored to each OS audio server.
///
/// - **Windows 10/11 WASAPI**: Uses `BufferSize::Default` (follows Windows 10ms shared-mode period,
///   avoiding `Fixed(256)` period-alignment glitches or init failures on `IAudioClient`).
/// - **GNU/Linux PulseAudio / PipeWire**: Scales quantum cleanly (`512` frames @ <=48kHz = ~10.6ms,
///   `1024` frames @ >48kHz) to eliminate `--release` ringbuffer starvation while staying below
///   human latency perception (~15ms).
/// - **GNU/Linux Raw ALSA**: Uses `1024` frames total ring buffer (`256-512` frames/period),
///   eliminating `EPIPE` XRUN dropouts on non-RT desktop kernels.
pub fn resolve_optimal_buffer_size(
    backend: HostBackendKind,
    sample_rate: u32,
    supported: &SupportedBufferSize,
) -> BufferSize {
    let rate = sample_rate.max(8_000);
    let desired_frames: Option<u32> = match backend {
        HostBackendKind::WindowsWasapi => None,
        HostBackendKind::LinuxPulseOrPipewire => Some(if rate > 48_000 { 1024 } else { 512 }),
        HostBackendKind::LinuxAlsa => Some(if rate > 48_000 { 2048 } else { 1024 }),
        HostBackendKind::MacOsCoreAudio | HostBackendKind::Other => {
            Some(if rate > 48_000 { 1024 } else { 512 })
        }
    };

    match desired_frames {
        None => BufferSize::Default,
        Some(target) => match supported {
            SupportedBufferSize::Range { min, max } => BufferSize::Fixed(target.clamp(*min, *max)),
            SupportedBufferSize::Unknown => BufferSize::Fixed(target),
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_windows_wasapi_uses_default_engine_period() {
        let range = SupportedBufferSize::Range { min: 128, max: 4096 };
        assert!(matches!(
            resolve_optimal_buffer_size(HostBackendKind::WindowsWasapi, 48_000, &range),
            BufferSize::Default
        ));
        assert!(matches!(
            resolve_optimal_buffer_size(
                HostBackendKind::WindowsWasapi,
                44_100,
                &SupportedBufferSize::Unknown
            ),
            BufferSize::Default
        ));
    }

    #[test]
    fn test_linux_pulse_and_pipewire_buffer_scaling() {
        let unknown = SupportedBufferSize::Unknown;
        assert!(matches!(
            resolve_optimal_buffer_size(HostBackendKind::LinuxPulseOrPipewire, 48_000, &unknown),
            BufferSize::Fixed(512)
        ));
        assert!(matches!(
            resolve_optimal_buffer_size(HostBackendKind::LinuxPulseOrPipewire, 96_000, &unknown),
            BufferSize::Fixed(1024)
        ));
    }

    #[test]
    fn test_linux_alsa_xrun_safe_buffer_clamped() {
        let range = SupportedBufferSize::Range { min: 256, max: 2048 };
        assert!(matches!(
            resolve_optimal_buffer_size(HostBackendKind::LinuxAlsa, 48_000, &range),
            BufferSize::Fixed(1024)
        ));

        let tight = SupportedBufferSize::Range { min: 128, max: 768 };
        assert!(matches!(
            resolve_optimal_buffer_size(HostBackendKind::LinuxAlsa, 48_000, &tight),
            BufferSize::Fixed(768)
        ));
    }
}

