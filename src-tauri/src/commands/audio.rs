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

use tauri::State;
use crate::audio::{AudioEngine, AudioStatusDto};

#[tauri::command]
pub fn audio_register_sample(
    id: String,
    wav_bytes: Vec<u8>,
    engine: State<AudioEngine>,
) -> Result<(), String> {
    engine.register_wav(&id, &wav_bytes).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn audio_play(
    id: String,
    volume: Option<f64>,
    engine: State<AudioEngine>,
) {
    let vol_f32 = volume.map(|v| v as f32);
    engine.play(&id, vol_f32);
}

#[tauri::command]
pub fn audio_set_volume(
    volume: f64,
    engine: State<AudioEngine>,
) {
    engine.set_volume(volume as f32);
}

#[tauri::command]
pub fn audio_clear(
    prefix: Option<String>,
    engine: State<AudioEngine>,
) {
    engine.clear(prefix.as_deref());
}

#[tauri::command]
pub async fn audio_status(
    engine: State<'_, AudioEngine>,
) -> Result<AudioStatusDto, String> {
    let handle = engine.status_handle();
    tauri::async_runtime::spawn_blocking(move || {
        handle.wait_until_initialized(std::time::Duration::from_millis(650));
        handle.snapshot()
    })
    .await
    .map_err(|e| format!("Audio status task failed: {e}"))
}

#[tauri::command]
pub fn audio_rebuild_stream(
    engine: State<AudioEngine>,
) -> Result<AudioStatusDto, String> {
    engine.rebuild_stream().map_err(|e| e.to_string())
}

