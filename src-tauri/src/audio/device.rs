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

use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, Ordering};
use std::sync::mpsc::{sync_channel, RecvTimeoutError, SyncSender};
use std::sync::{Arc, Condvar, Mutex};
use std::thread;
use std::time::Instant;
use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::{SampleFormat, StreamConfig};

use crate::audio::buffer_policy::{classify_host_id, resolve_optimal_buffer_size, HostBackendKind};
use crate::audio::engine::{COMMAND_QUEUE_CAPACITY, SampleTableSnapshot, SharedSampleStore};
use crate::audio::mixer::AudioMixer;
use crate::audio::power_policy::{
    next_supervisor_wait_duration, should_pause_idle_stream, IdlePauseDecisionInput,
};
use crate::audio::spsc::SpscConsumer;
use crate::audio::types::{AudioCommand, AudioError};
use crate::{log_info, log_warn};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SupervisorSignal {
    PlayWake,
    RebuildDevice,
}

/// Shared synchronization handles and queues passed into the hardware audio supervisor thread.
pub struct AudioStreamSetup {
    pub sample_store: Arc<SharedSampleStore>,
    pub cmd_rx: Arc<SpscConsumer<AudioCommand, COMMAND_QUEUE_CAPACITY>>,
    pub master_volume_bits: Arc<AtomicU32>,
    pub stream_healthy: Arc<AtomicBool>,
    pub stream_paused: Arc<AtomicBool>,
    pub activity_epoch: Arc<AtomicU64>,
    pub target_sample_rate: Arc<AtomicU32>,
    pub init_gate: Arc<(Mutex<bool>, Condvar)>,
}

struct StreamBuildContext<'a> {
    device: &'a cpal::Device,
    mixer: &'a Arc<Mutex<AudioMixer>>,
    sample_store: &'a Arc<SharedSampleStore>,
    cmd_rx: &'a Arc<SpscConsumer<AudioCommand, COMMAND_QUEUE_CAPACITY>>,
    master_volume_bits: &'a Arc<AtomicU32>,
    stream_healthy: &'a Arc<AtomicBool>,
    rebuild_tx: &'a SyncSender<SupervisorSignal>,
}

#[inline(always)]
fn prepare_callback_state(
    mixer: &mut AudioMixer,
    cmd_rx: &SpscConsumer<AudioCommand, COMMAND_QUEUE_CAPACITY>,
    sample_store: &SharedSampleStore,
    local_snapshot: &mut SampleTableSnapshot,
    local_gen: &mut usize,
    master_volume_bits: &AtomicU32,
) {
    let vol = f32::from_bits(master_volume_bits.load(Ordering::Acquire));
    mixer.set_master_volume(vol);
    while let Some(cmd) = cmd_rx.try_pop() {
        mixer.apply_command(cmd);
    }
    sample_store.refresh_snapshot_if_stale(local_snapshot, local_gen);
}

