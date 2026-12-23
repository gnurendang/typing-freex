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
# Cross-OS packaged release artifact smoke verifier (UNIX single-responsibility module).
# Verifies structural integrity of built packages before upload.
#
# Usage:
#   scripts/ci/verify-package.sh <target_type> <artifact_or_dir> [expected_arch]
#   target_type: gnu-linux-appimage | gnu-linux-deb | gnu-linux-flatpak | windows | macos

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <gnu-linux-appimage|gnu-linux-deb|gnu-linux-flatpak|windows|macos> <artifact_or_dir> [expected_arch]"
  exit 0
fi

if [[ $# -lt 2 || $# -gt 3 ]]; then
  echo "Usage: $0 <gnu-linux-appimage|gnu-linux-deb|gnu-linux-flatpak|windows|macos> <artifact_or_dir> [expected_arch]" >&2
  exit 1
fi

TARGET="$1"
INPUT_PATH="$2"
EXPECTED_ARCH="${3:-}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"

require_min_bytes() {
  local file="$1"
  local min_bytes="$2"
  local size
  size="$(wc -c < "$file" | tr -d '[:space:]')"
  if [[ "$size" -lt "$min_bytes" ]]; then
    echo "ERROR: Artifact too small (${size} bytes < ${min_bytes}): ${file}" >&2
    exit 1
  fi
}

verify_appimage() {
  local file="$1"
  require_min_bytes "$file" 1048576

  local magic
  magic="$(od -An -tx1 -N4 "$file" | tr -d '[:space:]')"
  if [[ "$magic" != "7f454c46" ]]; then
    echo "ERROR: Invalid ELF/AppImage header (${magic}) in ${file}" >&2
    exit 1
  fi

  local tmp_dir
  tmp_dir="$(mktemp -d)"
  trap 'rm -rf "$tmp_dir"' RETURN

  local abs_file
  abs_file="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"
  chmod +x "$abs_file"

  (
    cd "$tmp_dir"
    APPIMAGE_EXTRACT_AND_RUN=1 "$abs_file" --appimage-extract >/dev/null
  )

  local root_fs="${tmp_dir}/squashfs-root"
  if [[ ! -x "${root_fs}/usr/bin/typing_freex" ]]; then
    echo "ERROR: Missing executable usr/bin/typing_freex in AppImage ${file}" >&2
    exit 1
  fi

  local desktop_file
  desktop_file="$(find "$root_fs" -maxdepth 3 -name '*.desktop' | head -n 1 || true)"
  if [[ -z "$desktop_file" ]] || ! grep -q '^StartupWMClass=' "$desktop_file"; then
    echo "ERROR: Missing desktop file or StartupWMClass in AppImage ${file}" >&2
    exit 1
  fi

  if find "${root_fs}/usr/lib" "${root_fs}/usr/lib/x86_64-linux-gnu" \
      -maxdepth 1 \( -name 'libwayland-client.so*' -o -name 'libEGL.so*' -o -name 'libdrm.so*' -o -name 'libstdc++.so*' \) \
      2>/dev/null | grep -q .; then
    echo "ERROR: Conflicting host ABI library still present inside AppImage ${file}" >&2
    exit 1
  fi

  echo "OK: Verified AppImage integrity -> ${file}"
}

verify_deb() {
  local file="$1"
  require_min_bytes "$file" 1048576

  dpkg-deb -I "$file" >/dev/null
  local listing
  listing="$(dpkg-deb -c "$file")"

  if ! grep -q 'usr/bin/typing_freex' <<<"$listing"; then
    echo "ERROR: Missing usr/bin/typing_freex in .deb package ${file}" >&2
    exit 1
  fi
  if ! grep -q 'usr/share/applications/.*\.desktop' <<<"$listing"; then
    echo "ERROR: Missing .desktop entry in .deb package ${file}" >&2
    exit 1
  fi
  if ! grep -q 'usr/share/icons/hicolor/scalable/apps/typing_freex.svg' <<<"$listing"; then
    echo "ERROR: Missing scalable SVG icon in .deb package ${file}" >&2
    exit 1
  fi

  echo "OK: Verified Debian package integrity -> ${file}"
}

verify_flatpak() {
  local file="$1"
  require_min_bytes "$file" 1048576

  bash "${SCRIPT_DIR}/verify-flatpak-preflight.sh" --metadata-only \
    --flatpak-dir "${ROOT_DIR}/flatpak" \
    --icons-dir "${ROOT_DIR}/src-tauri/icons" \
    --package-json "${ROOT_DIR}/package.json"

  if ! command -v flatpak >/dev/null 2>&1 || ! command -v ostree >/dev/null 2>&1; then
    echo "ERROR: 'flatpak' and 'ostree' are required to verify exported Flatpak bundle: ${file}" >&2
    echo "Install packages 'flatpak' and 'ostree' (e.g. sudo apt-get install -y flatpak ostree)." >&2
    exit 1
  fi

  local tmp_repo
  tmp_repo="$(mktemp -d)"
  trap 'rm -rf "$tmp_repo"' RETURN

  local abs_file
  abs_file="$(cd "$(dirname "$file")" && pwd)/$(basename "$file")"

  ostree --repo="$tmp_repo" init --mode=archive
  flatpak build-import-bundle --no-update-summary "$tmp_repo" "$abs_file"

  local app_ref
  app_ref="$(ostree --repo="$tmp_repo" refs | grep '^app/com\.typing_freex\.app/' | head -n 1 || true)"
  if [[ -z "$app_ref" ]]; then
    echo "ERROR: Exported Flatpak bundle missing expected app ref 'app/com.typing_freex.app/*' in ${file}" >&2
    ostree --repo="$tmp_repo" refs >&2 || true
    exit 1
  fi

  local meta
  meta="$(ostree --repo="$tmp_repo" cat "$app_ref" /metadata)"
  local required_line
  for required_line in '[Application]' 'name=com.typing_freex.app' 'command=typing_freex'; do
    if ! grep -Fqx "$required_line" <<<"$meta"; then
      echo "ERROR: Exported Flatpak metadata missing '${required_line}' in ${file}" >&2
      printf '%s\n' "$meta" >&2
      exit 1
    fi
  done
  if ! grep -Eq '^runtime=org\.gnome\.Platform/[^/]+/51$' <<<"$meta"; then
    echo "ERROR: Exported Flatpak metadata missing expected GNOME 51 runtime in ${file}" >&2
    printf '%s\n' "$meta" >&2
    exit 1
  fi

  local bin_listing
  bin_listing="$(ostree --repo="$tmp_repo" ls "$app_ref" /files/bin)"
  if ! grep -Eq '(^|[[:space:]/])typing_freex$' <<<"$bin_listing"; then
    echo "ERROR: Exported Flatpak bundle missing /files/bin/typing_freex in ${file}" >&2
    printf '%s\n' "$bin_listing" >&2
    exit 1
  fi

  echo "OK: Verified Flatpak bundle & manifest integrity -> ${file}"
}

verify_windows() {
  local dir="$1"
  local exe_file offline_exe_file msi_file
  exe_file="$(find "$dir" -maxdepth 1 -type f -name '*-setup.exe' ! -name '*-offline-setup.exe' | head -n 1 || true)"
  offline_exe_file="$(find "$dir" -maxdepth 1 -type f -name '*-offline-setup.exe' | head -n 1 || true)"
  msi_file="$(find "$dir" -maxdepth 1 -type f -name '*.msi' | head -n 1 || true)"

  if [[ -z "$exe_file" || -z "$msi_file" ]]; then
    echo "ERROR: Missing expected Windows NSIS/MSI installer(s) in ${dir}" >&2
    exit 1
  fi

  require_min_bytes "$exe_file" 1048576
  require_min_bytes "$msi_file" 1048576

  local exe_magic msi_magic
  exe_magic="$(od -An -tx1 -N2 "$exe_file" | tr -d '[:space:]')"
  msi_magic="$(od -An -tx1 -N4 "$msi_file" | tr -d '[:space:]')"

  if [[ "$exe_magic" != "4d5a" ]]; then
    echo "ERROR: Invalid PE/MZ header (${exe_magic}) in ${exe_file}" >&2
    exit 1
  fi
  if [[ "$msi_magic" != "d0cf11e0" ]]; then
    echo "ERROR: Invalid MSI CFBF header (${msi_magic}) in ${msi_file}" >&2
    exit 1
  fi

  if [[ -n "$offline_exe_file" ]]; then
    require_min_bytes "$offline_exe_file" 1048576
    local offline_magic
    offline_magic="$(od -An -tx1 -N2 "$offline_exe_file" | tr -d '[:space:]')"
    if [[ "$offline_magic" != "4d5a" ]]; then
      echo "ERROR: Invalid PE/MZ header (${offline_magic}) in ${offline_exe_file}" >&2
      exit 1
    fi
    echo "OK: Verified Windows NSIS, Offline NSIS & MSI installers -> ${exe_file}, ${offline_exe_file}, ${msi_file}"
  else
    echo "OK: Verified Windows NSIS & MSI installers -> ${exe_file}, ${msi_file}"
  fi
}

verify_macos() {
  local dmg="$1"
  local arch="$2"
  require_min_bytes "$dmg" 1048576

  local mount_dir
  mount_dir="$(mktemp -d)"
  detach_dmg() {
    hdiutil detach "$mount_dir" -force >/dev/null 2>&1 || true
    rmdir "$mount_dir" >/dev/null 2>&1 || true
  }
  trap detach_dmg RETURN

  hdiutil attach "$dmg" -mountpoint "$mount_dir" -nobrowse -readonly -quiet

  local app_bundle="${mount_dir}/Typing FreeX.app"
  local bin_path="${app_bundle}/Contents/MacOS/typing_freex"
  if [[ ! -x "$bin_path" ]]; then
    echo "ERROR: Missing Typing FreeX.app/Contents/MacOS/typing_freex inside ${dmg}" >&2
    exit 1
  fi
  if [[ ! -f "${app_bundle}/Contents/Info.plist" ]]; then
    echo "ERROR: Missing Contents/Info.plist inside ${dmg}" >&2
    exit 1
  fi
  if [[ ! -f "${app_bundle}/Contents/Resources/icon.icns" ]]; then
    echo "ERROR: Missing Contents/Resources/icon.icns inside ${dmg}" >&2
    exit 1
  fi

  if [[ -n "$arch" ]]; then
    local lipo_arch
    lipo_arch="$(lipo -archs "$bin_path")"
    if [[ "$lipo_arch" != *"$arch"* ]]; then
      echo "ERROR: Expected macOS binary arch '${arch}', found '${lipo_arch}' in ${dmg}" >&2
      exit 1
    fi
  fi

  codesign --verify --deep --strict "$app_bundle"
  echo "OK: Verified macOS DMG bundle & signature -> ${dmg}"
}

case "$TARGET" in
  gnu-linux-appimage)
    verify_appimage "$INPUT_PATH"
    ;;
  gnu-linux-deb)
    verify_deb "$INPUT_PATH"
    ;;
  gnu-linux-flatpak)
    verify_flatpak "$INPUT_PATH"
    ;;
  windows)
    verify_windows "$INPUT_PATH"
    ;;
  macos)
    verify_macos "$INPUT_PATH" "$EXPECTED_ARCH"
    ;;
  *)
    echo "ERROR: Unknown target '${TARGET}'." >&2
    exit 1
    ;;
esac
