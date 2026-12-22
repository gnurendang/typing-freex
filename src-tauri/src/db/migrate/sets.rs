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

use super::runner::Migration;

/// Canonical schema version for per-profile databases (`profiles/<uuid>/typing_freex.db`).
pub const CURRENT_SCHEMA_VERSION: u32 = 5;

/// Canonical schema version for the global registry database (`registry.db`).
pub const CURRENT_REGISTRY_SCHEMA_VERSION: u32 = 1;

/// Ordered migration set for per-profile databases (`typing_freex.db`).
pub const PROFILE_MIGRATIONS: &[Migration] = &[
    Migration {
        version: 1,
        name: "0001_baseline",
        sql: include_str!("../../../migrations/profile/0001_baseline.sql"),
    },
    Migration {
        version: 2,
        name: "0002_indexes",
        sql: include_str!("../../../migrations/profile/0002_indexes.sql"),
    },
    Migration {
        version: 3,
        name: "0003_learning_mode",
        sql: include_str!("../../../migrations/profile/0003_learning_mode.sql"),
    },
    Migration {
        version: 4,
        name: "0004_purge_raw_wpm_missions",
        sql: include_str!("../../../migrations/profile/0004_purge_raw_wpm_missions.sql"),
    },
    Migration {
        version: 5,
        name: "0005_learning_certificate_tier_history",
        sql: include_str!("../../../migrations/profile/0005_learning_certificate_tier_history.sql"),
    },
];

/// Ordered migration set for the global registry database (`registry.db`).
pub const REGISTRY_MIGRATIONS: &[Migration] = &[Migration {
    version: 1,
    name: "0001_baseline",
    sql: include_str!("../../../migrations/registry/0001_baseline.sql"),
}];

