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

pub mod connection;
pub mod runner;
pub mod sets;
pub mod timestamp;

use rusqlite::Connection;
use crate::error::AppError;

pub use connection::{configure_connection, is_valid_application_id, APPLICATION_ID};
pub use runner::{run_migration_set, Migration};
pub use sets::{
    CURRENT_REGISTRY_SCHEMA_VERSION, CURRENT_SCHEMA_VERSION, PROFILE_MIGRATIONS,
    REGISTRY_MIGRATIONS,
};
pub use timestamp::{chrono_now_iso, civil_from_days};

/// Backward-compatible alias for the profile migration slice.
pub const MIGRATIONS: &[Migration] = PROFILE_MIGRATIONS;

/// Runs all pending profile database migrations on `conn`.
pub fn run_migrations(conn: &mut Connection) -> Result<(), AppError> {
    run_migration_set(conn, PROFILE_MIGRATIONS)
}

/// Runs all pending registry database migrations on `conn`.
pub fn run_registry_migrations(conn: &mut Connection) -> Result<(), AppError> {
    run_migration_set(conn, REGISTRY_MIGRATIONS)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn table_names(conn: &Connection) -> Vec<String> {
        let mut stmt = conn
            .prepare(
                "SELECT name FROM sqlite_master
                 WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
                 ORDER BY name ASC",
            )
            .unwrap();
        stmt.query_map([], |r| r.get::<_, String>(0))
            .unwrap()
            .map(|r| r.unwrap())
            .collect()
    }

    fn table_columns(conn: &Connection, table: &str) -> Vec<(String, String, i32)> {
        let mut stmt = conn
            .prepare(&format!("PRAGMA table_info({})", table))
            .unwrap();
        stmt.query_map([], |r| {
            Ok((
                r.get::<_, String>(1)?,
                r.get::<_, String>(2)?,
                r.get::<_, i32>(3)?,
            ))
        })
        .unwrap()
        .map(|r| r.unwrap())
        .collect()
    }

    #[test]
    fn test_profile_migrations_baseline_schema_and_no_dead_tables() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_migrations(&mut conn).unwrap();

        let version: u32 = conn
            .query_row("PRAGMA user_version", [], |row| row.get(0))
            .unwrap();
        assert_eq!(version, CURRENT_SCHEMA_VERSION);

        let tables = table_names(&conn);
        assert_eq!(
            tables,
            vec![
                "achievements",
                "advancements",
                "key_stat",
                "learning_certificate",
                "learning_key_mastery",
                "learning_progress",
                "profile_meta",
                "schema_migration",
                "setting",
                "test_result",
                "tracking_state",
                "trophy_showcase",
            ]
        );

        // Verify dead tables are completely absent
        for dead in [
            "custom_text",
            "custom_text_revision",
            "custom_wordlist",
            "achievement_progress",
            "personal_best",
            "daily_stat",
        ] {
            assert!(!tables.contains(&dead.to_string()), "Dead table {} must not exist", dead);
        }

        // Verify exact column layout of critical tables
        let showcase_cols = table_columns(&conn, "trophy_showcase");
        assert_eq!(
            showcase_cols,
            vec![
                ("slot".to_string(), "INTEGER".to_string(), 0),
                ("item_id".to_string(), "TEXT".to_string(), 0),
                ("item_type".to_string(), "TEXT".to_string(), 0),
                ("pinned_at".to_string(), "TEXT".to_string(), 1),
            ]
        );

        // Verify v2 composite index on test_result exists
        let has_stats_index: bool = conn
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = 'idx_test_result_stats')",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert!(has_stats_index, "idx_test_result_stats index must exist after migration v2");
    }

    #[test]
    fn test_registry_migrations_baseline_schema() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_registry_migrations(&mut conn).unwrap();

        let version: u32 = conn
            .query_row("PRAGMA user_version", [], |row| row.get(0))
            .unwrap();
        assert_eq!(version, CURRENT_REGISTRY_SCHEMA_VERSION);

        let tables = table_names(&conn);
        assert_eq!(
            tables,
            vec![
                "active_profile",
                "app_setting",
                "custom_text",
                "custom_text_revision",
                "profile",
                "schema_migration",
            ]
        );
    }

    #[test]
    fn test_idempotent_migrations() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_migrations(&mut conn).unwrap();
        run_migrations(&mut conn).unwrap();

        let mut reg_conn = Connection::open_in_memory().unwrap();
        run_registry_migrations(&mut reg_conn).unwrap();
        run_registry_migrations(&mut reg_conn).unwrap();
    }

    #[test]
    fn test_checksum_mismatch_rejected() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_migrations(&mut conn).unwrap();

        conn.execute(
            "UPDATE schema_migration SET checksum = 'old_hash_123' WHERE version = 1",
            [],
        )
        .unwrap();

        assert!(run_migrations(&mut conn).is_err());
    }

    fn sha256_hex(input: &str) -> String {
        use sha2::{Digest, Sha256};
        let mut hasher = Sha256::new();
        hasher.update(input.as_bytes());
        format!("{:x}", hasher.finalize())
    }

    fn without_license_header(sql: &str) -> &str {
        let normalized_marker = "\n\n";
        let idx = sql
            .find(normalized_marker)
            .expect("migration SQL should have license header separated by a blank line");
        &sql[idx + normalized_marker.len()..]
    }

    #[test]
    fn test_reconciles_pre_license_header_registry_checksum() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_registry_migrations(&mut conn).unwrap();

        let canonical_checksum: String = conn
            .query_row(
                "SELECT checksum FROM schema_migration WHERE version = 1",
                [],
                |row| row.get(0),
            )
            .unwrap();

        let legacy_sql = without_license_header(REGISTRY_MIGRATIONS[0].sql);
        let legacy_checksum = sha256_hex(legacy_sql);
        assert_ne!(legacy_checksum, canonical_checksum);

        conn.execute(
            "UPDATE schema_migration SET checksum = ?1 WHERE version = 1",
            [&legacy_checksum],
        )
        .unwrap();

        run_registry_migrations(&mut conn).unwrap();

        let reconciled_checksum: String = conn
            .query_row(
                "SELECT checksum FROM schema_migration WHERE version = 1",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(reconciled_checksum, canonical_checksum);

        // Subsequent runs hit exact fast-path
        run_registry_migrations(&mut conn).unwrap();
    }

    #[test]
    fn test_reconciles_prior_agpl_or_later_header_checksum() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_registry_migrations(&mut conn).unwrap();

        let canonical_checksum: String = conn
            .query_row(
                "SELECT checksum FROM schema_migration WHERE version = 1",
                [],
                |row| row.get(0),
            )
            .unwrap();

        let legacy_header_sql = REGISTRY_MIGRATIONS[0]
            .sql
            .replace("\r\n", "\n")
            .replacen(
                "-- the Free Software Foundation, version 3 of the License.\n",
                "-- the Free Software Foundation, either version 3 of the License, or\n-- (at your option) any later version.\n",
                1,
            );
        let legacy_checksum = sha256_hex(&legacy_header_sql);
        assert_ne!(legacy_checksum, canonical_checksum);

        conn.execute(
            "UPDATE schema_migration SET checksum = ?1 WHERE version = 1",
            [&legacy_checksum],
        )
        .unwrap();

        run_registry_migrations(&mut conn).unwrap();

        let reconciled_checksum: String = conn
            .query_row(
                "SELECT checksum FROM schema_migration WHERE version = 1",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(reconciled_checksum, canonical_checksum);
    }

    #[test]
    fn test_reconciles_pre_license_header_profile_checksums() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_migrations(&mut conn).unwrap();

        let mut canonical_checksums = Vec::new();
        for migration in PROFILE_MIGRATIONS {
            let canonical: String = conn
                .query_row(
                    "SELECT checksum FROM schema_migration WHERE version = ?1",
                    [migration.version],
                    |row| row.get(0),
                )
                .unwrap();
            canonical_checksums.push((migration.version, canonical));

            let legacy_sql = without_license_header(migration.sql);
            let legacy_checksum = sha256_hex(legacy_sql);
            conn.execute(
                "UPDATE schema_migration SET checksum = ?1 WHERE version = ?2",
                rusqlite::params![&legacy_checksum, migration.version],
            )
            .unwrap();
        }

        run_migrations(&mut conn).unwrap();

        for (version, expected) in canonical_checksums {
            let reconciled: String = conn
                .query_row(
                    "SELECT checksum FROM schema_migration WHERE version = ?1",
                    [version],
                    |row| row.get(0),
                )
                .unwrap();
            assert_eq!(reconciled, expected);
        }
    }

    #[test]
    fn test_reconciles_crlf_line_ending_checksum() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_registry_migrations(&mut conn).unwrap();

        let canonical_checksum: String = conn
            .query_row(
                "SELECT checksum FROM schema_migration WHERE version = 1",
                [],
                |row| row.get(0),
            )
            .unwrap();

        let crlf_sql = REGISTRY_MIGRATIONS[0].sql.replace("\r\n", "\n").replace('\n', "\r\n");
        let crlf_checksum = sha256_hex(&crlf_sql);
        assert_ne!(crlf_checksum, canonical_checksum);

        conn.execute(
            "UPDATE schema_migration SET checksum = ?1 WHERE version = 1",
            [&crlf_checksum],
        )
        .unwrap();

        run_registry_migrations(&mut conn).unwrap();

        let reconciled: String = conn
            .query_row(
                "SELECT checksum FROM schema_migration WHERE version = 1",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(reconciled, canonical_checksum);
    }

    #[test]
    fn test_rejects_pre_release_higher_schema_history() {
        let mut conn = Connection::open_in_memory().unwrap();
        run_migrations(&mut conn).unwrap();

        // Simulate a legacy pre-release database at version 8
        conn.execute("PRAGMA user_version = 8;", []).unwrap();
        let err = run_migrations(&mut conn);
        assert!(err.is_err());
    }

    #[test]
    fn test_migration_0004_purges_legacy_raw_speed_missions_preserving_net_data() {
        let mut conn = Connection::open_in_memory().unwrap();
        // Run migrations 1..=3 (simulate an existing v3 profile DB)
        run_migration_set(&mut conn, &PROFILE_MIGRATIONS[..3]).unwrap();

        let now = "2026-10-20T12:00:00Z";
        conn.execute(
            "INSERT INTO achievements (achievement_id, category, current_value, target_value, tier, unlocked, unlocked_at, updated_at)
             VALUES (?1, 'achievement', 250, 400, 23, 1, ?2, ?2),
                    ('speed_tier', 'achievement', 75, 350, 5, 1, ?2, ?2)",
            ["raw_speed_tier", now],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO advancements (advancement_id, category, rank, unlocked, unlocked_at, updated_at)
             VALUES ('raw_power', 'advancement', 18, 1, ?1, ?1),
                    ('light_speed', 'advancement', 18, 0, NULL, ?1)",
            [now],
        )
        .unwrap();
        conn.execute(
            "INSERT INTO trophy_showcase (slot, item_id, item_type, pinned_at)
             VALUES (1, 'raw_speed_tier', 'achievement', ?1),
                    (2, 'raw_power', 'advancement', ?1),
                    (3, 'speed_tier', 'achievement', ?1)",
            [now],
        )
        .unwrap();

        run_migrations(&mut conn).unwrap();

        let raw_ach_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM achievements WHERE achievement_id = 'raw_speed_tier'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        let raw_adv_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM advancements WHERE advancement_id = 'raw_power'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        let raw_showcase_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM trophy_showcase WHERE item_id IN ('raw_speed_tier', 'raw_power')",
                [],
                |r| r.get(0),
            )
            .unwrap();
        let net_ach_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM achievements WHERE achievement_id = 'speed_tier'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        let net_showcase_count: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM trophy_showcase WHERE item_id = 'speed_tier'",
                [],
                |r| r.get(0),
            )
            .unwrap();

        assert_eq!(raw_ach_count, 0);
        assert_eq!(raw_adv_count, 0);
        assert_eq!(raw_showcase_count, 0);
        assert_eq!(net_ach_count, 1);
        assert_eq!(net_showcase_count, 1);
    }

    #[test]
    fn test_migration_0005_preserves_certificate_tier_history() {
        let mut conn = Connection::open_in_memory().unwrap();
        // Run migrations 1..=4 (simulate an existing v4 profile DB)
        run_migration_set(&mut conn, &PROFILE_MIGRATIONS[..4]).unwrap();

        conn.execute(
            "INSERT INTO learning_certificate (certificate_id, language, chapter_id, tier, wpm, accuracy, consistency, issued_at)
             VALUES ('cert-orig-silver', 'en', 'ch_01', 'silver', 32.0, 95.0, 88.0, '2026-01-10T08:00:00Z')",
            [],
        )
        .unwrap();

        run_migrations(&mut conn).unwrap();

        let (orig_id, orig_issued, orig_earned): (String, String, Option<i32>) = conn
            .query_row(
                "SELECT certificate_id, issued_at, earned_stars FROM learning_certificate WHERE language = 'en' AND chapter_id = 'ch_01' AND tier = 'silver'",
                [],
                |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
            )
            .unwrap();
        assert_eq!(orig_id, "cert-orig-silver");
        assert_eq!(orig_issued, "2026-01-10T08:00:00Z");
        assert_eq!(orig_earned, None);

        conn.execute(
            "INSERT INTO learning_certificate (certificate_id, language, chapter_id, tier, wpm, accuracy, consistency, issued_at, earned_stars, max_stars)
             VALUES ('cert-gold', 'en', 'ch_01', 'gold', 42.0, 97.0, 91.0, '2026-01-12T09:00:00Z', 10, 18),
                    ('cert-dist', 'en', 'ch_01', 'distinction', 55.0, 99.5, 96.0, '2026-01-15T10:00:00Z', 18, 18)",
            [],
        )
        .unwrap();

        let total_rows: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM learning_certificate WHERE language = 'en' AND chapter_id = 'ch_01'",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(total_rows, 3);
    }
}

