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

use std::fs;
use std::path::Path;
use tauri::ipc::{InvokeBody, Request};
use tauri::{AppHandle, State};
use crate::audio::wav::MAX_WAV_BYTES;
use crate::audio::{AudioEngine, AudioStatusDto};

fn sanitize_sound_asset_path(raw: &str) -> Option<&str> {
    let trimmed = raw.trim().trim_start_matches('/');
    if trimmed.is_empty()
        || trimmed.contains('\\')
        || trimmed.contains("..")
        || !trimmed.starts_with("sounds/")
    {
        return None;
    }
    Some(trimmed)
}

#[tauri::command]
pub async fn audio_register_bundled_sample(
    id: String,
    asset_path: String,
    app: AppHandle,
    engine: State<'_, AudioEngine>,
) -> Result<bool, String> {
    let Some(rel_path) = sanitize_sound_asset_path(&asset_path).map(str::to_string) else {
        return Ok(false);
    };
    let handle = engine.register_handle();

    tauri::async_runtime::spawn_blocking(move || {
        if let Some(asset) = app.asset_resolver().get(rel_path.clone()) {
            if asset.bytes.len() > MAX_WAV_BYTES {
                return Err(format!(
                    "WAV file size ({} bytes) exceeds maximum limit of {} bytes",
                    asset.bytes.len(),
                    MAX_WAV_BYTES
                ));
            }
            handle
                .register_wav(&id, &asset.bytes)
                .map_err(|e| e.to_string())?;
            return Ok(true);
        }

        // Fallback for `tauri dev` before Vite writes `dist/` assets
        let dev_candidates = [
            format!("static/{rel_path}"),
            format!("../static/{rel_path}"),
        ];
        for candidate in &dev_candidates {
            let p = Path::new(candidate);
            if p.is_file()
                && let Ok(meta) = fs::metadata(p)
                && meta.len() <= MAX_WAV_BYTES as u64
                && let Ok(bytes) = fs::read(p)
            {
                handle.register_wav(&id, &bytes).map_err(|e| e.to_string())?;
                return Ok(true);
            }
        }

        Ok(false)
    })
    .await
    .map_err(|e| format!("Audio register task failed: {e}"))?
}

#[tauri::command]
pub async fn audio_register_sample_raw(
    request: Request<'_>,
    engine: State<'_, AudioEngine>,
) -> Result<(), String> {
    let id = request
        .headers()
        .get("x-sample-id")
        .and_then(|v| v.to_str().ok())
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(str::to_string)
        .ok_or_else(|| "Missing x-sample-id header".to_string())?;

    let bytes = match request.body() {
        InvokeBody::Raw(raw) => {
            if raw.len() > MAX_WAV_BYTES {
                return Err(format!(
                    "WAV payload ({} bytes) exceeds maximum limit of {} bytes",
                    raw.len(),
                    MAX_WAV_BYTES
                ));
            }
            raw.as_slice().to_vec()
        }
        InvokeBody::Json(_) => {
            return Err("Expected raw binary audio payload".to_string());
        }
    };

    let handle = engine.register_handle();
    tauri::async_runtime::spawn_blocking(move || {
        handle.register_wav(&id, &bytes).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Audio register task failed: {e}"))?
}

#[tauri::command]
pub async fn audio_register_sample(
    id: String,
    wav_bytes: Vec<u8>,
    engine: State<'_, AudioEngine>,
) -> Result<(), String> {
    if wav_bytes.len() > MAX_WAV_BYTES {
        return Err(format!(
            "WAV payload ({} bytes) exceeds maximum limit of {} bytes",
            wav_bytes.len(),
            MAX_WAV_BYTES
        ));
    }
    let handle = engine.register_handle();
    tauri::async_runtime::spawn_blocking(move || {
        handle.register_wav(&id, &wav_bytes).map_err(|e| e.to_string())
    })
    .await
    .map_err(|e| format!("Audio register task failed: {e}"))?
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

