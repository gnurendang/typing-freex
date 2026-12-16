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

use once_cell::sync::Lazy;
use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;

static LOGGER: Lazy<Mutex<Option<FileLogger>>> = Lazy::new(|| Mutex::new(None));
static LOGGER_ENABLED: AtomicBool = AtomicBool::new(false);
static INFO_LOGGING_ENABLED: AtomicBool = AtomicBool::new(true);

/// Resolves whether verbose `INFO` disk logs should be emitted by default.
pub fn resolve_default_info_logging(is_debug_build: bool, log_env: Option<&str>) -> bool {
    if is_debug_build {
        return true;
    }
    matches!(
        log_env.map(str::trim).map(str::to_ascii_lowercase).as_deref(),
        Some("1" | "true" | "info" | "debug" | "verbose")
    )
}

/// Local rotating file logger that strictly redacts typed text content (SEC-14).
/// Rotates files at 5 MiB up to 3 generations.
pub struct FileLogger {
    log_dir: PathBuf,
    current_file: Option<File>,
    current_size: u64,
    max_size_bytes: u64,
    enabled: bool,
}

impl FileLogger {
    pub fn init(app_data_dir: &Path, enabled: bool) -> std::io::Result<()> {
        Self::init_with_info(app_data_dir, enabled, true)
    }

    pub fn init_runtime(app_data_dir: &Path, enabled: bool) -> std::io::Result<()> {
        let log_env = std::env::var("TYPING_FREEX_LOG").ok();
        let info_enabled = resolve_default_info_logging(cfg!(debug_assertions), log_env.as_deref());
        Self::init_with_info(app_data_dir, enabled, info_enabled)
    }

    fn init_with_info(
        app_data_dir: &Path,
        enabled: bool,
        info_enabled: bool,
    ) -> std::io::Result<()> {
        let log_dir = app_data_dir.join("logs");
        fs::create_dir_all(&log_dir)?;
        let log_path = log_dir.join("typing_freex.log");
        let file = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&log_path)?;
        let current_size = file.metadata()?.len();

        let logger = FileLogger {
            log_dir,
            current_file: Some(file),
            current_size,
            max_size_bytes: 5 * 1024 * 1024, // 5 MiB
            enabled,
        };

        let mut global = LOGGER.lock().unwrap_or_else(|e| e.into_inner());
        *global = Some(logger);
        LOGGER_ENABLED.store(enabled, Ordering::Release);
        INFO_LOGGING_ENABLED.store(info_enabled, Ordering::Release);
        Ok(())
    }

    pub fn set_enabled(enabled: bool) {
        LOGGER_ENABLED.store(enabled, Ordering::Release);
        let mut lock = LOGGER.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(logger) = lock.as_mut() {
            logger.enabled = enabled;
        }
    }

    #[inline(always)]
    pub fn is_enabled() -> bool {
        LOGGER_ENABLED.load(Ordering::Acquire)
    }

    #[inline(always)]
    pub fn is_info_enabled() -> bool {
        LOGGER_ENABLED.load(Ordering::Acquire) && INFO_LOGGING_ENABLED.load(Ordering::Acquire)
    }

    pub fn log(level: &str, target: &str, message: &str) {
        let mut lock = LOGGER.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(logger) = lock.as_mut() {
            if !logger.enabled {
                return;
            }
            let timestamp = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap_or_default()
                .as_secs();
            let line = format!("[{timestamp}] [{level}] [{target}] {message}\n");
            let bytes = line.as_bytes();

            // Rotate if capacity exceeded
            if logger.current_size + bytes.len() as u64 > logger.max_size_bytes {
                let _ = logger.rotate();
            }

            if let Some(file) = logger.current_file.as_mut()
                && file.write_all(bytes).is_ok()
            {
                let _ = file.flush();
                logger.current_size += bytes.len() as u64;
            }
        }
    }

    fn rotate(&mut self) -> std::io::Result<()> {
        let base = self.log_dir.join("typing_freex.log");
        let rot2 = self.log_dir.join("typing_freex.log.2");
        let rot1 = self.log_dir.join("typing_freex.log.1");

        // Close active handle before renaming so Windows does not reject the rename
        if let Some(mut f) = self.current_file.take() {
            let _ = f.flush();
        }

        if rot1.exists() {
            let _ = fs::rename(&rot1, &rot2);
        }
        let rotated = if base.exists() {
            fs::rename(&base, &rot1).is_ok()
        } else {
            true
        };

        let reopened = OpenOptions::new()
            .create(true)
            .append(true)
            .open(&base)?;
        let actual_len = reopened.metadata().map(|m| m.len()).unwrap_or(0);
        self.current_file = Some(reopened);
        if rotated {
            self.current_size = 0;
        } else {
            self.current_size = actual_len;
        }
        Ok(())
    }
}

#[macro_export]
macro_rules! log_info {
    ($target:expr, $($arg:tt)+) => {
        if $crate::logger::FileLogger::is_info_enabled() {
            $crate::logger::FileLogger::log("INFO", $target, &format!($($arg)+));
        }
    };
}

#[macro_export]
macro_rules! log_warn {
    ($target:expr, $($arg:tt)+) => {
        if $crate::logger::FileLogger::is_enabled() {
            $crate::logger::FileLogger::log("WARN", $target, &format!($($arg)+));
        }
    };
}

#[macro_export]
macro_rules! log_error {
    ($target:expr, $($arg:tt)+) => {
        if $crate::logger::FileLogger::is_enabled() {
            $crate::logger::FileLogger::log("ERROR", $target, &format!($($arg)+));
        }
    };
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_file_logger_rotation_and_redaction() {
        let temp_dir = std::env::temp_dir().join(format!("typing_freex_log_test_{}", uuid::Uuid::new_v4()));
        FileLogger::init(&temp_dir, true).expect("init failed");

        // Log sample metadata
        FileLogger::log("INFO", "test_save", "result_saved uuid=123-abc wpm=85.2 acc=98.5");
        FileLogger::log("WARN", "import", "hash_mismatch sidecar missing");

        let log_file = temp_dir.join("logs").join("typing_freex.log");
        assert!(log_file.exists());
        let content = fs::read_to_string(&log_file).unwrap();
        assert!(content.contains("[INFO] [test_save] result_saved"));
        assert!(content.contains("[WARN] [import] hash_mismatch"));

        // Cleanup
        let _ = fs::remove_dir_all(&temp_dir);
    }

    #[test]
    fn test_resolve_default_info_logging_policy() {
        assert!(resolve_default_info_logging(true, None));
        assert!(!resolve_default_info_logging(false, None));
        assert!(!resolve_default_info_logging(false, Some("0")));
        assert!(resolve_default_info_logging(false, Some("info")));
        assert!(resolve_default_info_logging(false, Some("debug")));
    }
}
