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

use serde::{Deserialize, Serialize};

pub const CHARS_PER_WORD: f64 = 5.0;

pub fn wpm_to_cpm(wpm: f64) -> f64 {
    wpm * CHARS_PER_WORD
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum SpeedUnit {
    Wpm,
    Cpm,
    Kph,
}

impl SpeedUnit {
    pub fn convert_from_wpm(&self, wpm: f64) -> f64 {
        match self {
            SpeedUnit::Wpm => wpm,
            SpeedUnit::Cpm => wpm * CHARS_PER_WORD,
            SpeedUnit::Kph => wpm * CHARS_PER_WORD * 60.0,
        }
    }
}
