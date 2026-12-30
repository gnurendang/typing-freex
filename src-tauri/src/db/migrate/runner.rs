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

use rusqlite::{Connection, Transaction};
use sha2::{Digest, Sha256};
use crate::error::AppError;
use super::connection::configure_connection;
use super::timestamp::chrono_now_iso;

/// Pure descriptor of a single versioned SQL migration script.
#[derive(Debug, Clone, Copy)]
pub struct Migration {
    pub version: i32,
    pub name: &'static str,
    pub sql: &'static str,
}

fn calculate_checksum(sql: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(sql.as_bytes());
    format!("{:x}", hasher.finalize())
}

fn normalize_line_endings(sql: &str) -> String {
    sql.replace("\r\n", "\n")
}

/// Strips a leading SQL `--` license/copyright header block (such as one prepended by
/// `google/addlicense`) up through its separating blank line(s), returning the exact
/// remaining SQL body. Returns `None` if the leading comment block is not a license header.
fn strip_leading_license_header(sql_lf: &str) -> Option<&str> {
    let mut offset = 0usize;
    let mut header_end = None;
    let mut has_license_marker = false;

    for segment in sql_lf.split_inclusive('\n') {
        let trimmed = segment.trim_end_matches('\n').trim();
        if trimmed.is_empty() {
            if offset > 0 && has_license_marker {
                header_end = Some(offset + segment.len());
            }
            break;
        }
        if !trimmed.starts_with("--") {
            return None;
        }
        let lower = trimmed.to_ascii_lowercase();
        if lower.contains("copyright")
            || lower.contains("license")
            || lower.contains("spdx-license-identifier")
        {
            has_license_marker = true;
        }
        offset += segment.len();
    }

    let mut rest_start = header_end?;
    while let Some(next_nl) = sql_lf[rest_start..].find('\n') {
        let line = &sql_lf[rest_start..rest_start + next_nl];
        if line.trim().is_empty() {
            rest_start += next_nl + 1;
        } else {
            break;
        }
    }

    let remainder = &sql_lf[rest_start..];
    if remainder.is_empty() {
        None
    } else {
        Some(remainder)
    }
}

/// Cryptographically verifies whether `existing_checksum` matches a strictly non-semantic
/// equivalent of `sql_lf` (CRLF line endings or the exact SQL body prior to a prepended
/// license header comment block).
fn matches_non_semantic_equivalent(sql_lf: &str, existing_checksum: &str) -> bool {
    let matches_lf_or_crlf = |candidate_lf: &str| -> bool {
        if calculate_checksum(candidate_lf) == existing_checksum {
            return true;
        }
        let crlf = candidate_lf.replace('\n', "\r\n");
        calculate_checksum(&crlf) == existing_checksum
    };

    if matches_lf_or_crlf(sql_lf) {
        return true;
    }

    // Reconcile databases recorded before the AGPL-3.0-or-later -> AGPL-3.0-only header sync.
    const ONLY_CLAUSE: &str = "-- the Free Software Foundation, version 3 of the License.\n";
    const OR_LATER_CLAUSE: &str =
        "-- the Free Software Foundation, either version 3 of the License, or\n-- (at your option) any later version.\n";
    if sql_lf.contains(ONLY_CLAUSE) {
        let legacy_header_sql = sql_lf.replacen(ONLY_CLAUSE, OR_LATER_CLAUSE, 1);
        if matches_lf_or_crlf(&legacy_header_sql) {
            return true;
        }
    }

    if let Some(body) = strip_leading_license_header(sql_lf) {
        let trimmed = body.trim_end_matches('\n');
        let with_trailing_nl = format!("{trimmed}\n");
        if matches_lf_or_crlf(body)
            || matches_lf_or_crlf(trimmed)
            || matches_lf_or_crlf(&with_trailing_nl)
        {
            return true;
        }
    }

    false
}

