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
    decode_wordlist_pack, is_blank_json, parse_quotes_from_dir, CanonicalQuotesBundle,
    CanonicalWordlistsBundle, QuoteItem, QuoteManifestEntry, WordlistPack,
};
use crate::error::{AppError, AppResult};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;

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

const LANGUAGES_MANIFEST_BUNDLE: &str = include_str!(concat!(env!("OUT_DIR"), "/languages_manifest.json"));
const WORDLISTS_BUNDLE: &str = include_str!(concat!(env!("OUT_DIR"), "/wordlists_bundle.json"));
const QUOTES_MANIFEST_BUNDLE: &str = include_str!(concat!(env!("OUT_DIR"), "/quotes_manifest.json"));
const QUOTES_BUNDLE: &str = include_str!(concat!(env!("OUT_DIR"), "/quotes_bundle.json"));

static CACHED_LANGUAGES_MANIFEST: once_cell::sync::Lazy<Vec<LanguageManifestEntry>> =
    once_cell::sync::Lazy::new(|| {
        serde_json::from_str(LANGUAGES_MANIFEST_BUNDLE).unwrap_or_default()
    });

static CACHED_QUOTES_MANIFEST: once_cell::sync::Lazy<Vec<QuoteManifestEntry>> =
    once_cell::sync::Lazy::new(|| {
        serde_json::from_str(QUOTES_MANIFEST_BUNDLE).unwrap_or_default()
    });

static CACHED_WORDLISTS_BUNDLE: once_cell::sync::Lazy<CanonicalWordlistsBundle> =
    once_cell::sync::Lazy::new(|| serde_json::from_str(WORDLISTS_BUNDLE).unwrap_or_default());

static CACHED_QUOTES_BUNDLE: once_cell::sync::Lazy<CanonicalQuotesBundle> =
    once_cell::sync::Lazy::new(|| serde_json::from_str(QUOTES_BUNDLE).unwrap_or_default());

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

fn load_quotes_manifest() -> Vec<QuoteManifestEntry> {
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

    CACHED_QUOTES_MANIFEST.clone()
}

fn get_quotes_for_lang(language: &str) -> Vec<QuoteItem> {
    let normalized = language.trim().to_lowercase();
    let manifest = load_quotes_manifest();

    // 1. Find entry matching code, folder, or aliases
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

    // 2. Try loading directly from disk if resolved
    if let Some(folder) = resolved_folder {
        let candidate_paths = [
            format!("content-packs/quotes/{}", folder),
            format!("../content-packs/quotes/{}", folder),
            format!("../../content-packs/quotes/{}", folder),
        ];

        for candidate in &candidate_paths {
            let p = Path::new(candidate);
            if let Some(quotes) = load_quotes_from_dir(p, resolved_code.as_deref().unwrap_or("quote"), resolved_file.as_deref()) {
                return quotes;
            }
        }
    }

    // 3. Fallback to cached embedded quotes bundle map
    let bundle_map = &*CACHED_QUOTES_BUNDLE;

    if let Some(quotes) = bundle_map.get(&normalized) {
        return quotes.clone();
    }
    if let Some(ref code) = resolved_code
        && let Some(quotes) = bundle_map.get(&code.to_lowercase())
    {
        return quotes.clone();
    }

    if let Some(quotes) = bundle_map.get("english") {
        return quotes.clone();
    }

    Vec::new()
}

fn load_languages_manifest() -> Vec<LanguageManifestEntry> {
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

    CACHED_LANGUAGES_MANIFEST.clone()
}

fn content_list_languages_internal() -> AppResult<Vec<LanguageInfo>> {
    let manifest = load_languages_manifest();
    let quotes_manifest = load_quotes_manifest();
    let wordlists_bundle = &*CACHED_WORDLISTS_BUNDLE;
    let quotes_bundle = &*CACHED_QUOTES_BUNDLE;

    let languages = manifest
        .into_iter()
        .map(|entry| {
            let has_wordlist = !entry.variants.is_empty()
                && entry.variants.iter().any(|v| {
                    wordlists_bundle
                        .get(&v.id)
                        .is_some_and(|words| !words.is_empty())
                });
            let has_quotes = quotes_manifest.iter().any(|q| {
                (q.code.eq_ignore_ascii_case(&entry.code)
                    || q.aliases
                        .iter()
                        .any(|a| a.eq_ignore_ascii_case(&entry.code)))
                    && quotes_bundle
                        .get(&q.code.to_lowercase())
                        .is_some_and(|items| !items.is_empty())
            });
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
    let manifest = load_languages_manifest();

    // 1. Resolve target file from manifest (respecting optional tier variant)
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

    // 2. Try loading directly from disk if resolved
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

    // 3. Fallback to cached embedded bundle map
    let bundle_map = &*CACHED_WORDLISTS_BUNDLE;

    if let Some(ref t) = tier_norm
        && let Some(words) = bundle_map
            .get(t)
            .or_else(|| bundle_map.get(&format!("{}_{}", normalized, t)))
    {
        return Ok(words.clone());
    }

    if let Some(words) = bundle_map.get(&normalized) {
        return Ok(words.clone());
    }

    // Legacy short-code aliases
    if normalized == "en"
        && let Some(words) = bundle_map.get("english_1k").or_else(|| bundle_map.get("english"))
    {
        return Ok(words.clone());
    }
    if normalized == "id"
        && let Some(words) = bundle_map.get("indonesian_1k").or_else(|| bundle_map.get("indonesian"))
    {
        return Ok(words.clone());
    }

    // Final fallback
    if let Some(words) = bundle_map.get("english_1k").or_else(|| bundle_map.get("english")) {
        return Ok(words.clone());
    }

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