fn build_stream_for_config(
    ctx: &StreamBuildContext<'_>,
    config: &StreamConfig,
    sample_format: SampleFormat,
    channels: usize,
) -> Result<cpal::Stream, AudioError> {
    let err_flag = Arc::clone(ctx.stream_healthy);
    let err_rebuild_tx = ctx.rebuild_tx.clone();
    let err_fn = move |err: cpal::Error| {
        if matches!(
            err.kind(),
            cpal::ErrorKind::DeviceNotAvailable
                | cpal::ErrorKind::StreamInvalidated
                | cpal::ErrorKind::BackendError
                | cpal::ErrorKind::HostUnavailable
        ) {
            err_flag.store(false, Ordering::SeqCst);
            let _ = err_rebuild_tx.try_send(SupervisorSignal::RebuildDevice);
        }
    };

    let (init_snap, init_gen) = ctx.sample_store.current_snapshot();

    let stream_res = match sample_format {
        SampleFormat::F32 => {
            let mixer_clone = Arc::clone(ctx.mixer);
            let store_clone = Arc::clone(ctx.sample_store);
            let cmd_rx_clone = Arc::clone(ctx.cmd_rx);
            let vol_clone = Arc::clone(ctx.master_volume_bits);
            let mut local_snap = init_snap;
            let mut local_gen = init_gen;
            ctx.device.build_output_stream(
                *config,
                move |data: &mut [f32], _: &cpal::OutputCallbackInfo| {
                    if let Ok(mut m) = mixer_clone.try_lock() {
                        prepare_callback_state(
                            &mut m,
                            &cmd_rx_clone,
                            &store_clone,
                            &mut local_snap,
                            &mut local_gen,
                            &vol_clone,
                        );
                        if channels == 2 {
                            m.render_stereo_f32(data, &local_snap);
                            return;
                        } else if channels == 1 {
                            for sample_out in data.iter_mut() {
                                let mut temp = [0.0f32; 2];
                                m.render_stereo_f32(&mut temp, &local_snap);
                                *sample_out = (temp[0] + temp[1]) * 0.5;
                            }
                            return;
                        } else if channels > 2 {
                            let num_frames = data.len() / channels;
                            for f in 0..num_frames {
                                let mut temp = [0.0f32; 2];
                                m.render_stereo_f32(&mut temp, &local_snap);
                                let base = f * channels;
                                data[base] = temp[0];
                                data[base + 1] = temp[1];
                                data[base + 2..base + channels].fill(0.0);
                            }
                            return;
                        }
                    }
                    data.fill(0.0);
                },
                err_fn,
                None,
            )
        }
        SampleFormat::F64 => {
            let mixer_clone = Arc::clone(ctx.mixer);
            let store_clone = Arc::clone(ctx.sample_store);
            let cmd_rx_clone = Arc::clone(ctx.cmd_rx);
            let vol_clone = Arc::clone(ctx.master_volume_bits);
            let mut local_snap = init_snap;
            let mut local_gen = init_gen;
            ctx.device.build_output_stream(
                *config,
                move |data: &mut [f64], _: &cpal::OutputCallbackInfo| {
                    if let Ok(mut m) = mixer_clone.try_lock() {
                        prepare_callback_state(
                            &mut m,
                            &cmd_rx_clone,
                            &store_clone,
                            &mut local_snap,
                            &mut local_gen,
                            &vol_clone,
                        );
                        let num_frames = data.len().checked_div(channels).unwrap_or(0);
                        for f in 0..num_frames {
                            let mut temp = [0.0f32; 2];
                            m.render_stereo_f32(&mut temp, &local_snap);
                            let base = f * channels;
                            if channels == 1 {
                                data[base] = ((temp[0] + temp[1]) * 0.5) as f64;
                            } else if channels >= 2 {
                                data[base] = temp[0] as f64;
                                data[base + 1] = temp[1] as f64;
                                data[base + 2..base + channels].fill(0.0);
                            }
                        }
                        return;
                    }
                    data.fill(0.0);
                },
                err_fn,
                None,
            )
        }
        SampleFormat::I32 => {
            let mixer_clone = Arc::clone(ctx.mixer);
            let store_clone = Arc::clone(ctx.sample_store);
            let cmd_rx_clone = Arc::clone(ctx.cmd_rx);
            let vol_clone = Arc::clone(ctx.master_volume_bits);
            let mut local_snap = init_snap;
            let mut local_gen = init_gen;
            ctx.device.build_output_stream(
                *config,
                move |data: &mut [i32], _: &cpal::OutputCallbackInfo| {
                    if let Ok(mut m) = mixer_clone.try_lock() {
                        prepare_callback_state(
                            &mut m,
                            &cmd_rx_clone,
                            &store_clone,
                            &mut local_snap,
                            &mut local_gen,
                            &vol_clone,
                        );
                        let num_frames = data.len().checked_div(channels).unwrap_or(0);
                        for f in 0..num_frames {
                            let mut temp = [0.0f32; 2];
                            m.render_stereo_f32(&mut temp, &local_snap);
                            let base = f * channels;
                            if channels == 1 {
                                let mono = (temp[0] + temp[1]) * 0.5;
                                data[base] = (mono as f64 * 2_147_483_647.0)
                                    .round()
                                    .clamp(-2_147_483_648.0, 2_147_483_647.0)
                                    as i32;
                            } else if channels >= 2 {
                                data[base] = (temp[0] as f64 * 2_147_483_647.0)
                                    .round()
                                    .clamp(-2_147_483_648.0, 2_147_483_647.0)
                                    as i32;
                                data[base + 1] = (temp[1] as f64 * 2_147_483_647.0)
                                    .round()
                                    .clamp(-2_147_483_648.0, 2_147_483_647.0)
                                    as i32;
                                data[base + 2..base + channels].fill(0);
                            }
                        }
                        return;
                    }
                    data.fill(0);
                },
                err_fn,
                None,
            )
        }
        SampleFormat::I16 => {
            let mixer_clone = Arc::clone(ctx.mixer);
            let store_clone = Arc::clone(ctx.sample_store);
            let cmd_rx_clone = Arc::clone(ctx.cmd_rx);
            let vol_clone = Arc::clone(ctx.master_volume_bits);
            let mut local_snap = init_snap;
            let mut local_gen = init_gen;
            ctx.device.build_output_stream(
                *config,
                move |data: &mut [i16], _: &cpal::OutputCallbackInfo| {
                    if let Ok(mut m) = mixer_clone.try_lock() {
                        prepare_callback_state(
                            &mut m,
                            &cmd_rx_clone,
                            &store_clone,
                            &mut local_snap,
                            &mut local_gen,
                            &vol_clone,
                        );
                        if channels == 2 {
                            m.render_stereo_i16(data, &local_snap);
                            return;
                        } else if channels == 1 {
                            for sample_out in data.iter_mut() {
                                let mut temp = [0i16; 2];
                                m.render_stereo_i16(&mut temp, &local_snap);
                                *sample_out = ((temp[0] as i32 + temp[1] as i32) / 2) as i16;
                            }
                            return;
                        } else if channels > 2 {
                            let num_frames = data.len() / channels;
                            for f in 0..num_frames {
                                let mut temp = [0i16; 2];
                                m.render_stereo_i16(&mut temp, &local_snap);
                                let base = f * channels;
                                data[base] = temp[0];
                                data[base + 1] = temp[1];
                                data[base + 2..base + channels].fill(0);
                            }
                            return;
                        }
                    }
                    data.fill(0);
                },
                err_fn,
                None,
            )
        }
        SampleFormat::U16 => {
            let mixer_clone = Arc::clone(ctx.mixer);
            let store_clone = Arc::clone(ctx.sample_store);
            let cmd_rx_clone = Arc::clone(ctx.cmd_rx);
            let vol_clone = Arc::clone(ctx.master_volume_bits);
            let mut local_snap = init_snap;
            let mut local_gen = init_gen;
            ctx.device.build_output_stream(
                *config,
                move |data: &mut [u16], _: &cpal::OutputCallbackInfo| {
                    if let Ok(mut m) = mixer_clone.try_lock() {
                        prepare_callback_state(
                            &mut m,
                            &cmd_rx_clone,
                            &store_clone,
                            &mut local_snap,
                            &mut local_gen,
                            &vol_clone,
                        );
                        let mut temp_i16 = [0i16; 2];
                        let num_frames = data.len().checked_div(channels).unwrap_or(0);
                        for f in 0..num_frames {
                            m.render_stereo_i16(&mut temp_i16, &local_snap);
                            let base = f * channels;
                            if channels == 1 {
                                let mono = (temp_i16[0] as i32 + temp_i16[1] as i32) / 2;
                                data[base] = (mono + 32768) as u16;
                            } else if channels >= 2 {
                                data[base] = (temp_i16[0] as i32 + 32768) as u16;
                                data[base + 1] = (temp_i16[1] as i32 + 32768) as u16;
                                data[base + 2..base + channels].fill(32768);
                            }
                        }
                        return;
                    }
                    data.fill(32768);
                },
                err_fn,
                None,
            )
        }
        _ => {
            return Err(AudioError::Stream(format!(
                "Unsupported hardware sample format: {:?}",
                sample_format
            )));
        }
    };

    stream_res.map_err(|e| {
        AudioError::Stream(format!(
            "Failed to build CPAL stream (format={:?}): {}",
            sample_format, e
        ))
    })
}

