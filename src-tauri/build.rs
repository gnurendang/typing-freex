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
use std::env;
use std::fs;
use std::path::Path;

mod content_pack_codec {
    include!("src/content_pack_codec.rs");
}
use content_pack_codec::*;

fn build_wordlists_bundle(languages_dir: &Path) -> HashMap<String, Vec<String>> {
    let mut map = HashMap::new();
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
                map.insert(pack_id.clone(), words);
            }
        }
    }

    // Insert legacy aliases for backwards compatibility
    if let Some(en_words) = map.get("english_1k").cloned() {
        map.insert("en".to_string(), en_words);
    }
    if let Some(id_words) = map.get("indonesian_1k").cloned() {
        map.insert("id".to_string(), id_words);
    }

    map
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

    let mut quotes_bundle_map: HashMap<String, Vec<QuoteItem>> = HashMap::new();

    for entry in &manifest_entries {
        let lang_dir = base_quotes_dir.join(&entry.folder);
        let quotes = parse_quotes_from_dir(
            &lang_dir,
            &entry.code.to_lowercase(),
            entry.file.as_deref(),
        );
        if quotes.is_empty() {
            continue;
        }

        // Index by code
        quotes_bundle_map.insert(entry.code.to_lowercase(), quotes.clone());
        if entry.file.is_none() {
            quotes_bundle_map.insert(entry.folder.to_lowercase(), quotes.clone());
        }

        for alias in &entry.aliases {
            quotes_bundle_map.insert(alias.to_lowercase(), quotes.clone());
        }

        // Backward compatibility individual files
        if entry.code == "english" {
            let en_json = serde_json::to_string(&quotes).unwrap();
            fs::write(Path::new(&out_dir).join("en_quotes_bundle.json"), en_json).unwrap();
        } else if entry.code == "indonesian" {
            let id_json = serde_json::to_string(&quotes).unwrap();
            fs::write(Path::new(&out_dir).join("id_quotes_bundle.json"), id_json).unwrap();
        }
    }

    let quotes_bundle_json = serde_json::to_string(&quotes_bundle_map).unwrap();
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
