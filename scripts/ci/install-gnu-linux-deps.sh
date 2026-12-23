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
# Idempotent GNU/Linux build dependency verifier & installer for Tauri v2 + CPAL.
# Skips apt-get cleanly when all required libraries and tools are already present
# (preventing passwordless sudo failures on pre-provisioned self-hosted runners).
#
# Usage:
#   scripts/ci/install-gnu-linux-deps.sh [--base-tools] [--flatpak] [--ci-flatpak-userns]

set -euo pipefail

WITH_BASE_TOOLS=false
WITH_FLATPAK=false
CI_FLATPAK_USERNS=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --base-tools)
      WITH_BASE_TOOLS=true
      shift
      ;;
    --flatpak)
      WITH_FLATPAK=true
      shift
      ;;
    --ci-flatpak-userns)
      CI_FLATPAK_USERNS=true
      shift
      ;;
    -h|--help)
      echo "Usage: $0 [--base-tools] [--flatpak] [--ci-flatpak-userns]"
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument '$1'." >&2
      exit 1
      ;;
  esac
done

has_all_deps() {
  command -v pkg-config >/dev/null 2>&1 || return 1
  command -v patchelf >/dev/null 2>&1 || return 1
  command -v cc >/dev/null 2>&1 || return 1
  command -v mksquashfs >/dev/null 2>&1 || return 1

  local pc
  for pc in webkit2gtk-4.1 gtk+-3.0 libpulse alsa librsvg-2.0 openssl ayatana-appindicator3-0.1; do
    pkg-config --exists "$pc" >/dev/null 2>&1 || return 1
  done

  if [[ ! -f /usr/include/xdo.h ]] && ! pkg-config --exists libxdo >/dev/null 2>&1; then
    return 1
  fi

  if [[ "$WITH_BASE_TOOLS" == "true" ]]; then
    local tool
    for tool in curl wget file git xz xdg-open; do
      command -v "$tool" >/dev/null 2>&1 || return 1
    done
  fi

  if [[ "$WITH_FLATPAK" == "true" ]]; then
    command -v flatpak >/dev/null 2>&1 || return 1
    command -v flatpak-builder >/dev/null 2>&1 || return 1
    command -v ostree >/dev/null 2>&1 || return 1
    command -v eu-strip >/dev/null 2>&1 || return 1
    command -v eu-elfcompress >/dev/null 2>&1 || return 1
  fi

  return 0
}

configure_ci_flatpak_userns() {
  if [[ "$CI_FLATPAK_USERNS" != "true" ]]; then
    return 0
  fi
  if [[ -r /proc/sys/kernel/apparmor_restrict_unprivileged_userns ]] && \
     [[ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns)" == "1" ]]; then
    if [[ "$(id -u)" -eq 0 ]]; then
      sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
    elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
      sudo -n sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
    else
      echo "WARNING: kernel.apparmor_restrict_unprivileged_userns=1 detected and passwordless sudo unavailable; flatpak-builder bwrap may fail." >&2
    fi
  fi
  if command -v bwrap >/dev/null 2>&1; then
    if ! bwrap --ro-bind / / true >/dev/null 2>&1; then
      echo "ERROR: bwrap unprivileged user namespace smoke check failed; flatpak-builder cannot sandbox safely." >&2
      exit 1
    fi
  fi
}

if has_all_deps; then
  echo "OK: All required GNU/Linux Tauri v2 & CPAL dependencies are already present."
  configure_ci_flatpak_userns
  exit 0
fi

PACKAGES=(
  build-essential
  pkg-config
  libssl-dev
  libwebkit2gtk-4.1-dev
  libayatana-appindicator3-dev
  librsvg2-dev
  libgtk-3-dev
  libxdo-dev
  libasound2-dev
  libpulse-dev
  patchelf
  squashfs-tools
)

if [[ "$WITH_BASE_TOOLS" == "true" ]]; then
  PACKAGES+=(ca-certificates curl wget file git xz-utils xdg-utils)
fi

if [[ "$WITH_FLATPAK" == "true" ]]; then
  PACKAGES+=(flatpak flatpak-builder ostree elfutils)
fi

APT_PREFIX=()
if [[ "$(id -u)" -eq 0 ]]; then
  APT_PREFIX=()
elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
  APT_PREFIX=(sudo -n)
else
  echo "ERROR: Missing GNU/Linux build dependencies and neither root nor passwordless sudo is available." >&2
  echo "Please install once on the self-hosted runner:" >&2
  echo "  sudo apt-get update && sudo apt-get install -y --no-install-recommends ${PACKAGES[*]}" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export DEBIAN_FRONTEND=noninteractive
bash "${SCRIPT_DIR}/retry.sh" --attempts 4 --delay 5 -- \
  "${APT_PREFIX[@]}" apt-get -o Acquire::Retries=5 update
bash "${SCRIPT_DIR}/retry.sh" --attempts 4 --delay 5 -- \
  "${APT_PREFIX[@]}" apt-get -o Acquire::Retries=5 install -y --no-install-recommends "${PACKAGES[@]}"
"${APT_PREFIX[@]}" rm -rf /var/lib/apt/lists/* >/dev/null 2>&1 || true
configure_ci_flatpak_userns
