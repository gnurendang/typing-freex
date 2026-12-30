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

use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, AtomicUsize, Ordering};
use std::sync::mpsc::SyncSender;
use std::sync::{Arc, Condvar, Mutex, RwLock};
use std::time::{Duration, Instant};

use crate::audio::conditioner::condition_stereo_samples;
use crate::audio::device::{start_audio_stream, AudioStreamSetup, SupervisorSignal};
use crate::audio::resample::resample_stereo;
use crate::audio::spsc::{self, SpscProducer};
use crate::audio::types::{AudioCommand, AudioError, SampleData};
use crate::audio::wav::decode_wav;
use crate::log_warn;

pub const COMMAND_QUEUE_CAPACITY: usize = 256;

pub type SampleTableSnapshot = Arc<Vec<Option<Arc<SampleData>>>>;

#[derive(serde::Serialize)]
pub struct AudioStatusDto {
    pub healthy: bool,
    pub sample_rate: u32,
    pub loaded_samples: usize,
}

struct SnapshotState {
    current: SampleTableSnapshot,
    /// Retired snapshots are retained until no audio callback holds a clone,
    /// ensuring deallocation (`Vec` drop) happens exclusively on non-realtime threads.
    retired: Vec<SampleTableSnapshot>,
}

/// Thread-safe, real-time-safe sample repository using Copy-On-Write snapshots.
/// Audio callbacks read their cached `SampleTableSnapshot` with zero heap deallocation
/// and zero `RwLock` contention against `register_wav` IPC bursts.
pub struct SharedSampleStore {
    master_table: RwLock<Vec<Option<Arc<SampleData>>>>,
    raw_samples: RwLock<HashMap<String, Arc<SampleData>>>,
    sample_map: RwLock<HashMap<String, usize>>,
    snapshot_state: Mutex<SnapshotState>,
    generation: AtomicUsize,
}

impl SharedSampleStore {
    pub fn new() -> Self {
        let initial: SampleTableSnapshot = Arc::new(Vec::new());
        Self {
            master_table: RwLock::new(Vec::with_capacity(256)),
            raw_samples: RwLock::new(HashMap::with_capacity(256)),
            sample_map: RwLock::new(HashMap::with_capacity(256)),
            snapshot_state: Mutex::new(SnapshotState {
                current: initial,
                retired: Vec::new(),
            }),
            generation: AtomicUsize::new(0),
        }
    }

    pub fn current_snapshot(&self) -> (SampleTableSnapshot, usize) {
        let generation = self.generation.load(Ordering::Acquire);
        let snap = self
            .snapshot_state
            .lock()
            .map(|s| Arc::clone(&s.current))
            .unwrap_or_else(|_| Arc::new(Vec::new()));
        (snap, generation)
    }

    /// Non-blocking snapshot refresh safe to call inside the real-time audio callback.
    /// If the snapshot pointer is momentarily being swapped, keeps rendering with the
    /// previous valid snapshot so audio never drops to silence.
    #[inline(always)]
    pub fn refresh_snapshot_if_stale(
        &self,
        local_snapshot: &mut SampleTableSnapshot,
        local_gen: &mut usize,
    ) {
        let current_gen = self.generation.load(Ordering::Acquire);
        if current_gen != *local_gen
            && let Ok(state) = self.snapshot_state.try_lock()
        {
            *local_snapshot = Arc::clone(&state.current);
            *local_gen = current_gen;
        }
    }

    fn publish_snapshot(&self, table: &[Option<Arc<SampleData>>]) {
        let next_snapshot: SampleTableSnapshot = Arc::new(table.to_vec());
        if let Ok(mut state) = self.snapshot_state.lock() {
            let previous = std::mem::replace(&mut state.current, next_snapshot);
            state.retired.push(previous);
            state.retired.retain(|snap| Arc::strong_count(snap) > 1);
            self.generation.fetch_add(1, Ordering::Release);
        }
    }

