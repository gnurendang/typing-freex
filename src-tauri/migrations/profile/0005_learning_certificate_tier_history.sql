-- Typing FreeX — Offline Typing Test Engine
-- Copyright (C) 2026 Typing FreeX Contributors
--
-- This program is free software: you can redistribute it and/or modify
-- it under the terms of the GNU Affero General Public License as published by
-- the Free Software Foundation, either version 3 of the License, or
-- (at your option) any later version.
--
-- This program is distributed in the hope that it will be useful,
-- but WITHOUT ANY WARRANTY; without even the implied warranty of
-- MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
-- GNU Affero General Public License for more details.
--
-- You should have received a copy of the GNU Affero General Public License
-- along with this program.  If not, see <https://www.gnu.org/licenses/>.

-- Preserve Tier I (silver), Tier II (gold), and Tier III (distinction)
-- certificates side-by-side per (language, chapter_id, tier) as valid progress
-- history, adding nullable earned_stars / max_stars snapshot columns.

CREATE TABLE learning_certificate_new (
    certificate_id TEXT PRIMARY KEY,
    language       TEXT NOT NULL,
    chapter_id     TEXT NOT NULL,
    tier           TEXT NOT NULL CHECK (tier IN ('silver', 'gold', 'distinction')),
    wpm            REAL NOT NULL,
    accuracy       REAL NOT NULL,
    consistency    REAL,
    issued_at      TEXT NOT NULL,
    earned_stars   INTEGER,
    max_stars      INTEGER,
    UNIQUE (language, chapter_id, tier)
);

INSERT INTO learning_certificate_new (
    certificate_id,
    language,
    chapter_id,
    tier,
    wpm,
    accuracy,
    consistency,
    issued_at,
    earned_stars,
    max_stars
)
SELECT
    certificate_id,
    language,
    chapter_id,
    tier,
    wpm,
    accuracy,
    consistency,
    issued_at,
    NULL,
    NULL
FROM learning_certificate;

DROP TABLE learning_certificate;
ALTER TABLE learning_certificate_new RENAME TO learning_certificate;

CREATE INDEX IF NOT EXISTS idx_learning_certificate_chapter
    ON learning_certificate (language, chapter_id);
