#!/usr/bin/env bash
# Typing FreeX — Offline Typing Test Engine
# Copyright (C) 2026 Typing FreeX Contributors
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, version 3 of the License.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.
#
# Single Source of Truth version synchronization script.
# Reads version from package.json and synchronizes it atomically to:
#   - src-tauri/tauri.conf.json
#   - src-tauri/Cargo.toml
#   - src-tauri/Cargo.lock (typing_freex)
#   - flatpak/com.typing_freex.app.metainfo.xml
#
# Usage:
#   scripts/sync-version.sh                  Sync package.json -> tauri.conf.json & Cargo.toml
#   scripts/sync-version.sh --check          Verify all five files have identical valid SemVer
#   scripts/sync-version.sh --print          Print current SemVer from package.json (e.g. 0.1.0)
#   scripts/sync-version.sh --tag            Print canonical Git tag from package.json (e.g. v0.1.0)
#   scripts/sync-version.sh --bump major|minor|patch
#                                            Increment version in package.json and sync all files
#   scripts/sync-version.sh --set X.Y.Z      Set exact SemVer in package.json and sync all files

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

PKG_JSON="${ROOT_DIR}/package.json"
TAURI_CONF="${ROOT_DIR}/src-tauri/tauri.conf.json"
CARGO_TOML="${ROOT_DIR}/src-tauri/Cargo.toml"
CARGO_LOCK="${ROOT_DIR}/src-tauri/Cargo.lock"
METAINFO_XML="${ROOT_DIR}/flatpak/com.typing_freex.app.metainfo.xml"

SEMVER_REGEX='^[0-9]+\.[0-9]+\.[0-9]+$'

usage() {
  cat <<'EOF'
Usage: scripts/sync-version.sh [OPTION]

Single source of truth version manager (package.json -> tauri.conf.json & Cargo.toml).

Options:
  (no args)              Sync version from package.json to all managed manifest files
  --check                Validate that all five files match and use valid SemVer (MAJOR.MINOR.PATCH)
  --print                Print current valid SemVer version from package.json (e.g. 0.1.0)
  --tag                  Print canonical Git release tag from package.json (e.g. v0.1.0)
  --bump <part>          Increment version (major | minor | patch) and sync all files
  --set <X.Y.Z>          Set explicit SemVer version and sync all files
  -h, --help             Show this help message
EOF
}

validate_semver() {
  local ver="$1"
  if [[ ! "$ver" =~ $SEMVER_REGEX ]]; then
    echo "ERROR: Invalid SemVer format '${ver}'. Expected MAJOR.MINOR.PATCH (e.g. 0.2.0)." >&2
    exit 1
  fi
}

require_files() {
  local f
  for f in "$PKG_JSON" "$TAURI_CONF" "$CARGO_TOML"; do
    if [[ ! -f "$f" ]]; then
      echo "ERROR: Required file not found: $f" >&2
      exit 1
    fi
  done
}

read_json_version() {
  local file="$1"
  node -e '
    const fs = require("fs");
    const data = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
    if (typeof data.version !== "string") {
      console.error("Missing string version field in " + process.argv[1]);
      process.exit(1);
    }
    process.stdout.write(data.version);
  ' "$file"
}

read_cargo_version() {
  local file="$1"
  node -e '
    const fs = require("fs");
    const content = fs.readFileSync(process.argv[1], "utf8");
    const pkgBlock = content.match(/\[package\][\s\S]*?(?=\n\[|$)/);
    if (!pkgBlock) {
      console.error("Missing [package] section in " + process.argv[1]);
      process.exit(1);
    }
    const m = pkgBlock[0].match(/^version\s*=\s*"([^"]+)"/m);
    if (!m) {
      console.error("Missing version in [package] section of " + process.argv[1]);
      process.exit(1);
    }
    process.stdout.write(m[1]);
  ' "$file"
}

write_json_version() {
  local file="$1"
  local new_ver="$2"
  node -e '
    const fs = require("fs");
    const file = process.argv[1];
    const newVer = process.argv[2];
    const original = fs.readFileSync(file, "utf8");
    const updated = original.replace(
      /("version"\s*:\s*)"[^"]+"/,
      `$1"${newVer}"`
    );
    if (updated === original && !original.includes(`"${newVer}"`)) {
      console.error("Failed to update version in " + file);
      process.exit(1);
    }
    const tmp = file + ".tmp." + process.pid;
    fs.writeFileSync(tmp, updated, "utf8");
    fs.renameSync(tmp, file);
  ' "$file" "$new_ver"
}

