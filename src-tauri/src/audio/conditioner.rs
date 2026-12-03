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

use crate::audio::types::SampleData;

pub const TARGET_NORMALIZED_PEAK: f32 = 0.88;
pub const MAX_NORMALIZATION_GAIN: f32 = 6.0;
const FADE_IN_SECONDS: f32 = 0.0008;
const FADE_OUT_SECONDS: f32 = 0.006;

/// Acoustic signal conditioner for decoded stereo PCM samples.
///
/// Mirrors the Web Audio conditioning stage:
/// 1. Removes DC offset independently on left and right channels to prevent speaker thumps.
/// 2. Normalizes peak amplitude to `-1.1 dBFS` (0.88) capped at `6.0x` gain.
/// 3. Applies a `0.8ms` anti-click fade-in and `6.0ms` smooth tail fade-out.
pub fn condition_stereo_samples(mut sample: SampleData) -> SampleData {
    let total_frames = sample.samples.len() / 2;
    if total_frames == 0 || sample.sample_rate == 0 {
        return sample;
    }

    let mut sum_l = 0.0f64;
    let mut sum_r = 0.0f64;
    for frame in sample.samples.as_chunks::<2>().0 {
        sum_l += frame[0] as f64;
        sum_r += frame[1] as f64;
    }
    let mean_l = (sum_l / total_frames as f64) as f32;
    let mean_r = (sum_r / total_frames as f64) as f32;

    let mut peak = 0.0f32;
    for frame in sample.samples.as_chunks_mut::<2>().0 {
        let l = frame[0] - mean_l;
        let r = frame[1] - mean_r;
        frame[0] = l;
        frame[1] = r;
        let abs_l = l.abs();
        let abs_r = r.abs();
        if abs_l > peak {
            peak = abs_l;
        }
        if abs_r > peak {
            peak = abs_r;
        }
    }

    let gain = if peak > 0.0001 {
        (TARGET_NORMALIZED_PEAK / peak).min(MAX_NORMALIZATION_GAIN)
    } else {
        1.0
    };

    let rate_f = sample.sample_rate as f32;
    let fade_in_frames = ((FADE_IN_SECONDS * rate_f).floor() as usize).min(total_frames / 10);
    let fade_out_frames = ((FADE_OUT_SECONDS * rate_f).floor() as usize).min(total_frames / 4);
    let fade_out_start = total_frames.saturating_sub(fade_out_frames);

    for (frame_idx, frame) in sample.samples.as_chunks_mut::<2>().0.iter_mut().enumerate() {
        let env = if fade_in_frames > 0 && frame_idx < fade_in_frames {
            frame_idx as f32 / fade_in_frames as f32
        } else if fade_out_frames > 0 && frame_idx >= fade_out_start {
            (total_frames - 1 - frame_idx) as f32 / fade_out_frames as f32
        } else {
            1.0
        };
        frame[0] = (frame[0] * gain * env).clamp(-1.0, 1.0);
        frame[1] = (frame[1] * gain * env).clamp(-1.0, 1.0);
    }

    sample
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_dc_offset_removal() {
        // Constant +0.4 DC bias overlaid on an alternating +/-0.1 signal
        let mut samples = Vec::with_capacity(200);
        for i in 0..100 {
            let ac = if i % 2 == 0 { 0.1 } else { -0.1 };
            samples.push(0.4 + ac);
            samples.push(-0.3 + ac);
        }
        let conditioned = condition_stereo_samples(SampleData {
            sample_rate: 48_000,
            channels: 2,
            samples,
        });

        let mid = conditioned.samples.len() / 2;
        let avg_l: f32 = conditioned.samples.iter().step_by(2).sum::<f32>() / 100.0;
        let avg_r: f32 = conditioned.samples.iter().skip(1).step_by(2).sum::<f32>() / 100.0;
        assert!(avg_l.abs() < 0.05, "DC offset on L must be removed, got {avg_l}");
        assert!(avg_r.abs() < 0.05, "DC offset on R must be removed, got {avg_r}");
        assert!(conditioned.samples[mid].abs() > 0.2);
    }

    #[test]
    fn test_peak_normalization_and_cap() {
        // Quiet 0.05 peak signal -> capped at 6.0x -> 0.30
        let conditioned = condition_stereo_samples(SampleData {
            sample_rate: 48_000,
            channels: 2,
            samples: vec![0.05, -0.05]
                .into_iter()
                .cycle()
                .take(4800)
                .enumerate()
                .map(|(i, v)| if (i / 2) % 2 == 0 { v } else { -v })
                .collect(),
        });
        let max_abs = conditioned
            .samples
            .iter()
            .fold(0.0f32, |acc, &v| acc.max(v.abs()));
        assert!((max_abs - 0.30).abs() < 0.02, "Expected 6x cap ~0.30, got {max_abs}");
    }

    #[test]
    fn test_fade_in_fade_out_zero_boundaries() {
        let mut samples = Vec::with_capacity(4800 * 2);
        for i in 0..4800 {
            let val = if i % 2 == 0 { 0.5 } else { -0.5 };
            samples.push(val);
            samples.push(val);
        }
        let conditioned = condition_stereo_samples(SampleData {
            sample_rate: 48_000,
            channels: 2,
            samples,
        });

        // First and last frames must be zeroed by anti-click fade envelope
        assert!(conditioned.samples[0].abs() < 1e-6);
        assert!(conditioned.samples[1].abs() < 1e-6);
        let n = conditioned.samples.len();
        assert!(conditioned.samples[n - 2].abs() < 1e-6);
        assert!(conditioned.samples[n - 1].abs() < 1e-6);
    }
}

