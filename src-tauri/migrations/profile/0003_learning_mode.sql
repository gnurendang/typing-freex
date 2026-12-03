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

-- Typing FreeX Profile Database — Migration v3: Learning Mode Persistence
-- Isolated per-profile curriculum progress, key mastery matrix, and certificates.

CREATE TABLE IF NOT EXISTS learning_progress (
    language           TEXT NOT NULL,
    chapter_id         TEXT NOT NULL,
    level_id           TEXT NOT NULL,
    stars              INTEGER NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
    best_wpm           REAL NOT NULL DEFAULT 0.0,
    best_accuracy      REAL NOT NULL DEFAULT 0.0,
    best_consistency   REAL,
    attempts_count     INTEGER NOT NULL DEFAULT 0,
    completed_count    INTEGER NOT NULL DEFAULT 0,
    total_time_seconds REAL NOT NULL DEFAULT 0.0,
    first_completed_at TEXT,
    last_played_at     TEXT NOT NULL,
    PRIMARY KEY (language, chapter_id, level_id)
);

CREATE INDEX IF NOT EXISTS idx_learning_progress_chapter
    ON learning_progress (language, chapter_id);

CREATE TABLE IF NOT EXISTS learning_key_mastery (
    language         TEXT NOT NULL,
    key_char         TEXT NOT NULL,
    total_attempts   INTEGER NOT NULL DEFAULT 0,
    correct_attempts INTEGER NOT NULL DEFAULT 0,
    total_latency_ms INTEGER NOT NULL DEFAULT 0,
    mastery_score    REAL NOT NULL DEFAULT 0.0 CHECK (mastery_score BETWEEN 0.0 AND 100.0),
    updated_at       TEXT NOT NULL,
    PRIMARY KEY (language, key_char)
);

CREATE TABLE IF NOT EXISTS learning_certificate (
    certificate_id TEXT PRIMARY KEY,
    language       TEXT NOT NULL,
    chapter_id     TEXT NOT NULL,
    tier           TEXT NOT NULL CHECK (tier IN ('silver', 'gold', 'distinction')),
    wpm            REAL NOT NULL,
    accuracy       REAL NOT NULL,
    consistency    REAL,
    issued_at      TEXT NOT NULL,
    UNIQUE (language, chapter_id)
);

