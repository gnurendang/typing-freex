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

use std::fs::{self, File};
use std::io::Read;
use std::path::Path;
use crate::error::{AppError, AppResult};
use super::sanitize::check_binary_rejection;

pub const MAX_TEXT_FILE_BYTES: u64 = 2 * 1024 * 1024; // 2 MiB cap (§4.8)

fn read_text_from_reader<R: Read>(reader: R, size_hint: u64) -> AppResult<Vec<u8>> {
    let mut buffer = Vec::with_capacity(size_hint.min(MAX_TEXT_FILE_BYTES) as usize);
    reader
        .take(MAX_TEXT_FILE_BYTES + 1)
        .read_to_end(&mut buffer)
        .map_err(|e| AppError::Io(format!("Failed to read file contents: {}", e)))?;

    if buffer.len() as u64 > MAX_TEXT_FILE_BYTES {
        return Err(AppError::Validation(format!(
            "File size exceeds maximum text limit of 2 MiB ({} bytes cap)",
            MAX_TEXT_FILE_BYTES
        )));
    }

    if !buffer.starts_with(&[0xFF, 0xFE]) && !buffer.starts_with(&[0xFE, 0xFF]) {
        check_binary_rejection(&buffer)?;
    }

    Ok(buffer)
}

pub fn read_text_file(path: &Path) -> AppResult<Vec<u8>> {
    if !path.exists() || !path.is_file() {
        return Err(AppError::Validation("Target is not a valid regular file".to_string()));
    }

    let metadata = fs::metadata(path)
        .map_err(|e| AppError::Io(format!("Failed to read file metadata: {}", e)))?;

    if metadata.len() > MAX_TEXT_FILE_BYTES {
        return Err(AppError::Validation(format!(
            "File size ({} bytes) exceeds maximum text limit of 2 MiB",
            metadata.len()
        )));
    }

    let file = File::open(path)
        .map_err(|e| AppError::Io(format!("Failed to open file: {}", e)))?;

    read_text_from_reader(file, metadata.len())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Cursor, Write};
    use uuid::Uuid;

    #[test]
    fn test_read_text_file_accepts_within_limit_and_rejects_oversized() {
        let dir = std::env::temp_dir().join(format!("tfrx_reader_{}", Uuid::new_v4()));
        fs::create_dir_all(&dir).unwrap();
        let ok_path = dir.join("ok.txt");
        fs::write(&ok_path, b"hello typing freex").unwrap();
        assert_eq!(read_text_file(&ok_path).unwrap(), b"hello typing freex");

        let big_path = dir.join("big.txt");
        let mut f = File::create(&big_path).unwrap();
        f.set_len(MAX_TEXT_FILE_BYTES + 1).unwrap();
        f.write_all(b"x").unwrap();
        assert!(read_text_file(&big_path).is_err());

        // Exercise TOCTOU defense when actual stream exceeds stale metadata hint
        let growing = vec![b'a'; (MAX_TEXT_FILE_BYTES as usize) + 1];
        assert!(read_text_from_reader(Cursor::new(growing), 10).is_err());

        let _ = fs::remove_dir_all(&dir);
    }
}