/// Generic schema-agnostic migration engine.
/// Applies any ordered `&[Migration]` set to `conn`, managing `schema_migration` and `PRAGMA user_version`.
pub fn run_migration_set(conn: &mut Connection, migrations: &[Migration]) -> Result<(), AppError> {
    configure_connection(conn)?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS schema_migration (
            version    INTEGER PRIMARY KEY,
            name       TEXT NOT NULL,
            applied_at TEXT NOT NULL,
            checksum   TEXT NOT NULL
        );",
        [],
    )
    .map_err(|e| AppError::Database(format!("Failed to create schema_migration table: {}", e)))?;

    let max_supported_version = migrations.iter().map(|m| m.version).max().unwrap_or(0);

    // Reject databases with pre-release or unsupported migration history (clean-slate guard)
    let max_recorded_version: i32 = conn
        .query_row(
            "SELECT COALESCE(MAX(version), 0) FROM schema_migration",
            [],
            |row| row.get(0),
        )
        .map_err(|e| AppError::Database(e.to_string()))?;

    let current_user_version: i32 = conn
        .query_row("PRAGMA user_version", [], |row| row.get(0))
        .map_err(|e| AppError::Database(e.to_string()))?;

    if max_recorded_version > max_supported_version || current_user_version > max_supported_version {
        let msg = format!(
            "Incompatible database schema history (recorded version {}, user_version {}, max supported {}). Clean baseline v1 required.",
            max_recorded_version, current_user_version, max_supported_version
        );
        crate::log_warn!("migrate", "{}", msg);
        return Err(AppError::Database(msg));
    }

    // Disable foreign keys during migration execution to allow table recreation/alteration
    conn.execute_batch("PRAGMA foreign_keys = OFF;")
        .map_err(|e| AppError::Database(format!("Failed to disable foreign keys: {}", e)))?;

    let migration_result: Result<(), AppError> = (|| {
        for migration in migrations {
            let canonical_sql = normalize_line_endings(migration.sql);
            let expected_checksum = calculate_checksum(&canonical_sql);

            let existing: Option<String> = {
                let mut stmt = conn
                    .prepare("SELECT checksum FROM schema_migration WHERE version = ?1")
                    .map_err(|e| AppError::Database(e.to_string()))?;

                stmt.query_row([migration.version], |row| row.get(0)).ok()
            };

            if let Some(existing_checksum) = existing {
                if existing_checksum != expected_checksum {
                    if matches_non_semantic_equivalent(&canonical_sql, &existing_checksum) {
                        conn.execute(
                            "UPDATE schema_migration SET checksum = ?1 WHERE version = ?2",
                            rusqlite::params![&expected_checksum, migration.version],
                        )
                        .map_err(|e| {
                            AppError::Database(format!(
                                "Failed to reconcile checksum for migration {} ({}): {}",
                                migration.version, migration.name, e
                            ))
                        })?;
                        crate::log_info!(
                            "migrate",
                            "Reconciled non-semantic checksum for migration {} ({})",
                            migration.version,
                            migration.name
                        );
                        continue;
                    }

                    let msg = format!(
                        "Migration checksum mismatch for version {} ({}): expected {}, found {}",
                        migration.version, migration.name, expected_checksum, existing_checksum
                    );
                    crate::log_error!("migrate", "{}", msg);
                    return Err(AppError::Database(msg));
                }
                continue;
            }

            let tx = conn
                .transaction()
                .map_err(|e| AppError::Database(format!("Failed to begin migration transaction: {}", e)))?;

            apply_migration(&tx, migration, &expected_checksum)?;

            tx.commit().map_err(|e| {
                AppError::Database(format!("Failed to commit migration {}: {}", migration.version, e))
            })?;
        }
        Ok(())
    })();

    // Always re-enable foreign keys even if a migration failed
    let fk_on_res = conn
        .execute_batch("PRAGMA foreign_keys = ON;")
        .map_err(|e| AppError::Database(format!("Failed to re-enable foreign keys: {}", e)));

    migration_result?;
    fk_on_res?;

    // Verify foreign key integrity by querying PRAGMA foreign_key_check result rows
    let has_fk_violation = {
        let mut stmt = conn
            .prepare("PRAGMA foreign_key_check")
            .map_err(|e| AppError::Database(format!("Failed to prepare foreign_key_check: {}", e)))?;
        match stmt.query_row([], |_| Ok(())) {
            Ok(()) => true,
            Err(rusqlite::Error::QueryReturnedNoRows) => false,
            Err(e) => {
                return Err(AppError::Database(format!(
                    "Failed to execute foreign_key_check: {}",
                    e
                )))
            }
        }
    };

    if has_fk_violation {
        return Err(AppError::Database(
            "Foreign key check failed after migrations".to_string(),
        ));
    }

    Ok(())
}

fn apply_migration(
    tx: &Transaction,
    migration: &Migration,
    checksum: &str,
) -> Result<(), AppError> {
    tx.execute_batch(migration.sql).map_err(|e| {
        AppError::Database(format!(
            "Failed executing migration {} ({}): {}",
            migration.version, migration.name, e
        ))
    })?;

    let now = chrono_now_iso();
    tx.execute(
        "INSERT INTO schema_migration (version, name, applied_at, checksum) VALUES (?1, ?2, ?3, ?4)",
        rusqlite::params![migration.version, migration.name, now, checksum],
    )
    .map_err(|e| {
        AppError::Database(format!(
            "Failed to record migration {}: {}",
            migration.version, e
        ))
    })?;

    tx.execute(&format!("PRAGMA user_version = {};", migration.version), [])
        .map_err(|e| AppError::Database(format!("Failed to update user_version: {}", e)))?;

    Ok(())
}

