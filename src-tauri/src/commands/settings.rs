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

use std::collections::HashMap;
use tauri::State;

use crate::commands::spawn_blocking_task;
use crate::db::manager::DatabaseManager;
use crate::db::settings_repo;
use crate::error::AppResult;

pub fn settings_get_internal(
    manager: &DatabaseManager,
    keys: &[String],
) -> AppResult<HashMap<String, String>> {
    settings_repo::get_settings(manager, keys)
}

pub fn settings_set_internal(
    manager: &DatabaseManager,
    entries: &HashMap<String, String>,
) -> AppResult<()> {
    settings_repo::set_settings(manager, entries)
}

#[tauri::command]
pub async fn settings_get(
    manager: State<'_, DatabaseManager>,
    keys: Vec<String>,
) -> AppResult<HashMap<String, String>> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || settings_get_internal(&mgr, &keys)).await
}

#[tauri::command]
pub async fn settings_set(
    manager: State<'_, DatabaseManager>,
    entries: HashMap<String, String>,
) -> AppResult<()> {
    let mgr = manager.inner().clone();
    spawn_blocking_task(move || settings_set_internal(&mgr, &entries)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::path::PathBuf;
    use uuid::Uuid;

    fn temp_test_dir(name: &str) -> PathBuf {
        let p = std::env::temp_dir().join(format!("tfrx_set_{}_{}", name, Uuid::new_v4()));
        let _ = fs::remove_dir_all(&p);
        p
    }

    #[test]
    fn test_theme_and_locale_persistence_with_fallback() {
        let base_dir = temp_test_dir("theme_persistence");
        let manager = DatabaseManager::new(base_dir.clone()).unwrap();

        // 1. Setting ui.theme before any profile exists still writes to app_setting fallback
        let mut map = HashMap::new();
        map.insert("ui.theme".to_string(), "light".to_string());
        map.insert("ui.locale".to_string(), "id".to_string());
        settings_set_internal(&manager, &map).unwrap();

        // 2. Getting ui.theme succeeds via app_setting fallback
        let retrieved = settings_get_internal(
            &manager,
            &["ui.theme".to_string(), "ui.locale".to_string()],
        ).unwrap();
        assert_eq!(retrieved.get("ui.theme").map(|s| s.as_str()), Some("light"));
        assert_eq!(retrieved.get("ui.locale").map(|s| s.as_str()), Some("id"));

        // 3. Create active profile and update theme to dark
        manager.create_profile("Alice", "alice").unwrap();
        let mut map2 = HashMap::new();
        map2.insert("ui.theme".to_string(), "dark".to_string());
        settings_set_internal(&manager, &map2).unwrap();

        let retrieved2 = settings_get_internal(
            &manager,
            &["ui.theme".to_string()],
        ).unwrap();
        assert_eq!(retrieved2.get("ui.theme").map(|s| s.as_str()), Some("dark"));

        let _ = fs::remove_dir_all(&base_dir);
    }

    #[test]
    fn test_profile_scoped_setting_isolation() {
        let base_dir = temp_test_dir("profile_scoped_settings");
        let manager = DatabaseManager::new(base_dir.clone()).unwrap();

        // 1. Create two profiles: Alice and Bob
        let alice = manager.create_profile("Alice", "alice").unwrap();
        let bob = manager.create_profile("Bob", "bob").unwrap();

        // 2. Switch to Alice and set test.forgiving_accuracy to true
        manager.switch_profile(&alice.uuid).unwrap();
        let mut map_alice = HashMap::new();
        map_alice.insert("test.forgiving_accuracy".to_string(), "true".to_string());
        settings_set_internal(&manager, &map_alice).unwrap();

        let retrieved_alice = settings_get_internal(
            &manager,
            &["test.forgiving_accuracy".to_string()],
        ).unwrap();
        assert_eq!(retrieved_alice.get("test.forgiving_accuracy").map(|s| s.as_str()), Some("true"));

        // 3. Switch to Bob and verify Bob does not inherit Alice's test.forgiving_accuracy
        manager.switch_profile(&bob.uuid).unwrap();
        let retrieved_bob = settings_get_internal(
            &manager,
            &["test.forgiving_accuracy".to_string()],
        ).unwrap();
        assert_eq!(retrieved_bob.get("test.forgiving_accuracy"), None);

        // 4. Bob sets it to false
        let mut map_bob = HashMap::new();
        map_bob.insert("test.forgiving_accuracy".to_string(), "false".to_string());
        settings_set_internal(&manager, &map_bob).unwrap();

        let retrieved_bob2 = settings_get_internal(
            &manager,
            &["test.forgiving_accuracy".to_string()],
        ).unwrap();
        assert_eq!(retrieved_bob2.get("test.forgiving_accuracy").map(|s| s.as_str()), Some("false"));

        // 5. Switch back to Alice and verify Alice is still true (completely isolated)
        manager.switch_profile(&alice.uuid).unwrap();
        let retrieved_alice2 = settings_get_internal(
            &manager,
            &["test.forgiving_accuracy".to_string()],
        ).unwrap();
        assert_eq!(retrieved_alice2.get("test.forgiving_accuracy").map(|s| s.as_str()), Some("true"));

        let _ = fs::remove_dir_all(&base_dir);
    }

    #[test]
    fn test_classic_language_persistence_and_profile_isolation() {
        let base_dir = temp_test_dir("classic_lang_isolation");
        let manager = DatabaseManager::new(base_dir.clone()).unwrap();

        let alice = manager.create_profile("Alice", "alice").unwrap();
        let bob = manager.create_profile("Bob", "bob").unwrap();

        // Alice enables remember_language and saves distinct languages per Classic sub-mode
        manager.switch_profile(&alice.uuid).unwrap();
        let mut alice_entries = HashMap::new();
        alice_entries.insert("test.remember_language".to_string(), "true".to_string());
        alice_entries.insert("test.time_language".to_string(), "indonesian_1k".to_string());
        alice_entries.insert("test.words_language".to_string(), "spanish".to_string());
        alice_entries.insert("test.quote_language".to_string(), "french".to_string());
        alice_entries.insert("test.tech_language".to_string(), "r".to_string());
        settings_set_internal(&manager, &alice_entries).unwrap();

        // Bob turns remember_language off and chooses English
        manager.switch_profile(&bob.uuid).unwrap();
        let mut bob_entries = HashMap::new();
        bob_entries.insert("test.remember_language".to_string(), "false".to_string());
        bob_entries.insert("test.time_language".to_string(), "random".to_string());
        settings_set_internal(&manager, &bob_entries).unwrap();

        let keys = vec![
            "test.remember_language".to_string(),
            "test.time_language".to_string(),
            "test.words_language".to_string(),
            "test.quote_language".to_string(),
            "test.tech_language".to_string(),
        ];

        // Verify Bob's profile stays isolated
        let bob_loaded = settings_get_internal(&manager, &keys).unwrap();
        assert_eq!(bob_loaded.get("test.remember_language").map(|s| s.as_str()), Some("false"));
        assert_eq!(bob_loaded.get("test.time_language").map(|s| s.as_str()), Some("random"));
        assert_eq!(bob_loaded.get("test.words_language"), None);

        // Verify Alice's profile restores every mode including 1-char Tech code 'r'
        manager.switch_profile(&alice.uuid).unwrap();
        let alice_loaded = settings_get_internal(&manager, &keys).unwrap();
        assert_eq!(alice_loaded.get("test.remember_language").map(|s| s.as_str()), Some("true"));
        assert_eq!(alice_loaded.get("test.time_language").map(|s| s.as_str()), Some("indonesian_1k"));
        assert_eq!(alice_loaded.get("test.words_language").map(|s| s.as_str()), Some("spanish"));
        assert_eq!(alice_loaded.get("test.quote_language").map(|s| s.as_str()), Some("french"));
        assert_eq!(alice_loaded.get("test.tech_language").map(|s| s.as_str()), Some("r"));

        let _ = fs::remove_dir_all(&base_dir);
    }
}
