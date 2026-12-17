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
use std::collections::HashSet;
use std::env;
use std::fs;
use std::path::Path;

mod content_pack_codec {
    include!("src/content_pack_codec.rs");
}
use content_pack_codec::*;

#[derive(Debug, Deserialize)]
struct BuildVariantDef {
    id: String,
}

#[derive(Debug, Deserialize)]
struct BuildLanguageManifestEntry {
    code: String,
    name: String,
    #[serde(default)]
    variants: Vec<BuildVariantDef>,
}

#[derive(Debug, Serialize)]
struct BuildLanguageInfo {
    code: String,
    name: String,
    wordlist_available: bool,
    quotes_available: bool,
}

fn collect_non_empty_wordlist_ids(languages_dir: &Path) -> HashSet<String> {
    let mut available_ids = HashSet::new();
    let mut files = Vec::new();
    collect_json_files(languages_dir, &mut files);

    for file in files {
        if file.file_name().and_then(|s| s.to_str()) == Some("_list.json") {
            continue;
        }
        if let Some(content) = read_non_empty_json(&file)
            && let Ok(pack) = serde_json::from_str::<WordlistPack>(&content)
            && let Some(ref pack_id) = pack.id
            && !decode_wordlist_pack(&pack, false).is_empty()
        {
            available_ids.insert(pack_id.clone());
        }
    }

    available_ids
}

fn main() {
    println!("cargo:rerun-if-changed=../content-packs/quotes");
    println!("cargo:rerun-if-changed=../content-packs/tech");
    println!("cargo:rerun-if-changed=../content-packs/wordlists");

    let out_dir = env::var("OUT_DIR").unwrap();

    // Precompute tiny single-source language capability manifest (~1-2 KiB) instead of
    // duplicating full wordlists & quotes JSON payloads already embedded in frontend `dist/`.
    let base_quotes_dir = Path::new("../content-packs/quotes");
    let quotes_manifest_path = base_quotes_dir.join("_list.json");
    let quotes_manifest_content = if quotes_manifest_path.exists() {
        read_non_empty_json(&quotes_manifest_path).unwrap_or_else(|| "[]".to_string())
    } else {
        "[]".to_string()
    };
    let quote_entries: Vec<QuoteManifestEntry> =
        serde_json::from_str(&quotes_manifest_content).unwrap_or_default();

    let mut non_empty_quote_codes = HashSet::new();
    for entry in &quote_entries {
        let canonical_key = entry.code.to_lowercase();
        let lang_dir = base_quotes_dir.join(&entry.folder);
        if !parse_quotes_from_dir(&lang_dir, &canonical_key, entry.file.as_deref()).is_empty() {
            non_empty_quote_codes.insert(canonical_key);
            for alias in &entry.aliases {
                non_empty_quote_codes.insert(alias.to_lowercase());
            }
        }
    }

    let languages_dir = Path::new("../content-packs/wordlists/languages");
    let manifest_path = languages_dir.join("_list.json");
    let manifest_content = if manifest_path.exists() {
        read_non_empty_json(&manifest_path).unwrap_or_else(|| "[]".to_string())
    } else {
        "[]".to_string()
    };
    let lang_entries: Vec<BuildLanguageManifestEntry> =
        serde_json::from_str(&manifest_content).unwrap_or_default();
    let available_wordlists = collect_non_empty_wordlist_ids(languages_dir);

    let summary: Vec<BuildLanguageInfo> = lang_entries
        .into_iter()
        .map(|entry| {
            let wordlist_available = !entry.variants.is_empty()
                && entry.variants.iter().any(|v| available_wordlists.contains(&v.id));
            let quotes_available = non_empty_quote_codes.contains(&entry.code.to_lowercase());
            BuildLanguageInfo {
                code: entry.code,
                name: entry.name,
                wordlist_available,
                quotes_available,
            }
        })
        .collect();

    let summary_json = serde_json::to_string(&summary).unwrap();
    fs::write(
        Path::new(&out_dir).join("languages_summary.json"),
        summary_json,
    )
    .unwrap();

    tauri_build::build()
}
