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

use thiserror::Error;

#[derive(Debug, Error)]
pub enum AudioError {
    #[error("Device error: {0}")]
    Device(String),
    #[error("Stream error: {0}")]
    Stream(String),
    #[error("Invalid WAV data: {0}")]
    Wav(String),
    #[error("Sample not found: {0}")]
    NotFound(String),
    #[error("Internal error: {0}")]
    Internal(String),
}

#[derive(Debug, Clone, Copy)]
pub enum AudioCommand {
    Play { sample_id: u32, volume: f32 },
    StopAll,
}

#[derive(Debug, Clone, Copy)]
pub struct PlayCommand {
    pub sample_id: u32,
    pub volume: f32,
}

#[derive(Debug, Clone)]
pub struct SampleData {
    pub sample_rate: u32,
    pub channels: u16,
    /// Interleaved stereo f32 samples in range [-1.0, 1.0]
    pub samples: Vec<f32>,
}