    pub fn insert_conditioned(
        &self,
        id: &str,
        conditioned: SampleData,
        target_rate: u32,
    ) -> Result<(), AudioError> {
        let conditioned_arc = Arc::new(conditioned);
        // Share the single decoded buffer when hardware rate already matches source rate (saves 50% heap RAM).
        let sample_arc = if target_rate == 0
            || conditioned_arc.sample_rate == 0
            || conditioned_arc.sample_rate == target_rate
        {
            Arc::clone(&conditioned_arc)
        } else {
            Arc::new(resample_stereo((*conditioned_arc).clone(), target_rate))
        };

        if let Ok(mut raw) = self.raw_samples.write() {
            raw.insert(id.to_string(), conditioned_arc);
        }

        let mut map = self
            .sample_map
            .write()
            .map_err(|_| AudioError::Internal("Lock poisoned".into()))?;
        let mut table = self
            .master_table
            .write()
            .map_err(|_| AudioError::Internal("Lock poisoned".into()))?;

        if let Some(&existing_idx) = map.get(id)
            && existing_idx < table.len()
        {
            table[existing_idx] = Some(sample_arc);
        } else if let Some(free_idx) = table.iter().position(|slot| slot.is_none()) {
            table[free_idx] = Some(sample_arc);
            map.insert(id.to_string(), free_idx);
        } else {
            let new_idx = table.len();
            table.push(Some(sample_arc));
            map.insert(id.to_string(), new_idx);
        }

        self.publish_snapshot(&table);
        Ok(())
    }

    pub fn resample_all_for_rate(&self, new_rate: u32) {
        let mut resampled_updates: Vec<(usize, Arc<SampleData>)> = Vec::new();
        if let (Ok(raw_map), Ok(map)) = (self.raw_samples.read(), self.sample_map.read()) {
            resampled_updates.reserve(raw_map.len());
            for (id, raw) in raw_map.iter() {
                if let Some(&idx) = map.get(id) {
                    let next_arc = if new_rate == 0 || raw.sample_rate == 0 || raw.sample_rate == new_rate {
                        Arc::clone(raw)
                    } else {
                        Arc::new(resample_stereo((**raw).clone(), new_rate))
                    };
                    resampled_updates.push((idx, next_arc));
                }
            }
        }
        if !resampled_updates.is_empty()
            && let Ok(mut table) = self.master_table.write()
        {
            for (idx, sample_arc) in resampled_updates {
                if idx < table.len() {
                    table[idx] = Some(sample_arc);
                }
            }
            self.publish_snapshot(&table);
        }
    }

    pub fn lookup_id(&self, id: &str) -> Option<usize> {
        self.sample_map.read().ok().and_then(|map| map.get(id).copied())
    }

    pub fn loaded_count(&self) -> usize {
        self.sample_map.read().map(|m| m.len()).unwrap_or(0)
    }

    pub fn clear(&self, prefix: Option<&str>) -> bool {
        let Ok(mut map) = self.sample_map.write() else {
            return false;
        };
        let Ok(mut table) = self.master_table.write() else {
            return false;
        };
        let Ok(mut raw) = self.raw_samples.write() else {
            return false;
        };

        if let Some(p) = prefix {
            let prefix_slash = format!("{p}/");
            let keys_to_remove: Vec<String> = map
                .keys()
                .filter(|k| k.as_str() == p || k.starts_with(&prefix_slash))
                .cloned()
                .collect();
            for key in keys_to_remove {
                raw.remove(&key);
                if let Some(idx) = map.remove(&key)
                    && idx < table.len()
                {
                    table[idx] = None;
                }
            }
            self.publish_snapshot(&table);
            false
        } else {
            raw.clear();
            map.clear();
            table.clear();
            self.publish_snapshot(&table);
            true
        }
    }
}

impl Default for SharedSampleStore {
    fn default() -> Self {
        Self::new()
    }
}