struct CpalStreamSetup<'a> {
    device: &'a cpal::Device,
    backend: HostBackendKind,
    mixer: Arc<Mutex<AudioMixer>>,
    sample_store: Arc<SharedSampleStore>,
    cmd_rx: Arc<SpscConsumer<AudioCommand, COMMAND_QUEUE_CAPACITY>>,
    master_volume_bits: Arc<AtomicU32>,
    target_sample_rate_atomic: &'a AtomicU32,
    stream_healthy: Arc<AtomicBool>,
    rebuild_tx: &'a SyncSender<SupervisorSignal>,
}

fn create_cpal_stream(setup: CpalStreamSetup<'_>) -> Result<(cpal::Stream, u32, String), AudioError> {
    let CpalStreamSetup {
        device,
        backend,
        mixer,
        sample_store,
        cmd_rx,
        master_volume_bits,
        target_sample_rate_atomic,
        stream_healthy,
        rebuild_tx,
    } = setup;
    let default_config = match device.default_output_config() {
        Ok(cfg) => cfg,
        Err(e) => {
            let mut supported = device.supported_output_configs().map_err(|e2| {
                AudioError::Device(format!(
                    "Failed to query audio configs (default: {}, supported: {})",
                    e, e2
                ))
            })?;
            let first = supported.next();
            let chosen = first
                .into_iter()
                .chain(supported)
                .find(|c| c.channels() <= 2)
                .or(first)
                .ok_or_else(|| {
                    AudioError::Device("No supported output configurations found".to_string())
                })?;
            chosen.with_max_sample_rate()
        }
    };

    let sample_format = default_config.sample_format();
    let mut config: StreamConfig = default_config.config();
    let target_sample_rate = config.sample_rate;
    let channels = config.channels as usize;

    config.buffer_size = resolve_optimal_buffer_size(
        backend,
        target_sample_rate,
        default_config.buffer_size(),
    );

    let device_name = device
        .description()
        .map(|d| d.name().to_string())
        .unwrap_or_else(|_| "Default Device".to_string());

    log_info!(
        "audio",
        "CPAL output device '{}' ({:?}) detected: format={:?}, rate={} Hz, channels={}, buffer={:?}",
        device_name,
        backend,
        sample_format,
        target_sample_rate,
        channels,
        config.buffer_size
    );

    // Resample cached samples BEFORE stream.play() so the very first frame matches device rate.
    let prev_rate = target_sample_rate_atomic.swap(target_sample_rate, Ordering::AcqRel);
    if prev_rate != target_sample_rate {
        sample_store.resample_all_for_rate(target_sample_rate);
    }

    if let Ok(mut m) = mixer.lock() {
        m.set_sample_rate(target_sample_rate);
    }

    let build_ctx = StreamBuildContext {
        device,
        mixer: &mixer,
        sample_store: &sample_store,
        cmd_rx: &cmd_rx,
        master_volume_bits: &master_volume_bits,
        stream_healthy: &stream_healthy,
        rebuild_tx,
    };

    let format_supported = matches!(
        sample_format,
        SampleFormat::F32
            | SampleFormat::F64
            | SampleFormat::I32
            | SampleFormat::I16
            | SampleFormat::U16
    );

    let stream = match build_stream_for_config(&build_ctx, &config, sample_format, channels) {
        Ok(s) => s,
        Err(_) if format_supported && !matches!(config.buffer_size, cpal::BufferSize::Default) => {
            config.buffer_size = cpal::BufferSize::Default;
            build_stream_for_config(&build_ctx, &config, sample_format, channels)?
        }
        Err(e) => return Err(e),
    };

    stream
        .play()
        .map_err(|e| AudioError::Stream(format!("Failed to start CPAL stream: {}", e)))?;

    Ok((stream, target_sample_rate, device_name))
}

