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

use crate::content_pack_codec::{
    decode_wordlist_pack, is_blank_json, parse_quotes_from_dir, QuoteItem, QuoteManifestEntry,
    WordlistPack,
};
use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use std::sync::LazyLock;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LanguageInfo {
    pub code: String,
    pub name: String,
    pub wordlist_available: bool,
    pub quotes_available: bool,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct WordlistVariantDef {
    pub id: String,
    pub name: String,
    pub size: usize,
    pub file: String,
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct LanguageManifestEntry {
    pub code: String,
    pub name: String,
    #[serde(rename = "nativeName", default)]
    pub native_name: String,
    #[serde(default)]
    pub flag: String,
    #[serde(default)]
    pub variants: Vec<WordlistVariantDef>,
    #[serde(default)]
    pub default: String,
}

// Single-source-of-truth optimization: Rust only keeps the tiny capability summary
// (~1-2 KiB) while packaged wordlists & quotes live once inside frontend `dist/`.
const LANGUAGES_SUMMARY_BUNDLE: &str =
    include_str!(concat!(env!("OUT_DIR"), "/languages_summary.json"));

static CACHED_LANGUAGE_SUMMARIES: LazyLock<Vec<LanguageInfo>> = LazyLock::new(|| {
    serde_json::from_str(LANGUAGES_SUMMARY_BUNDLE).unwrap_or_default()
});

fn load_quotes_from_dir(dir: &Path, lang: &str, specific_file: Option<&str>) -> Option<Vec<QuoteItem>> {
    if !dir.exists() || !dir.is_dir() {
        return None;
    }
    let quotes = parse_quotes_from_dir(dir, lang, specific_file);
    if quotes.is_empty() {
        None
    } else {
        Some(quotes)
    }
}

fn load_quotes_manifest_from_disk() -> Vec<QuoteManifestEntry> {
    let candidate_paths = [
        "content-packs/quotes/_list.json",
        "../content-packs/quotes/_list.json",
        "../../content-packs/quotes/_list.json",
    ];

    for candidate in &candidate_paths {
        if let Ok(content) = fs::read_to_string(candidate) {
            if is_blank_json(&content) {
                return Vec::new();
            }
            if let Ok(manifest) = serde_json::from_str::<Vec<QuoteManifestEntry>>(&content) {
                return manifest;
            }
        }
    }

    Vec::new()
}

fn get_quotes_for_lang(language: &str) -> Vec<QuoteItem> {
    let normalized = language.trim().to_lowercase();
    let manifest = load_quotes_manifest_from_disk();

    let mut resolved_folder: Option<String> = None;
    let mut resolved_code: Option<String> = None;
    let mut resolved_file: Option<String> = None;

    for entry in &manifest {
        if entry.code.to_lowercase() == normalized
            || (entry.file.is_none() && entry.folder.to_lowercase() == normalized)
            || entry.aliases.iter().any(|a| a.to_lowercase() == normalized)
        {
            resolved_folder = Some(entry.folder.clone());
            resolved_code = Some(entry.code.clone());
            resolved_file = entry.file.clone();
            break;
        }
    }

    if let Some(folder) = resolved_folder {
        let candidate_paths = [
            format!("content-packs/quotes/{}", folder),
            format!("../content-packs/quotes/{}", folder),
            format!("../../content-packs/quotes/{}", folder),
        ];

        for candidate in &candidate_paths {
            let p = Path::new(candidate);
            if let Some(quotes) = load_quotes_from_dir(
                p,
                resolved_code.as_deref().unwrap_or("quote"),
                resolved_file.as_deref(),
            ) {
                return quotes;
            }
        }
    }

    Vec::new()
}

fn load_languages_manifest_from_disk() -> Vec<LanguageManifestEntry> {
    let candidate_paths = [
        "content-packs/wordlists/languages/_list.json",
        "../content-packs/wordlists/languages/_list.json",
        "../../content-packs/wordlists/languages/_list.json",
    ];

    for candidate in &candidate_paths {
        if let Ok(content) = fs::read_to_string(candidate) {
            if is_blank_json(&content) {
                return Vec::new();
            }
            if let Ok(entries) = serde_json::from_str::<Vec<LanguageManifestEntry>>(&content) {
                return entries;
            }
        }
    }

    Vec::new()
}

fn content_list_languages_internal() -> AppResult<Vec<LanguageInfo>> {
    let disk_manifest = load_languages_manifest_from_disk();
    if disk_manifest.is_empty() {
        return Ok(CACHED_LANGUAGE_SUMMARIES.clone());
    }

    let summary_by_code: std::collections::HashMap<&str, &LanguageInfo> = CACHED_LANGUAGE_SUMMARIES
        .iter()
        .map(|item| (item.code.as_str(), item))
        .collect();
    let quotes_manifest = load_quotes_manifest_from_disk();

    let languages = disk_manifest
        .into_iter()
        .map(|entry| {
            let cached = summary_by_code.get(entry.code.as_str());
            let has_wordlist = !entry.variants.is_empty()
                || cached.is_some_and(|item| item.wordlist_available);
            let has_quotes = quotes_manifest.iter().any(|q| {
                q.code.eq_ignore_ascii_case(&entry.code)
                    || q.aliases
                        .iter()
                        .any(|a| a.eq_ignore_ascii_case(&entry.code))
            }) || cached.is_some_and(|item| item.quotes_available);
            LanguageInfo {
                code: entry.code,
                name: entry.name,
                wordlist_available: has_wordlist,
                quotes_available: has_quotes,
            }
        })
        .collect();

    Ok(languages)
}

#[tauri::command]
pub async fn content_list_languages() -> AppResult<Vec<LanguageInfo>> {
    tauri::async_runtime::spawn_blocking(content_list_languages_internal)
        .await
        .map_err(|e| AppError::Internal(format!("Task join error: {}", e)))?
}

#[tauri::command]
pub async fn content_get_wordlist(
    language: String,
    tier: Option<String>,
) -> AppResult<Vec<String>> {
    tauri::async_runtime::spawn_blocking(move || content_get_wordlist_internal(language, tier))
        .await
        .map_err(|e| AppError::Internal(format!("Task join error: {}", e)))?
}

fn content_get_wordlist_internal(language: String, tier: Option<String>) -> AppResult<Vec<String>> {
    let normalized = language.trim().to_lowercase();
    let tier_norm = tier
        .as_deref()
        .map(|t| t.trim().to_lowercase())
        .filter(|t| !t.is_empty());
    let manifest = load_languages_manifest_from_disk();

    let mut resolved_folder: Option<String> = None;
    let mut resolved_filename: Option<String> = None;

    for lang in &manifest {
        if lang.code.to_lowercase() == normalized {
            resolved_folder = Some(lang.code.clone());
            if let Some(ref t) = tier_norm
                && let Some(v) = lang.variants.iter().find(|v| {
                    v.id.to_lowercase() == *t
                        || v.id.to_lowercase() == format!("{}_{}", normalized, t)
                        || v.name.to_lowercase() == *t
                })
            {
                resolved_filename = Some(v.file.clone());
            }
            if resolved_filename.is_none() {
                if let Some(v) = lang.variants.iter().find(|v| v.id == lang.default) {
                    resolved_filename = Some(v.file.clone());
                } else if let Some(first) = lang.variants.first() {
                    resolved_filename = Some(first.file.clone());
                }
            }
            break;
        }

        for v in &lang.variants {
            if v.id.to_lowercase() == normalized {
                resolved_folder = Some(lang.code.clone());
                resolved_filename = Some(v.file.clone());
                break;
            }
        }
        if resolved_filename.is_some() {
            break;
        }
    }

    if let (Some(folder), Some(file)) = (resolved_folder, resolved_filename) {
        let candidate_paths = [
            format!("content-packs/wordlists/languages/{}/{}", folder, file),
            format!("../content-packs/wordlists/languages/{}/{}", folder, file),
            format!("../../content-packs/wordlists/languages/{}/{}", folder, file),
        ];

        for p in &candidate_paths {
            if let Ok(content) = fs::read_to_string(p)
                && !is_blank_json(&content)
                && let Ok(pack) = serde_json::from_str::<WordlistPack>(&content)
            {
                let words = decode_wordlist_pack(&pack, true);
                if !words.is_empty() {
                    return Ok(words);
                }
            }
        }
    }

    // In packaged release builds, wordlists are served directly from the single copy in `dist/`.
    Ok(vec![])
}

#[tauri::command]
pub async fn content_get_quotes(
    language: String,
    length: Option<String>,
) -> AppResult<Vec<QuoteItem>> {
    tauri::async_runtime::spawn_blocking(move || content_get_quotes_internal(language, length))
        .await
        .map_err(|e| AppError::Internal(format!("Task join error: {}", e)))?
}

fn content_get_quotes_internal(language: String, length: Option<String>) -> AppResult<Vec<QuoteItem>> {
    let quotes = get_quotes_for_lang(&language);

    let items = if let Some(filter) = length {
        if filter.is_empty() || filter == "all" {
            quotes
        } else {
            quotes
                .into_iter()
                .filter(|q| match filter.as_str() {
                    "short" => q.length <= 100,
                    "medium" => q.length > 100 && q.length <= 250,
                    "long" => q.length > 250 && q.length <= 600,
                    "thicc" => q.length > 600,
                    _ => true,
                })
                .collect()
        }
    } else {
        quotes
    };

    Ok(items)
}
