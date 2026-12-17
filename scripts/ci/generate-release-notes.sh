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
# Generates FOSS-grade RELEASE_BODY.md from CHANGELOG.md, normalized assets,
# SHA256/SHA512 checksums, optional GPG signatures, and build metadata files.
#
# Usage:
#   scripts/ci/generate-release-notes.sh <version> <assets_dir> <meta_dir> <output_file>

set -euo pipefail

if [[ $# -ne 4 ]]; then
  echo "Usage: $0 <version> <assets_dir> <meta_dir> <output_file>" >&2
  exit 1
fi

VERSION="${1#v}"
ASSETS_DIR="$2"
META_DIR="$3"
OUTPUT_FILE="$4"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"

CHANGELOG_BODY="$(bash "${SCRIPT_DIR}/extract-changelog.sh" "$VERSION" "${ROOT_DIR}/CHANGELOG.md")"
SHA256_CONTENT="$(cat "${ASSETS_DIR}/SHA256SUMS.txt")"
SHA512_CONTENT="$(cat "${ASSETS_DIR}/SHA512SUMS.txt")"

SIGNED_NOTE="Not signed (GPG key not configured)"
if [[ -f "${ASSETS_DIR}/SHA256SUMS.txt.asc" ]]; then
  SIGNED_NOTE="Detached GPG signatures included (\`SHA256SUMS.txt.asc\`, \`SHA512SUMS.txt.asc\`)"
fi

SBOM_NOTE="Not included for this target selection"
if [[ -f "${ASSETS_DIR}/SBOM-rust.txt" ]]; then
  SBOM_NOTE="Included as \`SBOM-rust.txt\` (\`cargo tree --locked\`)"
fi

SOURCE_DATE_EPOCH_VAL="unknown"
RUSTC_VERSION_VAL="stable"
NODE_VERSION_VAL="unknown"
PNPM_VERSION_VAL="unknown"

while IFS= read -r -d '' meta_file; do
  while IFS='=' read -r k v; do
    case "$k" in
      SOURCE_DATE_EPOCH) [[ -n "$v" ]] && SOURCE_DATE_EPOCH_VAL="$v" ;;
      RUSTC_VERSION) [[ -n "$v" ]] && RUSTC_VERSION_VAL="$v" ;;
      NODE_VERSION) [[ -n "$v" ]] && NODE_VERSION_VAL="$v" ;;
      PNPM_VERSION) [[ -n "$v" ]] && PNPM_VERSION_VAL="$v" ;;
    esac
  done < "$meta_file"
done < <(find "$META_DIR" -type f -name 'BUILD_META*.env' -print0 2>/dev/null | sort -z)

ARTIFACT_ROWS=""
add_row() {
  local fname="$1"
  local os_label="$2"
  local arch_label="$3"
  local fmt_label="$4"
  if [[ -f "${ASSETS_DIR}/${fname}" ]]; then
    ARTIFACT_ROWS="${ARTIFACT_ROWS}| \`${fname}\` | ${os_label} | ${arch_label} | ${fmt_label} |
"
  fi
}

add_row "TypingFreeX-${VERSION}-gnu-linux-x86_64.AppImage" "GNU/Linux" "x86_64 (v1 baseline, glibc 2.35+)" "Portable Offline AppImage"
add_row "TypingFreeX-${VERSION}-gnu-linux-x86_64.deb" "Debian / Ubuntu" "x86_64 (v1 baseline, glibc 2.35+)" "Debian Package (\`.deb\`)"
add_row "TypingFreeX-${VERSION}-gnu-linux-x86_64.flatpak" "GNU/Linux (Universal)" "x86_64 (v1 baseline)" "Flatpak Bundle (GNOME 51)"
add_row "TypingFreeX-${VERSION}-windows-x86_64-setup.exe" "Windows 10 / 11" "x86_64 (v1 baseline)" "NSIS Installer (LZMA + WebView2 Bootstrapper)"
add_row "TypingFreeX-${VERSION}-windows-x86_64-offline-setup.exe" "Windows 10 / 11" "x86_64 (v1 baseline)" "NSIS Full Offline Installer (LZMA + Embedded WebView2)"
add_row "TypingFreeX-${VERSION}-windows-x86_64.msi" "Windows 10 / 11" "x86_64 (v1 baseline)" "Windows MSI Installer (WebView2 Bootstrapper)"
add_row "TypingFreeX-${VERSION}-macos-arm64.dmg" "macOS 11+" "Apple Silicon (\`arm64\`)" "Offline Disk Image (\`.dmg\`, ad-hoc signed)"
add_row "TypingFreeX-${VERSION}-macos-x86_64.dmg" "macOS 11+" "Intel (\`x86_64\`)" "Offline Disk Image (\`.dmg\`, ad-hoc signed)"
add_row "TypingFreeX-${VERSION}-macos-universal.dmg" "macOS 11+" "Universal (\`arm64\` + \`x86_64\`)" "Universal Disk Image (\`.dmg\`, ad-hoc signed)"

cat > "$OUTPUT_FILE" <<EOF
## Typing FreeX v${VERSION}

### Changelog

${CHANGELOG_BODY}

---

### Download Artifacts (Strictly Offline Installers)

| File | OS | Architecture | Format |
| :--- | :--- | :--- | :--- |
${ARTIFACT_ROWS}
> **macOS Gatekeeper Note (FOSS Ad-Hoc Signed Build):** If macOS displays *"damaged and can't be opened"* after dragging \`Typing FreeX.app\` to \`/Applications\`, right-click the app and choose **Open**, or run \`xattr -cr "/Applications/Typing FreeX.app"\` in Terminal.

---

### Integrity Verification

Download \`SHA256SUMS.txt\` or \`SHA512SUMS.txt\` alongside your installer and verify:

\`\`\`bash
# GNU/Linux
sha256sum --check --ignore-missing SHA256SUMS.txt
sha512sum --check --ignore-missing SHA512SUMS.txt

# macOS
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
\`\`\`

\`\`\`powershell
# Windows (PowerShell)
Get-FileHash -Algorithm SHA256 .\TypingFreeX-${VERSION}-windows-x86_64-setup.exe
\`\`\`

#### SHA256 Checksums (\`SHA256SUMS.txt\`)
\`\`\`text
${SHA256_CONTENT}
\`\`\`

#### SHA512 Checksums (\`SHA512SUMS.txt\`)
\`\`\`text
${SHA512_CONTENT}
\`\`\`

---

### Reproducible Build & Supply Chain Info
- **\`SOURCE_DATE_EPOCH\`**: \`${SOURCE_DATE_EPOCH_VAL}\`
- **Rust Toolchain**: \`${RUSTC_VERSION_VAL}\`
- **Node.js / PNPM**: \`${NODE_VERSION_VAL}\` / \`${PNPM_VERSION_VAL}\`
- **CPU Baselines**: \`x86-64\` (v1 baseline for GNU/Linux, Windows, Intel macOS) & \`apple-m1\` (Apple Silicon)
- **Path Remapping**: \`--remap-path-prefix\` enabled for workspace and Cargo registry
- **SBOM**: ${SBOM_NOTE}
- **GPG Signatures**: ${SIGNED_NOTE}
- **License**: GNU Affero General Public License v3 (\`AGPL-3.0-only\`)
EOF
