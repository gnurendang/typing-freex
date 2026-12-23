#!/usr/bin/env bash
# Typing FreeX — Offline Typing Test Engine
# Copyright (C) 2026 Typing FreeX Contributors
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.
#
# Isolated Flatpak preflight & AppStream metadata verifier (UNIX single-responsibility module).
# Runs fail-fast in <1s BEFORE expensive Rust compilation, inside build-flatpak.sh,
# and under --metadata-only in scripts/ci/run-quality-gate.sh (--stage meta).
#
# Usage:
#   scripts/ci/verify-flatpak-preflight.sh [--all|--metadata-only|--tools-only]
#     [--flatpak-dir <dir>] [--icons-dir <dir>] [--package-json <file>]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"

MODE="all"
FLATPAK_DIR="${ROOT_DIR}/flatpak"
ICONS_DIR="${ROOT_DIR}/src-tauri/icons"
PACKAGE_JSON="${ROOT_DIR}/package.json"

usage() {
  cat <<'EOF'
Usage: scripts/ci/verify-flatpak-preflight.sh [OPTIONS]

Options:
  --all                 Verify both Flatpak metadata and host tools (default)
  --metadata-only       Verify manifest, AppStream metainfo, desktop entry, and icons only
  --tools-only          Verify flatpak, flatpak-builder, and elfutils (eu-strip, eu-elfcompress)
  --flatpak-dir <dir>   Override flatpak/ directory path
  --icons-dir <dir>     Override src-tauri/icons/ directory path
  --package-json <file> Override package.json path
  -h, --help            Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --all)
      MODE="all"
      shift
      ;;
    --metadata-only)
      MODE="metadata-only"
      shift
      ;;
    --tools-only)
      MODE="tools-only"
      shift
      ;;
    --flatpak-dir)
      FLATPAK_DIR="${2:-}"
      shift 2
      ;;
    --icons-dir)
      ICONS_DIR="${2:-}"
      shift 2
      ;;
    --package-json)
      PACKAGE_JSON="${2:-}"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument '$1'." >&2
      usage >&2
      exit 1
      ;;
  esac
done

MANIFEST_FILE="${FLATPAK_DIR}/com.typing_freex.app.yml"
METAINFO_FILE="${FLATPAK_DIR}/com.typing_freex.app.metainfo.xml"
DESKTOP_FILE="${FLATPAK_DIR}/com.typing_freex.app.desktop"

REQUIRED_ICONS=(
  "32x32.png"
  "48x48.png"
  "64x64.png"
  "128x128.png"
  "128x128@2x.png"
  "icon.png"
  "icon.svg"
)