read_metainfo_version() {
  local file="$1"
  node -e '
    const fs = require("fs");
    const content = fs.readFileSync(process.argv[1], "utf8");
    const m = content.match(/<release\s+version="([^"]+)"/);
    if (!m) {
      console.error("Missing <release version=...> in " + process.argv[1]);
      process.exit(1);
    }
    process.stdout.write(m[1]);
  ' "$file"
}

write_metainfo_version() {
  local file="$1"
  local new_ver="$2"
  node -e '
    const fs = require("fs");
    const file = process.argv[1];
    const newVer = process.argv[2];
    const original = fs.readFileSync(file, "utf8");
    let replaced = false;
    const updated = original.replace(
      /(<release\s+version=")[0-9]+\.[0-9]+\.[0-9]+(")/,
      (_, prefix, suffix) => {
        replaced = true;
        return `${prefix}${newVer}${suffix}`;
      }
    );
    if (!replaced && !original.includes(`<release version="${newVer}"`)) {
      console.error("Failed to update <release version=...> in " + file);
      process.exit(1);
    }
    const tmp = file + ".tmp." + process.pid;
    fs.writeFileSync(tmp, updated, "utf8");
    fs.renameSync(tmp, file);
  ' "$file" "$new_ver"
}

write_cargo_version() {
  local file="$1"
  local new_ver="$2"
  node -e '
    const fs = require("fs");
    const file = process.argv[1];
    const newVer = process.argv[2];
    const original = fs.readFileSync(file, "utf8");
    let replaced = false;
    const updated = original.replace(
      /(\[package\][\s\S]*?^version\s*=\s*)"[^"]+"/m,
      (_, prefix) => {
        replaced = true;
        return `${prefix}"${newVer}"`;
      }
    );
    if (!replaced) {
      console.error("Failed to update [package] version in " + file);
      process.exit(1);
    }
    const tmp = file + ".tmp." + process.pid;
    fs.writeFileSync(tmp, updated, "utf8");
    fs.renameSync(tmp, file);
  ' "$file" "$new_ver"
}

read_cargo_lock_version() {
  local file="$1"
  node -e '
    const fs = require("fs");
    const content = fs.readFileSync(process.argv[1], "utf8");
    const m = content.match(/\[\[package\]\]\r?\nname = "typing_freex"\r?\nversion = "([^"]+)"/);
    if (!m) {
      console.error("Missing [[package]] typing_freex version in " + process.argv[1]);
      process.exit(1);
    }
    process.stdout.write(m[1]);
  ' "$file"
}

write_cargo_lock_version() {
  local file="$1"
  local new_ver="$2"
  node -e '
    const fs = require("fs");
    const file = process.argv[1];
    const newVer = process.argv[2];
    const original = fs.readFileSync(file, "utf8");
    let replaced = false;
    const updated = original.replace(
      /(\[\[package\]\]\r?\nname = "typing_freex"\r?\nversion = )"[^"]+"/,
      (_, prefix) => {
        replaced = true;
        return `${prefix}"${newVer}"`;
      }
    );
    if (!replaced) {
      console.error("Failed to update typing_freex version in " + file);
      process.exit(1);
    }
    const tmp = file + ".tmp." + process.pid;
    fs.writeFileSync(tmp, updated, "utf8");
    fs.renameSync(tmp, file);
  ' "$file" "$new_ver"
}

bump_semver() {
  local current="$1"
  local part="$2"
  local major minor patch
  IFS='.' read -r major minor patch <<< "$current"
  case "$part" in
    major)
      echo "$((major + 1)).0.0"
      ;;
    minor)
      echo "${major}.$((minor + 1)).0"
      ;;
    patch)
      echo "${major}.${minor}.$((patch + 1))"
      ;;
    *)
      echo "ERROR: Invalid bump target '${part}'. Use major, minor, or patch." >&2
      exit 1
      ;;
  esac
}

require_files

MODE="sync"
ARG_VALUE=""