#[cfg(target_os = "linux")]
pub fn silence_alsa_logging() {
    unsafe extern "C" fn silent_alsa_handler(
        _file: *const std::ffi::c_char,
        _line: std::ffi::c_int,
        _function: *const std::ffi::c_char,
        _err: std::ffi::c_int,
        _fmt: *const std::ffi::c_char,
    ) {
        // Intentionally swallow ALSA diagnostic stderr logging to eliminate noisy pcm_dmix prints
    }

    unsafe extern "C" {
        fn snd_lib_error_set_handler(handler: *const ()) -> std::ffi::c_int;
    }

    unsafe {
        let _ = snd_lib_error_set_handler(silent_alsa_handler as *const ());
    }
}

#[cfg(not(target_os = "linux"))]
pub fn silence_alsa_logging() {}

struct CachedHost {
    host: cpal::Host,
    backend: HostBackendKind,
}

fn select_preferred_hosts() -> Vec<CachedHost> {
    let mut candidate_hosts: Vec<CachedHost> = Vec::new();

    for host_id in cpal::available_hosts() {
        let backend = classify_host_id(host_id);
        if matches!(backend, HostBackendKind::LinuxPulseOrPipewire)
            && let Ok(host) = cpal::host_from_id(host_id)
        {
            candidate_hosts.push(CachedHost { host, backend });
        }
    }

    let default_host = cpal::default_host();
    let default_id = default_host.id();
    if !candidate_hosts.iter().any(|h| h.host.id() == default_id) {
        candidate_hosts.push(CachedHost {
            host: default_host,
            backend: classify_host_id(default_id),
        });
    }

    for host_id in cpal::available_hosts() {
        if !candidate_hosts.iter().any(|h| h.host.id() == host_id)
            && let Ok(host) = cpal::host_from_id(host_id)
        {
            candidate_hosts.push(CachedHost {
                host,
                backend: classify_host_id(host_id),
            });
        }
    }

    candidate_hosts
}

