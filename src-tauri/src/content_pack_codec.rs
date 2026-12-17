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
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QuoteItem {
    pub id: String,
    pub text: String,
    pub source: String,
    pub length: usize,
}

#[derive(Debug, Deserialize, Serialize)]
pub struct RawQuote {
    pub text: String,
    pub source: String,
    #[serde(default)]
    pub id: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(untagged)]
pub enum QuoteFileContent {
    Array(Vec<RawQuote>),
    Object { items: Vec<RawQuote> },
}

#[derive(Debug, Deserialize, Serialize, Clone)]
pub struct QuoteManifestEntry {
    pub code: String,
    pub folder: String,
    pub name: String,
    #[serde(rename = "nativeName", default)]
    pub native_name: String,
    #[serde(default)]
    pub flag: String,
    #[serde(default)]
    pub aliases: Vec<String>,
    #[serde(default)]
    pub file: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct WordlistPack {
    #[serde(default)]
    pub id: Option<String>,
    #[serde(default)]
    pub items: Option<Vec<String>>,
    #[serde(default)]
    pub packed: Option<String>,
}

/// Returns `true` when JSON text is empty, whitespace-only, or UTF-8 BOM-only.
pub fn is_blank_json(content: &str) -> bool {
    content.trim_start_matches('\u{feff}').trim().is_empty()
}

/// Reads a JSON file and returns `None` when unreadable or blank/BOM-only.
pub fn read_non_empty_json(path: &Path) -> Option<String> {
    let content = fs::read_to_string(path).ok()?;
    if is_blank_json(&content) {
        None
    } else {
        Some(content)
    }
}

/// Recursively collects `.json` files in deterministic sorted path order.
pub fn collect_json_files(dir: &Path, files: &mut Vec<PathBuf>) {
    if let Ok(entries) = fs::read_dir(dir) {
        let mut sorted_entries: Vec<_> = entries.flatten().collect();
        sorted_entries.sort_by_key(|e| e.path());
        for entry in sorted_entries {
            let path = entry.path();
            if path.is_dir() {
                collect_json_files(&path, files);
            } else if path.extension().and_then(|s| s.to_str()) == Some("json") {
                files.push(path);
            }
        }
    }
}

/// Canonical pack store shared between `build.rs` and `commands/content.rs`
/// so alias keys resolve without duplicating pack payloads in `.rdata`.
#[derive(Debug, Serialize, Deserialize)]
#[cfg_attr(not(test), allow(dead_code))]
pub struct CanonicalPackBundle<T> {
    pub packs: HashMap<String, Vec<T>>,
    pub aliases: HashMap<String, String>,
}

impl<T> Default for CanonicalPackBundle<T> {
    fn default() -> Self {
        Self {
            packs: HashMap::new(),
            aliases: HashMap::new(),
        }
    }
}

impl<T> CanonicalPackBundle<T> {
    #[allow(dead_code)]
    pub fn get(&self, key: &str) -> Option<&Vec<T>> {
        let canonical = self.aliases.get(key).map(String::as_str).unwrap_or(key);
        self.packs.get(canonical)
    }
}

#[cfg_attr(not(test), allow(dead_code))]
pub type CanonicalQuotesBundle = CanonicalPackBundle<QuoteItem>;
#[cfg_attr(not(test), allow(dead_code))]
pub type CanonicalWordlistsBundle = CanonicalPackBundle<String>;

/// Decodes words from either newline-delimited `packed` text or an `items` array.
pub fn decode_wordlist_pack(pack: &WordlistPack, trim_items: bool) -> Vec<String> {
    if let Some(ref packed) = pack.packed {
        packed
            .lines()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(ToOwned::to_owned)
            .collect()
    } else if let Some(ref items) = pack.items {
        if trim_items {
            items
                .iter()
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect()
        } else {
            items.clone()
        }
    } else {
        Vec::new()
    }
}

/// Parses quotes from all `.json` files inside `dir` (or matching `specific_file`).
pub fn parse_quotes_from_dir(
    dir: &Path,
    lang_code: &str,
    specific_file: Option<&str>,
) -> Vec<QuoteItem> {
    let mut files = Vec::new();
    collect_json_files(dir, &mut files);
    files.sort();

    let mut quotes = Vec::new();
    for file in files {
        if let Some(target) = specific_file
            && file.file_name().and_then(|s| s.to_str()) != Some(target)
        {
            continue;
        }
        if let Some(content) = read_non_empty_json(&file) {
            let items: Vec<RawQuote> = match serde_json::from_str::<QuoteFileContent>(&content) {
                Ok(QuoteFileContent::Array(arr)) => arr,
                Ok(QuoteFileContent::Object { items }) => items,
                Err(_) => continue,
            };

            for item in items {
                let text = item.text.trim().to_string();
                let source = item.source.trim().to_string();
                if text.is_empty() || source.is_empty() {
                    continue;
                }
                let length = text.chars().count();
                let id = item
                    .id
                    .unwrap_or_else(|| format!("{}-{}", lang_code, quotes.len()));
                quotes.push(QuoteItem {
                    id,
                    text,
                    source,
                    length,
                });
            }
        }
    }
    quotes
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn blank_json_handles_bom_and_whitespace() {
        assert!(is_blank_json(""));
        assert!(is_blank_json(" \n\t "));
        assert!(is_blank_json("\u{feff}  \r\n"));
        assert!(!is_blank_json("{}"));
    }

    #[test]
    fn decode_wordlist_pack_handles_packed_and_items() {
        let packed = WordlistPack {
            id: Some("en".into()),
            items: None,
            packed: Some(" alpha \n\n beta \n".into()),
        };
        assert_eq!(decode_wordlist_pack(&packed, true), vec!["alpha", "beta"]);

        let items = WordlistPack {
            id: None,
            items: Some(vec!["  one ".into(), "".into(), "two".into()]),
            packed: None,
        };
        assert_eq!(decode_wordlist_pack(&items, true), vec!["one", "two"]);
        assert_eq!(decode_wordlist_pack(&items, false), vec!["  one ", "", "two"]);
    }

    #[test]
    fn canonical_pack_bundle_resolves_canonical_and_alias_keys() {
        let mut bundle = CanonicalWordlistsBundle::default();
        bundle.packs.insert("english_1k".into(), vec!["hello".into(), "world".into()]);
        bundle.aliases.insert("en".into(), "english_1k".into());

        assert_eq!(
            bundle.get("english_1k").map(Vec::as_slice),
            Some(&["hello".to_string(), "world".to_string()][..])
        );
        assert_eq!(
            bundle.get("en").map(Vec::as_slice),
            Some(&["hello".to_string(), "world".to_string()][..])
        );
        assert!(bundle.get("missing").is_none());
    }
}
