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

pub mod backup;
pub mod custom_text_repo;
pub mod gamification_repo;
pub mod learning_repo;
pub mod legacy_migrate;
pub mod manager;
pub mod migrate;
pub mod registry;
pub mod results_repo;
pub mod settings_repo;
pub mod stats_repo;
pub mod validate;

use crate::error::{AppError, AppResult};

/// Helper to collect and map rusqlite iterator rows into an `AppResult<Vec<T>>`.
pub fn collect_rows<T, I, E>(iter: I) -> AppResult<Vec<T>>
where
    I: IntoIterator<Item = Result<T, E>>,
    E: std::fmt::Display,
{
    let mut list = Vec::new();
    for r in iter {
        list.push(r.map_err(|e| AppError::Database(e.to_string()))?);
    }
    Ok(list)
}