fn resolve_device_with_host_cache(
    cached_host: &mut Option<CachedHost>,
) -> Option<(cpal::Device, String, HostBackendKind)> {
    if let Some(active) = cached_host.as_ref()
        && let Some(default_dev) = active.host.default_output_device()
    {
        let name = default_dev
            .description()
            .ok()
            .map(|desc| desc.name().to_string())
            .unwrap_or_else(|| "Default Audio Device".to_string());
        return Some((default_dev, name, active.backend));
    }

    for candidate in select_preferred_hosts() {
        if let Some(default_dev) = candidate.host.default_output_device() {
            let name = default_dev
                .description()
                .ok()
                .map(|desc| desc.name().to_string())
                .unwrap_or_else(|| "Default Audio Device".to_string());
            let backend = candidate.backend;
            *cached_host = Some(candidate);
            return Some((default_dev, name, backend));
        }
    }

    *cached_host = None;
    None
}

/// Pure decision function determining whether the active stream should be torn down and rebuilt.
/// Prevents disruptive teardowns when `rebuild_requested` arrives (e.g. window focus/visibility)
/// while the existing stream is healthy on the exact same OS default output device.
#[inline]
pub fn should_rebuild_stream(
    is_unhealthy: bool,
    stream_missing: bool,
    current_device_name: &str,
    next_device_name: Option<&str>,
) -> bool {
    if is_unhealthy || stream_missing {
        return true;
    }
    match next_device_name {
        Some(new_name) => !new_name.is_empty() && new_name != current_device_name,
        None => false,
    }
}

/// Resolves the best output device on the system without probing raw ALSA slave devices.
pub fn find_best_output_device() -> Option<(cpal::Device, String)> {
    let mut cache = None;
    resolve_device_with_host_cache(&mut cache).map(|(dev, name, _)| (dev, name))
}

