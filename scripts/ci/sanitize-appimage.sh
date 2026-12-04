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
# Cross-distro AppImage ABI sanitizer (UNIX single-responsibility module).
# Removes host-coupled Wayland/DRM/Mesa/EGL/C++ shared libraries if swept in by
# linuxdeploy so AppImages do not crash with EGL_BAD_PARAMETER on Fedora/Arch/openSUSE.
#
# Usage:
#   scripts/ci/sanitize-appimage.sh <path_to_appimage>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <path_to_appimage>"
  exit 0
fi

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <path_to_appimage>" >&2
  exit 1
fi

APPIMAGE_PATH="$1"
if [[ ! -f "$APPIMAGE_PATH" ]]; then
  echo "ERROR: AppImage not found: ${APPIMAGE_PATH}" >&2
  exit 1
fi

APPIMAGE_DIR="$(cd "$(dirname "$APPIMAGE_PATH")" && pwd)"
APPIMAGE_FILE="${APPIMAGE_DIR}/$(basename "$APPIMAGE_PATH")"
chmod +x "$APPIMAGE_FILE"

resolve_appimagetool() {
  if command -v appimagetool >/dev/null 2>&1; then
    command -v appimagetool
    return 0
  fi
  local tauri_cache="${XDG_CACHE_HOME:-${HOME:-}/.cache}/tauri"
  if [[ -d "$tauri_cache" ]]; then
    local found
    found="$(find "$tauri_cache" -maxdepth 3 -type f \( -name 'appimagetool' -o -name 'appimagetool*.AppImage' \) | head -n 1 || true)"
    if [[ -n "$found" ]]; then
      chmod +x "$found"
      printf '%s\n' "$found"
      return 0
    fi
    local plugin_appimage
    plugin_appimage="$(find "$tauri_cache" -maxdepth 3 -type f -name 'linuxdeploy-plugin-appimage*.AppImage' | head -n 1 || true)"
    if [[ -n "$plugin_appimage" ]]; then
      chmod +x "$plugin_appimage"
      local extract_dir="${WORK_DIR}/plugin-appimage"
      mkdir -p "$extract_dir"
      if (cd "$extract_dir" && APPIMAGE_EXTRACT_AND_RUN=1 "$plugin_appimage" --appimage-extract >/dev/null 2>&1); then
        local embedded_tool
        embedded_tool="$(find "${extract_dir}/squashfs-root" -type f \( -name 'appimagetool' -o -name 'appimagetool*.AppImage' \) | head -n 1 || true)"
        if [[ -n "$embedded_tool" ]]; then
          chmod +x "$embedded_tool"
          printf '%s\n' "$embedded_tool"
          return 0
        fi
      fi
    fi
  fi
  return 1
}

WORK_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

export APPIMAGE_EXTRACT_AND_RUN=1

(
  cd "$WORK_DIR"
  "$APPIMAGE_FILE" --appimage-extract >/dev/null
)

ROOT_FS="${WORK_DIR}/squashfs-root"
if [[ ! -d "$ROOT_FS" ]]; then
  echo "ERROR: Failed to extract AppImage contents: ${APPIMAGE_FILE}" >&2
  exit 1
fi

POISON_PATTERNS=(
  "libwayland-client.so*"
  "libwayland-egl.so*"
  "libwayland-cursor.so*"
  "libwayland-server.so*"
  "libdrm.so*"
  "libdrm_*.so*"
  "libEGL.so*"
  "libEGL_mesa.so*"
  "libGL.so*"
  "libGLX.so*"
  "libGLdispatch.so*"
  "libglapi.so*"
  "libgbm.so*"
  "libstdc++.so*"
  "libgcc_s.so*"
  "libc.so*"
  "libpthread.so*"
  "libdl.so*"
  "libm.so*"
)

REMOVED_COUNT=0
for lib_dir in "${ROOT_FS}/usr/lib" "${ROOT_FS}/usr/lib/x86_64-linux-gnu"; do
  [[ -d "$lib_dir" ]] || continue
  for pattern in "${POISON_PATTERNS[@]}"; do
    while IFS= read -r -d '' lib_file; do
      echo "Sanitizing host-coupled library from AppImage: ${lib_file#${ROOT_FS}/}"
      rm -f "$lib_file"
      REMOVED_COUNT=$((REMOVED_COUNT + 1))
    done < <(find "$lib_dir" -maxdepth 1 -name "$pattern" -print0)
  done
done

PATCHED_DESKTOP=0
while IFS= read -r -d '' desktop_file; do
  if ! grep -q '^StartupWMClass=' "$desktop_file"; then
    printf '\nStartupWMClass=typing_freex\n' >> "$desktop_file"
    echo "Patched StartupWMClass=typing_freex into ${desktop_file#${ROOT_FS}/}"
    PATCHED_DESKTOP=$((PATCHED_DESKTOP + 1))
  fi
done < <(find "$ROOT_FS" -maxdepth 3 -type f -name '*.desktop' -print0)

if [[ "$REMOVED_COUNT" -eq 0 && "$PATCHED_DESKTOP" -eq 0 ]]; then
  echo "AppImage clean: 0 host-coupled libraries bundled and StartupWMClass already present."
  exit 0
fi

APPIMAGETOOL_BIN="$(resolve_appimagetool || true)"
if [[ -z "$APPIMAGETOOL_BIN" ]]; then
  echo "ERROR: appimagetool not found in PATH or ${XDG_CACHE_HOME:-${HOME:-}/.cache}/tauri; cannot repack AppImage after sanitization/desktop patch." >&2
  exit 1
fi

REPACKED_FILE="${WORK_DIR}/repacked.AppImage"
ARCH="${ARCH:-x86_64}" "$APPIMAGETOOL_BIN" --no-appstream "$ROOT_FS" "$REPACKED_FILE" >/dev/null
chmod +x "$REPACKED_FILE"
mv -f "$REPACKED_FILE" "$APPIMAGE_FILE"
echo "Repacked sanitized AppImage (removed ${REMOVED_COUNT} library file(s), patched ${PATCHED_DESKTOP} desktop file(s)): ${APPIMAGE_FILE}"
