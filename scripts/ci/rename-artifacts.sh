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
# Deterministic artifact renaming script for release pipelines.
# Normalizes raw Tauri/Flatpak artifacts into a canonical naming convention:
#   TypingFreeX-{VERSION}-gnu-linux-x86_64.{AppImage,deb,flatpak}
#   TypingFreeX-{VERSION}-windows-x86_64-setup.exe
#   TypingFreeX-{VERSION}-windows-x86_64.msi
#   TypingFreeX-{VERSION}-macos-{arm64,x86_64,universal}.dmg
#
# Usage:
#   scripts/ci/rename-artifacts.sh <version> <input_dir> <output_dir>

set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo "Usage: $0 <version> <input_dir> <output_dir>" >&2
  exit 1
fi

VERSION="${1#v}"
INPUT_DIR="$2"
OUTPUT_DIR="$3"

if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+([+-][0-9A-Za-z.-]+)?$ ]]; then
  echo "ERROR: Invalid version '${VERSION}'." >&2
  exit 1
fi

if [[ ! -d "$INPUT_DIR" ]]; then
  echo "ERROR: Input directory does not exist: ${INPUT_DIR}" >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"

COPIED=0

while IFS= read -r -d '' file; do
  base="$(basename "$file")"
  dest=""

  case "$base" in
    *.AppImage.sig)
      dest="TypingFreeX-${VERSION}-gnu-linux-x86_64.AppImage.sig"
      ;;
    *.AppImage)
      dest="TypingFreeX-${VERSION}-gnu-linux-x86_64.AppImage"
      ;;
    *.deb.sig)
      dest="TypingFreeX-${VERSION}-gnu-linux-x86_64.deb.sig"
      ;;
    *.deb)
      dest="TypingFreeX-${VERSION}-gnu-linux-x86_64.deb"
      ;;
    *.flatpak)
      dest="TypingFreeX-${VERSION}-gnu-linux-x86_64.flatpak"
      ;;
    *-offline-setup.exe.sig)
      continue
      ;;
    *-offline-setup.exe)
      dest="TypingFreeX-${VERSION}-windows-x86_64-offline-setup.exe"
      ;;
    *-setup.exe.sig)
      dest="TypingFreeX-${VERSION}-windows-x86_64-setup.exe.sig"
      ;;
    *-setup.exe)
      dest="TypingFreeX-${VERSION}-windows-x86_64-setup.exe"
      ;;
    *.msi.sig)
      dest="TypingFreeX-${VERSION}-windows-x86_64.msi.sig"
      ;;
    *.msi)
      dest="TypingFreeX-${VERSION}-windows-x86_64.msi"
      ;;
    *.dmg)
      if [[ "$file" == *"aarch64"* || "$file" == *"arm64"* ]]; then
        dest="TypingFreeX-${VERSION}-macos-arm64.dmg"
      elif [[ "$file" == *"x64"* || "$file" == *"x86_64"* ]]; then
        dest="TypingFreeX-${VERSION}-macos-x86_64.dmg"
      elif [[ "$file" == *"universal"* ]]; then
        dest="TypingFreeX-${VERSION}-macos-universal.dmg"
      else
        echo "ERROR: Cannot determine macOS architecture for DMG: ${file}" >&2
        exit 1
      fi
      ;;
    *)
      continue
      ;;
  esac

  if [[ -n "$dest" ]]; then
    if [[ -e "${OUTPUT_DIR}/${dest}" ]]; then
      echo "ERROR: Duplicate artifact target detected: ${dest} (source: ${file})" >&2
      exit 1
    fi
    cp -p "$file" "${OUTPUT_DIR}/${dest}"
    echo "Normalized: ${base} -> ${dest}"
    COPIED=$((COPIED + 1))
  fi
done < <(find "$INPUT_DIR" -type f -print0 | sort -z)

if [[ "$COPIED" -eq 0 ]]; then
  echo "ERROR: No recognized release artifacts found in ${INPUT_DIR}." >&2
  exit 1
fi

echo "Total normalized artifacts: ${COPIED}"
