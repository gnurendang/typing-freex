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

use std::env;
use std::fs;
use std::path::Path;

mod content_pack_codec {
    include!("src/content_pack_codec.rs");
}
use content_pack_codec::*;

fn build_wordlists_bundle(languages_dir: &Path) -> CanonicalWordlistsBundle {
    let mut bundle = CanonicalWordlistsBundle::default();
    let mut files = Vec::new();
    collect_json_files(languages_dir, &mut files);

    for file in files {
        if file.file_name().and_then(|s| s.to_str()) == Some("_list.json") {
            continue;
        }
        if let Some(content) = read_non_empty_json(&file)
            && let Ok(pack) = serde_json::from_str::<WordlistPack>(&content)
            && let Some(ref pack_id) = pack.id
        {
            let words = decode_wordlist_pack(&pack, false);
            if !words.is_empty() {
                bundle.packs.insert(pack_id.clone(), words);
            }
        }
    }

    // Map legacy short codes without duplicating word arrays
    if bundle.packs.contains_key("english_1k") {
        bundle.aliases.insert("en".to_string(), "english_1k".to_string());
    }
    if bundle.packs.contains_key("indonesian_1k") {
        bundle.aliases.insert("id".to_string(), "indonesian_1k".to_string());
    }

    bundle
}

fn main() {
    println!("cargo:rerun-if-changed=../content-packs/quotes");
    println!("cargo:rerun-if-changed=../content-packs/wordlists");

    let out_dir = env::var("OUT_DIR").unwrap();

    // 1. Quotes bundles driven by _list.json
    let base_quotes_dir = Path::new("../content-packs/quotes");
    let quotes_manifest_path = base_quotes_dir.join("_list.json");

    let quotes_manifest_content = if quotes_manifest_path.exists() {
        read_non_empty_json(&quotes_manifest_path).unwrap_or_else(|| "[]".to_string())
    } else {
        "[]".to_string()
    };
    fs::write(
        Path::new(&out_dir).join("quotes_manifest.json"),
        &quotes_manifest_content,
    )
    .unwrap();

    let manifest_entries: Vec<QuoteManifestEntry> =
        serde_json::from_str(&quotes_manifest_content).unwrap_or_default();

    let mut quotes_bundle = CanonicalQuotesBundle::default();

    for entry in &manifest_entries {
        let canonical_key = entry.code.to_lowercase();
        let lang_dir = base_quotes_dir.join(&entry.folder);
        let quotes = parse_quotes_from_dir(
            &lang_dir,
            &canonical_key,
            entry.file.as_deref(),
        );
        if quotes.is_empty() {
            continue;
        }

        // Store canonical pack once and index folder/aliases via lightweight lookup map
        quotes_bundle.packs.insert(canonical_key.clone(), quotes);
        if entry.file.is_none() {
            let folder_key = entry.folder.to_lowercase();
            if folder_key != canonical_key {
                quotes_bundle.aliases.insert(folder_key, canonical_key.clone());
            }
        }

        for alias in &entry.aliases {
            let alias_key = alias.to_lowercase();
            if alias_key != canonical_key {
                quotes_bundle.aliases.insert(alias_key, canonical_key.clone());
            }
        }
    }

    let quotes_bundle_json = serde_json::to_string(&quotes_bundle).unwrap();
    fs::write(
        Path::new(&out_dir).join("quotes_bundle.json"),
        quotes_bundle_json,
    )
    .unwrap();

    // 2. Languages manifest & wordlists bundle
    let languages_dir = Path::new("../content-packs/wordlists/languages");
    let manifest_path = languages_dir.join("_list.json");

    let manifest_content = if manifest_path.exists() {
        read_non_empty_json(&manifest_path).unwrap_or_else(|| "[]".to_string())
    } else {
        "[]".to_string()
    };
    fs::write(
        Path::new(&out_dir).join("languages_manifest.json"),
        manifest_content,
    )
    .unwrap();

    let wordlists_map = build_wordlists_bundle(languages_dir);
    let wordlists_json = serde_json::to_string(&wordlists_map).unwrap();
    fs::write(
        Path::new(&out_dir).join("wordlists_bundle.json"),
        wordlists_json,
    )
    .unwrap();

    tauri_build::build()
}
