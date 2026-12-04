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
# linuxdeploy so AppImages do not crash with EGL_BAD_PARAMETER on Fedora/Arch/openSUSE,
# ensures StartupWMClass=typing_freex in .desktop entries, and deterministically
# reassembles Type-2 AppImages via runtime slicing (--appimage-offset) + mksquashfs.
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

for required_cmd in mksquashfs unsquashfs head od find; do
  if ! command -v "$required_cmd" >/dev/null 2>&1; then
    echo "ERROR: Required AppImage repack tool '${required_cmd}' is not installed." >&2
    exit 1
  fi
done

MAGIC="$(od -An -tx1 -N4 "$APPIMAGE_FILE" | tr -d '[:space:]')"
if [[ "$MAGIC" != "7f454c46" ]]; then
  echo "ERROR: Expected ELF/Type-2 AppImage header (${MAGIC}) in ${APPIMAGE_FILE}" >&2
  exit 1
fi

WORK_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

export APPIMAGE_EXTRACT_AND_RUN=1

OFFSET="$("$APPIMAGE_FILE" --appimage-offset | tr -d '[:space:]')"
if [[ ! "$OFFSET" =~ ^[0-9]+$ || "$OFFSET" -le 0 ]]; then
  echo "ERROR: Failed to determine Type-2 SquashFS byte offset ('${OFFSET}') for ${APPIMAGE_FILE}" >&2
  exit 1
fi

ORIG_COMP="$(unsquashfs -s -o "$OFFSET" "$APPIMAGE_FILE" 2>/dev/null | awk '/^Compression / { print $2; exit }' || true)"
case "$ORIG_COMP" in
  gzip|xz|zstd)
    COMP_ALG="$ORIG_COMP"
    ;;
  *)
    COMP_ALG="gzip"
    ;;
esac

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

# Normalize directory and file modes without touching symlinks
find "$ROOT_FS" -type d -exec chmod 0755 {} +
find "$ROOT_FS" -type f -exec chmod go-w,a+r {} +
if [[ -f "${ROOT_FS}/AppRun" && ! -L "${ROOT_FS}/AppRun" ]]; then
  chmod 0755 "${ROOT_FS}/AppRun"
fi
if [[ -f "${ROOT_FS}/usr/bin/typing_freex" && ! -L "${ROOT_FS}/usr/bin/typing_freex" ]]; then
  chmod 0755 "${ROOT_FS}/usr/bin/typing_freex"
fi

RUNTIME_BIN="${WORK_DIR}/runtime.bin"
PAYLOAD_SQFS="${WORK_DIR}/payload.sqfs"
REPACKED_FILE="${WORK_DIR}/repacked.AppImage"

head -c "$OFFSET" "$APPIMAGE_FILE" > "$RUNTIME_BIN"
mksquashfs "$ROOT_FS" "$PAYLOAD_SQFS" -root-owned -noappend -no-progress -comp "$COMP_ALG" >/dev/null
cat "$RUNTIME_BIN" "$PAYLOAD_SQFS" > "$REPACKED_FILE"
chmod +x "$REPACKED_FILE"
mv -f "$REPACKED_FILE" "$APPIMAGE_FILE"
echo "Repacked Type-2 AppImage (comp=${COMP_ALG}, removed ${REMOVED_COUNT} library file(s), patched ${PATCHED_DESKTOP} desktop file(s)): ${APPIMAGE_FILE}"
