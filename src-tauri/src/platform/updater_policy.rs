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

//! In-App Updater Policy Facade (4-Module UNIX Pipeline).
//! Re-exports pure policy/math/error modules alongside the isolated OS runtime probe
//! so callers keep importing `crate::platform::updater_policy::*` unchanged.

mod capability;
mod errors;
mod probe;
mod progress;

pub use capability::{
    InAppUpdateCapabilityInfo, UpdaterCapabilityInput, is_valid_pubkey_string,
    resolve_in_app_update_capability, resolve_updater_target_key,
};
pub use errors::classify_updater_error;
pub use probe::probe_updater_capability;
pub use progress::{
    PROGRESS_MIN_BYTE_DELTA, PROGRESS_MIN_INTERVAL_MS, compute_progress_percent,
    is_strictly_newer_semver, should_emit_progress,
};