#[derive(Clone)]
pub struct AudioStatusHandle {
    sample_store: Arc<SharedSampleStore>,
    stream_healthy: Arc<AtomicBool>,
    target_sample_rate: Arc<AtomicU32>,
    init_gate: Arc<(Mutex<bool>, Condvar)>,
}

impl AudioStatusHandle {
    pub fn wait_until_initialized(&self, timeout: Duration) {
        let Ok(mut settled) = self.init_gate.0.lock() else {
            return;
        };
        let deadline = Instant::now() + timeout;
        while !*settled {
            let now = Instant::now();
            if now >= deadline {
                break;
            }
            match self.init_gate.1.wait_timeout(settled, deadline - now) {
                Ok((guard, result)) => {
                    settled = guard;
                    if result.timed_out() {
                        break;
                    }
                }
                Err(_) => break,
            }
        }
    }

    pub fn snapshot(&self) -> AudioStatusDto {
        AudioStatusDto {
            healthy: self.stream_healthy.load(Ordering::Acquire),
            sample_rate: self.target_sample_rate.load(Ordering::Acquire),
            loaded_samples: self.sample_store.loaded_count(),
        }
    }
}

#[derive(Clone)]
pub struct SampleRegisterHandle {
    sample_store: Arc<SharedSampleStore>,
    target_sample_rate: Arc<AtomicU32>,
}

impl SampleRegisterHandle {
    /// Pipeline: decode_wav -> condition_stereo_samples -> resample_stereo -> CoW snapshot publish.
    pub fn register_wav(&self, id: &str, wav_bytes: &[u8]) -> Result<(), AudioError> {
        let decoded = decode_wav(wav_bytes)?;
        let conditioned = condition_stereo_samples(decoded);
        let current_target_rate = self.target_sample_rate.load(Ordering::Acquire);
        self.sample_store.insert_conditioned(id, conditioned, current_target_rate)
    }
}

pub struct AudioEngine {
    sample_store: Arc<SharedSampleStore>,
    cmd_tx: Mutex<SpscProducer<AudioCommand, COMMAND_QUEUE_CAPACITY>>,
    master_volume_bits: Arc<AtomicU32>,
    stream_healthy: Arc<AtomicBool>,
    stream_paused: Arc<AtomicBool>,
    activity_epoch: Arc<AtomicU64>,
    target_sample_rate: Arc<AtomicU32>,
    init_gate: Arc<(Mutex<bool>, Condvar)>,
    rebuild_tx: Option<SyncSender<SupervisorSignal>>,
    _shutdown_tx: Option<SyncSender<()>>,
}

impl Default for AudioEngine {
    fn default() -> Self {
        Self::new()
    }
}

impl AudioEngine {
    pub fn new() -> Self {
        let sample_store = Arc::new(SharedSampleStore::new());
        let (cmd_tx, cmd_rx) = spsc::channel::<AudioCommand, COMMAND_QUEUE_CAPACITY>();
        let cmd_rx = Arc::new(cmd_rx);
        let master_volume_bits = Arc::new(AtomicU32::new(1.0f32.to_bits()));
        let stream_healthy = Arc::new(AtomicBool::new(false));
        let stream_paused = Arc::new(AtomicBool::new(false));
        let activity_epoch = Arc::new(AtomicU64::new(0));
        let target_sample_rate = Arc::new(AtomicU32::new(48000));
        let init_gate = Arc::new((Mutex::new(false), Condvar::new()));

        let (shutdown_tx, rebuild_tx) = match start_audio_stream(AudioStreamSetup {
            sample_store: Arc::clone(&sample_store),
            cmd_rx,
            master_volume_bits: Arc::clone(&master_volume_bits),
            stream_healthy: Arc::clone(&stream_healthy),
            stream_paused: Arc::clone(&stream_paused),
            activity_epoch: Arc::clone(&activity_epoch),
            target_sample_rate: Arc::clone(&target_sample_rate),
            init_gate: Arc::clone(&init_gate),
        }) {
            Ok((s_tx, r_tx)) => (Some(s_tx), Some(r_tx)),
            Err(e) => {
                if let Ok(mut settled) = init_gate.0.lock() {
                    *settled = true;
                    init_gate.1.notify_all();
                }
                log_warn!(
                    "audio",
                    "Native audio thread spawn failed (headless/no-device fallback): {}",
                    e
                );
                (None, None)
            }
        };

        Self {
            sample_store,
            cmd_tx: Mutex::new(cmd_tx),
            master_volume_bits,
            stream_healthy,
            stream_paused,
            activity_epoch,
            target_sample_rate,
            init_gate,
            rebuild_tx,
            _shutdown_tx: shutdown_tx,
        }
    }

