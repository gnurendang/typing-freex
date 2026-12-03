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
# Optional shell session shim that transparently forwards `pnpm` and `cargo`
# into the rootless Typing FreeX Podman container when executed outside it.
#
# Usage (from repository root):
#   source scripts/podman-env.sh
#   pnpm tauri dev --release
#   cargo test --manifest-path src-tauri/Cargo.toml --locked
#   typing-freex-unshim   # restore host binaries in the current shell

if [[ -n "${BASH_VERSION:-}" && "${BASH_SOURCE[0]:-}" == "${0}" ]]; then
  echo "Source this file instead of executing it: source scripts/podman-env.sh" >&2
  exit 1
fi

if [[ "${TYPING_FREEX_IN_CONTAINER:-0}" == "1" ]]; then
  return 0 2>/dev/null || exit 0
fi

if [[ -n "${BASH_VERSION:-}" ]]; then
  _TYPING_FREEX_PODMAN_SCRIPT="${BASH_SOURCE[0]}"
elif [[ -n "${ZSH_VERSION:-}" ]]; then
  _TYPING_FREEX_PODMAN_SCRIPT="${(%):-%x}"
else
  _TYPING_FREEX_PODMAN_SCRIPT="$0"
fi
_TYPING_FREEX_PODMAN_ROOT="$(cd "$(dirname "${_TYPING_FREEX_PODMAN_SCRIPT}")/.." && pwd)"
unset _TYPING_FREEX_PODMAN_SCRIPT

pnpm() {
  "${_TYPING_FREEX_PODMAN_ROOT}/scripts/podman-dev.sh" pnpm "$@"
}

cargo() {
  "${_TYPING_FREEX_PODMAN_ROOT}/scripts/podman-dev.sh" cargo "$@"
}

typing-freex-unshim() {
  unset -f pnpm cargo typing-freex-unshim 2>/dev/null || true
  unset _TYPING_FREEX_PODMAN_ROOT
  echo "[podman-env] Restored host pnpm/cargo in this terminal session."
}

echo "[podman-env] Active: 'pnpm' and 'cargo' now run inside Podman (run 'typing-freex-unshim' to revert)."