fn mark_audio_init_settled(gate: &(Mutex<bool>, Condvar)) {
    if let Ok(mut settled) = gate.0.lock() {
        *settled = true;
        gate.1.notify_all();
    }
}

/// Initializes the hardware audio stream on a dedicated OS thread with an idle-suspending,
/// event-driven supervisor loop (zero periodic polling while parked).
pub fn start_audio_stream(
    setup: AudioStreamSetup,
) -> Result<(SyncSender<()>, SyncSender<SupervisorSignal>), AudioError> {
    let AudioStreamSetup {
        sample_store,
        cmd_rx,
        master_volume_bits,
        stream_healthy,
        stream_paused,
        activity_epoch,
        target_sample_rate,
        init_gate,
    } = setup;
    let (shutdown_tx, shutdown_rx) = sync_channel::<()>(1);
    let (rebuild_tx, rebuild_rx) = sync_channel::<SupervisorSignal>(8);
    let rebuild_tx_return = rebuild_tx.clone();

    thread::Builder::new()
        .name("audio-runner".into())
        .spawn(move || {
            silence_alsa_logging();

            // AudioMixer belongs exclusively to this runner + its CPAL stream callback.
            let mixer = Arc::new(Mutex::new(AudioMixer::new()));
            let mut cached_host: Option<CachedHost> = None;

            let initial_res = match resolve_device_with_host_cache(&mut cached_host) {
                Some((device, _, backend)) => create_cpal_stream(CpalStreamSetup {
                    device: &device,
                    backend,
                    mixer: Arc::clone(&mixer),
                    sample_store: Arc::clone(&sample_store),
                    cmd_rx: Arc::clone(&cmd_rx),
                    master_volume_bits: Arc::clone(&master_volume_bits),
                    target_sample_rate_atomic: &target_sample_rate,
                    stream_healthy: Arc::clone(&stream_healthy),
                    rebuild_tx: &rebuild_tx,
                }),
                None => Err(AudioError::Device("No output device available".to_string())),
            };

            let (mut current_stream, mut current_device_name) = match initial_res {
                Ok((stream, actual_rate, name)) => {
                    if actual_rate != 48_000 {
                        sample_store.resample_all_for_rate(actual_rate);
                    }
                    log_info!(
                        "audio",
                        "CPAL hardware audio output initialized at {} Hz ({})",
                        actual_rate,
                        name
                    );
                    stream_healthy.store(true, Ordering::Release);
                    mark_audio_init_settled(&init_gate);
                    (Some(stream), name)
                }
                Err(e) => {
                    log_warn!(
                        "audio",
                        "Native audio stream initialization skipped (headless/no-device fallback): {}",
                        e
                    );
                    mark_audio_init_settled(&init_gate);
                    (None, String::new())
                }
            };

            let mut last_seen_epoch = activity_epoch.load(Ordering::Acquire);
            let mut has_played_voice = last_seen_epoch > 0;
            let mut last_activity_at = Instant::now();
            let mut consecutive_ticks: u32 = 0;

            loop {
                let is_paused = stream_paused.load(Ordering::Acquire);
                let is_healthy = stream_healthy.load(Ordering::Acquire) && current_stream.is_some();

                let mut saw_rebuild_signal = false;
                let mut timed_out = false;

                match next_supervisor_wait_duration(is_paused, is_healthy, consecutive_ticks) {
                    Some(wait_dur) => match rebuild_rx.recv_timeout(wait_dur) {
                        Ok(SupervisorSignal::RebuildDevice) => saw_rebuild_signal = true,
                        Ok(SupervisorSignal::PlayWake) => {}
                        Err(RecvTimeoutError::Timeout) => timed_out = true,
                        Err(RecvTimeoutError::Disconnected) => break,
                    },
                    None => match rebuild_rx.recv() {
                        Ok(SupervisorSignal::RebuildDevice) => saw_rebuild_signal = true,
                        Ok(SupervisorSignal::PlayWake) => {}
                        Err(_) => break,
                    },
                }

                while let Ok(sig) = rebuild_rx.try_recv() {
                    if sig == SupervisorSignal::RebuildDevice {
                        saw_rebuild_signal = true;
                    }
                }

                if shutdown_rx.try_recv().is_ok() {
                    break;
                }

                let current_epoch = activity_epoch.load(Ordering::SeqCst);
                if current_epoch != last_seen_epoch {
                    last_seen_epoch = current_epoch;
                    last_activity_at = Instant::now();
                    has_played_voice = true;
                    consecutive_ticks = 0;

                    if stream_paused.swap(false, Ordering::SeqCst)
                        && let Some(ref stream) = current_stream
                    {
                        let _ = stream.play();
                    }
                }

                let is_unhealthy = !stream_healthy.load(Ordering::Acquire);
                let stream_missing = current_stream.is_none();
                let should_check_device =
                    saw_rebuild_signal || timed_out || is_unhealthy || stream_missing;

                if should_check_device {
                    let maybe_best = resolve_device_with_host_cache(&mut cached_host);
                    let next_name = maybe_best.as_ref().map(|(_, name, _)| name.as_str());

                    if should_rebuild_stream(
                        is_unhealthy,
                        stream_missing,
                        &current_device_name,
                        next_name,
                    ) {
                        // Drop the existing stream completely before creating the replacement stream
                        // so the old audio callback thread exits and mixer lock is 100% uncontended.
                        current_stream = None;
                        stream_healthy.store(false, Ordering::Release);
                        stream_paused.store(false, Ordering::Release);
                        consecutive_ticks = 0;

                        if let Some((device, new_name, backend)) = maybe_best {
                            match create_cpal_stream(CpalStreamSetup {
                                device: &device,
                                backend,
                                mixer: Arc::clone(&mixer),
                                sample_store: Arc::clone(&sample_store),
                                cmd_rx: Arc::clone(&cmd_rx),
                                master_volume_bits: Arc::clone(&master_volume_bits),
                                target_sample_rate_atomic: &target_sample_rate,
                                stream_healthy: Arc::clone(&stream_healthy),
                                rebuild_tx: &rebuild_tx,
                            }) {
                                Ok((new_stream, new_rate, new_device_name)) => {
                                    log_info!(
                                        "audio",
                                        "Audio supervisor migrated stream to '{}' ({:?}, rate: {} Hz)",
                                        new_device_name,
                                        backend,
                                        new_rate
                                    );
                                    current_stream = Some(new_stream);
                                    current_device_name = new_device_name;
                                    stream_healthy.store(true, Ordering::Release);
                                }
                                Err(e) => {
                                    log_warn!(
                                        "audio",
                                        "Audio supervisor stream rebuild attempt failed for '{}': {}",
                                        new_name,
                                        e
                                    );
                                }
                            }
                        }
                    } else if timed_out {
                        consecutive_ticks = consecutive_ticks.saturating_add(1);
                    }
                }

                // Transition active healthy stream into OS pause after idle grace window so the
                // audio thread stops 94-100 Hz idle callbacks and lets PipeWire/WASAPI sleep.
                let mixer_active = mixer
                    .try_lock()
                    .map(|m| m.has_active_work())
                    .unwrap_or(true);
                let now_epoch = activity_epoch.load(Ordering::SeqCst);
                let has_pending_commands = !cmd_rx.is_empty();

                if now_epoch == last_seen_epoch
                    && should_pause_idle_stream(IdlePauseDecisionInput {
                        stream_present: current_stream.is_some(),
                        stream_healthy: stream_healthy.load(Ordering::Acquire),
                        stream_paused: stream_paused.load(Ordering::Acquire),
                        has_played_voice,
                        mixer_has_active_work: mixer_active || has_pending_commands,
                        elapsed_since_activity_secs: last_activity_at.elapsed().as_secs(),
                    })
                    && let Some(ref stream) = current_stream
                {
                    let epoch_before = activity_epoch.load(Ordering::SeqCst);
                    stream_paused.store(true, Ordering::SeqCst);
                    let post_epoch = activity_epoch.load(Ordering::SeqCst);

                    if post_epoch == epoch_before && cmd_rx.is_empty() {
                        let _ = stream.pause();
                        consecutive_ticks = 0;
                    } else {
                        stream_paused.store(false, Ordering::SeqCst);
                        last_seen_epoch = post_epoch;
                        last_activity_at = Instant::now();
                        has_played_voice = true;
                    }
                }
            }
        })
        .map_err(|e| AudioError::Internal(format!("Failed to spawn audio runner thread: {}", e)))?;

    Ok((shutdown_tx, rebuild_tx_return))
}