    pub fn status_handle(&self) -> AudioStatusHandle {
        AudioStatusHandle {
            sample_store: Arc::clone(&self.sample_store),
            stream_healthy: Arc::clone(&self.stream_healthy),
            target_sample_rate: Arc::clone(&self.target_sample_rate),
            init_gate: Arc::clone(&self.init_gate),
        }
    }

    pub fn register_handle(&self) -> SampleRegisterHandle {
        SampleRegisterHandle {
            sample_store: Arc::clone(&self.sample_store),
            target_sample_rate: Arc::clone(&self.target_sample_rate),
        }
    }

    /// Register a raw WAV byte payload into memory.
    /// Pipeline: decode_wav -> condition_stereo_samples -> resample_stereo -> CoW snapshot publish.
    pub fn register_wav(&self, id: &str, wav_bytes: &[u8]) -> Result<(), AudioError> {
        self.register_handle().register_wav(id, wav_bytes)
    }

    /// Trigger stream rebuild check to sync with newly connected OS audio devices (Bluetooth A2DP / USB DAC).
    pub fn rebuild_stream(&self) -> Result<AudioStatusDto, AudioError> {
        if let Some(ref tx) = self.rebuild_tx {
            let _ = tx.try_send(SupervisorSignal::RebuildDevice);
        }
        Ok(self.status())
    }

    /// Play a registered sound immediately.
    /// Hot-path: zero heap allocation, zero waiting, non-blocking lock-free command dispatch.
    pub fn play(&self, id: &str, volume: Option<f32>) {
        if let Some(sample_id) = self.sample_store.lookup_id(id) {
            let cmd = AudioCommand::Play {
                sample_id: sample_id as u32,
                volume: volume.unwrap_or(1.0),
            };
            if let Ok(mut tx) = self.cmd_tx.lock() {
                let _ = tx.try_push(cmd);
            }
            self.activity_epoch.fetch_add(1, Ordering::SeqCst);
            if self.stream_paused.load(Ordering::SeqCst)
                && let Some(ref tx) = self.rebuild_tx
            {
                let _ = tx.try_send(SupervisorSignal::PlayWake);
            }
        }
    }

    /// Lock-free atomic master volume update in [0.0, 2.0].
    pub fn set_volume(&self, volume: f32) {
        let clamped = if volume.is_finite() {
            volume.clamp(0.0, 2.0)
        } else {
            1.0
        };
        self.master_volume_bits.store(clamped.to_bits(), Ordering::Release);
    }

    pub fn clear(&self, prefix: Option<&str>) {
        let cleared_all = self.sample_store.clear(prefix);
        if cleared_all && let Ok(mut tx) = self.cmd_tx.lock() {
            let _ = tx.try_push(AudioCommand::StopAll);
        }
    }

    pub fn status(&self) -> AudioStatusDto {
        AudioStatusDto {
            healthy: self.stream_healthy.load(Ordering::Acquire),
            sample_rate: self.target_sample_rate.load(Ordering::Acquire),
            loaded_samples: self.sample_store.loaded_count(),
        }
    }
}