manifest_skips_debuginfo() {
  node -e '
    const fs = require("node:fs");
    const file = process.argv[1];
    if (!fs.existsSync(file)) process.exit(1);
    const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
    const skip = lines.some((line) => {
      const stripped = line.replace(/#.*$/, "");
      return /^(?:no-debuginfo|strip)\s*:\s*true\s*$/.test(stripped);
    });
    process.exit(skip ? 0 : 1);
  ' "$MANIFEST_FILE"
}

check_metadata() {
  if [[ ! -f "$MANIFEST_FILE" ]]; then
    echo "ERROR: Flatpak manifest not found: ${MANIFEST_FILE}" >&2
    exit 1
  fi
  if [[ ! -f "$METAINFO_FILE" ]]; then
    echo "ERROR: Flatpak AppStream metainfo not found: ${METAINFO_FILE}" >&2
    exit 1
  fi
  if [[ ! -f "$DESKTOP_FILE" ]]; then
    echo "ERROR: Flatpak desktop entry not found: ${DESKTOP_FILE}" >&2
    exit 1
  fi
  if [[ ! -f "$PACKAGE_JSON" ]]; then
    echo "ERROR: package.json not found: ${PACKAGE_JSON}" >&2
    exit 1
  fi

  node -e '
    const fs = require("node:fs");
    const [, manifestPath, metainfoPath, desktopPath, pkgPath] = process.argv;
    const errors = [];

    const manifestRaw = fs.readFileSync(manifestPath, "utf8");
    const manifestCode = manifestRaw
      .split(/\r?\n/)
      .map((l) => l.replace(/#.*$/, ""))
      .join("\n");

    if (!/^app-id:\s*com\.typing_freex\.app\s*$/m.test(manifestCode)) {
      errors.push("Flatpak manifest must declare app-id: com.typing_freex.app");
    }
    if (!/--share=network\b/.test(manifestCode)) {
      errors.push("Flatpak manifest must retain --share=network for update checker support");
    }
    if (/WEBKIT_DISABLE_DMABUF_RENDERER=0/.test(manifestCode)) {
      errors.push("Flatpak manifest must NOT hardcode WEBKIT_DISABLE_DMABUF_RENDERER=0");
    }

    const metainfoRaw = fs.readFileSync(metainfoPath, "utf8");
    const metainfoClean = metainfoRaw.replace(/<!--[\s\S]*?-->/g, "");

    if (!/<id>\s*com\.typing_freex\.app\s*<\/id>/.test(metainfoClean)) {
      errors.push("metainfo.xml missing <id>com.typing_freex.app</id>");
    }
    if (!/<launchable\s+type="desktop-id">\s*com\.typing_freex\.app\.desktop\s*<\/launchable>/.test(metainfoClean)) {
      errors.push("metainfo.xml missing <launchable type=\"desktop-id\">com.typing_freex.app.desktop</launchable>");
    }
    if (!/<provides>[\s\S]*?<binary>\s*typing_freex\s*<\/binary>[\s\S]*?<\/provides>/.test(metainfoClean)) {
      errors.push("metainfo.xml missing <provides><binary>typing_freex</binary></provides>");
    }
    if (/<urls[\s>]/.test(metainfoClean)) {
      errors.push("metainfo.xml must place <url type=\"...\"> directly under <component> (no <urls> wrapper)");
    }
    if (!/<url\s+type="homepage">\s*https:\/\/[^<\s]+\s*<\/url>/.test(metainfoClean)) {
      errors.push("metainfo.xml missing required <url type=\"homepage\">https://...</url> (fixes AppStream url-homepage-missing)");
    }

    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const releaseMatch = metainfoClean.match(/<release\s+version="([^"]+)"/);
    if (!releaseMatch) {
      errors.push("metainfo.xml missing <release version=\"...\"> entry");
    } else if (typeof pkg.version === "string" && releaseMatch[1] !== pkg.version) {
      errors.push(`metainfo.xml release version (${releaseMatch[1]}) does not match package.json (${pkg.version})`);
    }

    const desktopRaw = fs.readFileSync(desktopPath, "utf8");
    if (!/^StartupWMClass=typing_freex\s*$/m.test(desktopRaw)) {
      errors.push("Flatpak .desktop entry missing StartupWMClass=typing_freex");
    }
    if (!/^Icon=com\.typing_freex\.app\s*$/m.test(desktopRaw)) {
      errors.push("Flatpak .desktop entry missing Icon=com.typing_freex.app");
    }

    if (errors.length > 0) {
      for (const err of errors) {
        console.error("ERROR: " + err);
      }
      process.exit(1);
    }
  ' "$MANIFEST_FILE" "$METAINFO_FILE" "$DESKTOP_FILE" "$PACKAGE_JSON"

  local icon
  for icon in "${REQUIRED_ICONS[@]}"; do
    if [[ ! -f "${ICONS_DIR}/${icon}" ]]; then
      echo "ERROR: Missing required Flatpak source icon: ${ICONS_DIR}/${icon}" >&2
      exit 1
    fi
  done

  if command -v appstreamcli >/dev/null 2>&1; then
    if ! appstreamcli validate --no-net "$METAINFO_FILE"; then
      echo "ERROR: appstreamcli validation failed for ${METAINFO_FILE}" >&2
      exit 1
    fi
  fi

  echo "OK: Verified Flatpak manifest, AppStream metainfo, desktop entry, and icons."
}

check_tools() {
  if ! command -v flatpak >/dev/null 2>&1; then
    echo "ERROR: Missing 'flatpak' command in PATH. Install package 'flatpak'." >&2
    exit 1
  fi
  if ! command -v flatpak-builder >/dev/null 2>&1; then
    echo "ERROR: Missing 'flatpak-builder' command in PATH. Install package 'flatpak-builder'." >&2
    exit 1
  fi
  if ! command -v ostree >/dev/null 2>&1; then
    echo "ERROR: Missing 'ostree' command in PATH (required to verify exported .flatpak bundles)." >&2
    echo "Install package 'ostree' (e.g. sudo apt-get install -y ostree)." >&2
    exit 1
  fi

  if ! manifest_skips_debuginfo; then
    if ! command -v eu-strip >/dev/null 2>&1; then
      echo "ERROR: Missing 'eu-strip' command in PATH (required by flatpak-builder debuginfo extraction)." >&2
      echo "Install package 'elfutils' (e.g. sudo apt-get install -y elfutils)." >&2
      exit 1
    fi
    if ! command -v eu-elfcompress >/dev/null 2>&1; then
      echo "ERROR: Missing 'eu-elfcompress' command in PATH (required by flatpak-builder debuginfo compression)." >&2
      echo "Install package 'elfutils' (e.g. sudo apt-get install -y elfutils)." >&2
      exit 1
    fi
  fi

  echo "OK: Verified Flatpak host toolchain (flatpak, flatpak-builder, ostree, elfutils)."
}

case "$MODE" in
  metadata-only)
    check_metadata
    ;;
  tools-only)
    check_tools
    ;;
  all)
    check_metadata
    check_tools
    ;;
esac