#[inline(always)]
pub fn pack_multichannel_f32(stereo: [f32; 2], channels: usize, out_frame: &mut [f32]) {
    if channels == 1 {
        out_frame[0] = (stereo[0] + stereo[1]) * 0.5;
    } else if channels >= 2 {
        out_frame[0] = stereo[0];
        out_frame[1] = stereo[1];
        for s in out_frame.iter_mut().take(channels).skip(2) {
            *s = 0.0;
        }
    }
}

#[inline(always)]
pub fn pack_multichannel_i16(stereo: [i16; 2], channels: usize, out_frame: &mut [i16]) {
    if channels == 1 {
        out_frame[0] = ((stereo[0] as i32 + stereo[1] as i32) / 2) as i16;
    } else if channels >= 2 {
        out_frame[0] = stereo[0];
        out_frame[1] = stereo[1];
        for s in out_frame.iter_mut().take(channels).skip(2) {
            *s = 0;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_pack_multichannel_f32() {
        let stereo = [0.6, -0.4];
        let mut mono = [0.0f32; 1];
        pack_multichannel_f32(stereo, 1, &mut mono);
        assert!((mono[0] - 0.1).abs() < 1e-5);

        let mut surround = [0.0f32; 6];
        pack_multichannel_f32(stereo, 6, &mut surround);
        assert_eq!(surround[0], 0.6);
        assert_eq!(surround[1], -0.4);
        assert_eq!(surround[2..6], [0.0, 0.0, 0.0, 0.0]);
    }

    #[test]
    fn test_pack_multichannel_i16() {
        let stereo = [1000i16, -2000i16];
        let mut mono = [0i16; 1];
        pack_multichannel_i16(stereo, 1, &mut mono);
        assert_eq!(mono[0], -500);

        let mut surround = [0i16; 8];
        pack_multichannel_i16(stereo, 8, &mut surround);
        assert_eq!(surround[0], 1000);
        assert_eq!(surround[1], -2000);
        assert_eq!(surround[2..8], [0, 0, 0, 0, 0, 0]);
    }

    #[test]
    fn test_should_rebuild_stream_guards_healthy_same_device() {
        // Healthy stream on the exact same device must NEVER be torn down
        assert!(!should_rebuild_stream(
            false,
            false,
            "Built-in Audio Analog Stereo",
            Some("Built-in Audio Analog Stereo")
        ));
        // Unhealthy or missing stream must rebuild
        assert!(should_rebuild_stream(
            true,
            false,
            "Built-in Audio Analog Stereo",
            Some("Built-in Audio Analog Stereo")
        ));
        assert!(should_rebuild_stream(
            false,
            true,
            "Built-in Audio Analog Stereo",
            Some("Built-in Audio Analog Stereo")
        ));
        // Device switch must rebuild
        assert!(should_rebuild_stream(
            false,
            false,
            "Built-in Audio Analog Stereo",
            Some("WH-1000XM5 Bluetooth")
        ));
    }

    #[test]
    fn test_find_best_output_device_non_crashing() {
        let _ = find_best_output_device();
    }

    #[test]
    fn test_silence_alsa_logging_non_crashing() {
        silence_alsa_logging();
    }
}
