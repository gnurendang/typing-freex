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

//! Pure Audio Stream Idle-Suspend & Supervisor Backoff Policy.
//! Separates hardware power-management decisions from CPAL OS bindings (UNIX Rule of Separation).

use std::time::Duration;

/// Brief boot warmup dither window when no keystroke/UI voice has played yet.
pub const STARTUP_WARMUP_KEEP_ALIVE_SECS: usize = 3;

/// Active Bluetooth A2DP / USB DAC keep-alive window re-armed on each triggered sound.
pub const VOICE_KEEP_ALIVE_SECS: usize = 30;

/// Grace duration after the last sound before pausing the CPAL hardware stream on startup/muted boot.
pub const STARTUP_IDLE_PAUSE_SECS: u64 = 5;

/// Grace duration after the last triggered sound before pausing the CPAL stream (strictly > 30s keep-alive).
pub const ACTIVE_IDLE_PAUSE_SECS: u64 = 35;

/// Bounded supervisor polling intervals when healthy and active (progressive backoff).
const HEALTHY_ACTIVE_POLL_SECS: &[u64] = &[5, 15, 30];

/// Bounded supervisor polling intervals when unhealthy or no output device is attached.
const UNHEALTHY_RECOVERY_POLL_SECS: &[u64] = &[2, 5, 15, 30];

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct IdlePauseDecisionInput {
    pub stream_present: bool,
    pub stream_healthy: bool,
    pub stream_paused: bool,
    pub has_played_voice: bool,
    pub mixer_has_active_work: bool,
    pub elapsed_since_activity_secs: u64,
}

/// Returns `true` when the active CPAL hardware stream should transition into hardware `pause()`
/// to stop 94-100 Hz idle callbacks and allow PipeWire/PulseAudio/WASAPI sinks to enter C-states.
pub fn should_pause_idle_stream(input: IdlePauseDecisionInput) -> bool {
    if !input.stream_present
        || !input.stream_healthy
        || input.stream_paused
        || input.mixer_has_active_work
    {
        return false;
    }

    let threshold = if input.has_played_voice {
        ACTIVE_IDLE_PAUSE_SECS
    } else {
        STARTUP_IDLE_PAUSE_SECS
    };

    input.elapsed_since_activity_secs >= threshold
}

/// Computes the next supervisor wait timeout.
/// Returns `None` when the hardware stream is cleanly paused and healthy so the thread
/// parks with zero periodic timer wakeups until an explicit wake/rebuild event arrives.
pub fn next_supervisor_wait_duration(
    stream_paused: bool,
    stream_healthy: bool,
    consecutive_ticks: u32,
) -> Option<Duration> {
    if stream_paused && stream_healthy {
        return None;
    }

    let schedule = if stream_healthy {
        HEALTHY_ACTIVE_POLL_SECS
    } else {
        UNHEALTHY_RECOVERY_POLL_SECS
    };

    let idx = (consecutive_ticks as usize).min(schedule.len() - 1);
    Some(Duration::from_secs(schedule[idx]))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_never_pauses_while_active_work_or_within_keep_alive_window() {
        assert!(!should_pause_idle_stream(IdlePauseDecisionInput {
            stream_present: true,
            stream_healthy: true,
            stream_paused: false,
            has_played_voice: true,
            mixer_has_active_work: true,
            elapsed_since_activity_secs: 45,
        }));

        assert!(!should_pause_idle_stream(IdlePauseDecisionInput {
            stream_present: true,
            stream_healthy: true,
            stream_paused: false,
            has_played_voice: true,
            mixer_has_active_work: false,
            elapsed_since_activity_secs: 30,
        }));
    }

    #[test]
    fn test_pauses_after_grace_periods() {
        assert!(should_pause_idle_stream(IdlePauseDecisionInput {
            stream_present: true,
            stream_healthy: true,
            stream_paused: false,
            has_played_voice: false,
            mixer_has_active_work: false,
            elapsed_since_activity_secs: STARTUP_IDLE_PAUSE_SECS,
        }));

        assert!(should_pause_idle_stream(IdlePauseDecisionInput {
            stream_present: true,
            stream_healthy: true,
            stream_paused: false,
            has_played_voice: true,
            mixer_has_active_work: false,
            elapsed_since_activity_secs: ACTIVE_IDLE_PAUSE_SECS,
        }));
    }

    #[test]
    fn test_supervisor_wait_parks_when_paused_and_backs_off_when_active() {
        assert_eq!(next_supervisor_wait_duration(true, true, 0), None);
        assert_eq!(
            next_supervisor_wait_duration(false, true, 0),
            Some(Duration::from_secs(5))
        );
        assert_eq!(
            next_supervisor_wait_duration(false, true, 1),
            Some(Duration::from_secs(15))
        );
        assert_eq!(
            next_supervisor_wait_duration(false, true, 10),
            Some(Duration::from_secs(30))
        );
        assert_eq!(
            next_supervisor_wait_duration(false, false, 0),
            Some(Duration::from_secs(2))
        );
        assert_eq!(
            next_supervisor_wait_duration(false, false, 5),
            Some(Duration::from_secs(30))
        );
    }
}