case "${1:-}" in
  "")
    MODE="sync"
    ;;
  --check)
    MODE="check"
    ;;
  --print)
    MODE="print"
    ;;
  --tag)
    MODE="tag"
    ;;
  --bump)
    MODE="bump"
    ARG_VALUE="${2:-}"
    if [[ -z "$ARG_VALUE" ]]; then
      echo "ERROR: --bump requires an argument (major | minor | patch)." >&2
      exit 1
    fi
    ;;
  --set)
    MODE="set"
    ARG_VALUE="${2:-}"
    if [[ -z "$ARG_VALUE" ]]; then
      echo "ERROR: --set requires a SemVer argument (e.g. 0.2.0)." >&2
      exit 1
    fi
    ;;
  -h|--help)
    usage
    exit 0
    ;;
  *)
    echo "ERROR: Unknown option '${1}'." >&2
    usage >&2
    exit 1
    ;;
esac

PKG_VER="$(read_json_version "$PKG_JSON")"
TAURI_VER="$(read_json_version "$TAURI_CONF")"
CARGO_VER="$(read_cargo_version "$CARGO_TOML")"

if [[ "$MODE" == "print" ]]; then
  validate_semver "$PKG_VER"
  printf '%s\n' "$PKG_VER"
  exit 0
fi

if [[ "$MODE" == "tag" ]]; then
  validate_semver "$PKG_VER"
  printf 'v%s\n' "$PKG_VER"
  exit 0
fi

if [[ "$MODE" == "check" ]]; then
  validate_semver "$PKG_VER"
  validate_semver "$TAURI_VER"
  validate_semver "$CARGO_VER"

  CARGO_LOCK_VER=""
  if [[ -f "$CARGO_LOCK" ]]; then
    CARGO_LOCK_VER="$(read_cargo_lock_version "$CARGO_LOCK")"
    validate_semver "$CARGO_LOCK_VER"
  fi

  METAINFO_VER=""
  if [[ -f "$METAINFO_XML" ]]; then
    METAINFO_VER="$(read_metainfo_version "$METAINFO_XML")"
    validate_semver "$METAINFO_VER"
  fi

  if [[ "$PKG_VER" != "$TAURI_VER" || "$PKG_VER" != "$CARGO_VER" || ( -n "$CARGO_LOCK_VER" && "$PKG_VER" != "$CARGO_LOCK_VER" ) || ( -n "$METAINFO_VER" && "$PKG_VER" != "$METAINFO_VER" ) ]]; then
    echo "ERROR: Version mismatch detected!" >&2
    echo "  package.json          : ${PKG_VER}" >&2
    echo "  src-tauri/tauri.conf  : ${TAURI_VER}" >&2
    echo "  src-tauri/Cargo.toml  : ${CARGO_VER}" >&2
    if [[ -n "$CARGO_LOCK_VER" ]]; then
      echo "  src-tauri/Cargo.lock  : ${CARGO_LOCK_VER}" >&2
    fi
    if [[ -n "$METAINFO_VER" ]]; then
      echo "  flatpak metainfo.xml  : ${METAINFO_VER}" >&2
    fi
    echo "Run 'pnpm run sync:version' to synchronize all files from package.json." >&2
    exit 1
  fi

  echo "OK: Version consistent across all manifests (${PKG_VER})."
  exit 0
fi

TARGET_VER="$PKG_VER"
if [[ "$MODE" == "bump" ]]; then
  validate_semver "$PKG_VER"
  TARGET_VER="$(bump_semver "$PKG_VER" "$ARG_VALUE")"
elif [[ "$MODE" == "set" ]]; then
  TARGET_VER="$ARG_VALUE"
fi

validate_semver "$TARGET_VER"

write_json_version "$PKG_JSON" "$TARGET_VER"
write_json_version "$TAURI_CONF" "$TARGET_VER"
write_cargo_version "$CARGO_TOML" "$TARGET_VER"
if [[ -f "$CARGO_LOCK" ]]; then
  write_cargo_lock_version "$CARGO_LOCK" "$TARGET_VER"
fi
if [[ -f "$METAINFO_XML" ]]; then
  write_metainfo_version "$METAINFO_XML" "$TARGET_VER"
fi

echo "Synchronized Typing FreeX version -> ${TARGET_VER}:"
echo "  - package.json"
echo "  - src-tauri/tauri.conf.json"
echo "  - src-tauri/Cargo.toml"
if [[ -f "$CARGO_LOCK" ]]; then
  echo "  - src-tauri/Cargo.lock"
fi
if [[ -f "$METAINFO_XML" ]]; then
  echo "  - flatpak/com.typing_freex.app.metainfo.xml"
fi
echo "Note: Update CHANGELOG.md if preparing a new release."
