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
# Rootless Podman CLI entrypoint for Typing FreeX local development & portable builds.
# Composes the 3-stage UNIX pipeline under scripts/podman/:
#   1. env-detect.sh      (Host vs Distrobox distrobox-host-exec + subuid/subgid detection)
#   2. gui-passthrough.sh (Wayland/X11/PipeWire/Pulse/D-Bus/DRI/NVIDIA socket resolution)
#   3. runtime.sh         (Images, isolated volumes, Compose/ephemeral & portable builds)
#
# Usage:
#   scripts/podman-dev.sh <command> [args...]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$ROOT_DIR"

# shellcheck source=scripts/podman/env-detect.sh
source "${SCRIPT_DIR}/podman/env-detect.sh"
# shellcheck source=scripts/podman/gui-passthrough.sh
source "${SCRIPT_DIR}/podman/gui-passthrough.sh"
# shellcheck source=scripts/podman/runtime.sh
source "${SCRIPT_DIR}/podman/runtime.sh"

is_gui_pnpm_command() {
  local cmd="${1:-}"
  if [[ "$cmd" == "run" ]]; then
    cmd="${2:-}"
  fi
  case "$cmd" in
    tauri|tauri:mcp) return 0 ;;
    *) return 1 ;;
  esac
}

is_server_pnpm_command() {
  local cmd="${1:-}"
  if [[ "$cmd" == "run" ]]; then
    cmd="${2:-}"
  fi
  case "$cmd" in
    dev|preview|tauri|tauri:mcp) return 0 ;;
    *) return 1 ;;
  esac
}

usage() {
  cat <<'EOF'
Usage: scripts/podman-dev.sh <command> [args...]

Commands:
  build             Build the rootless dev container image (ubuntu:24.04)
  up                Start long-lived dev container via podman compose (or native fallback)
  down              Stop dev container
  shell             Open interactive bash shell inside container
  install           Run pnpm install --frozen-lockfile inside container
  gate              Run full frontend + Rust + i18n + budget + license gate inside container
  dev               Run Vite dev server (localhost:1420) inside container
  tauri             Run Tauri v2 desktop dev app with GUI/audio socket forwarding
  tauri-release     Run Tauri v2 desktop app with --release profile inside container
  tauri-mcp         Run Tauri v2 desktop dev app with MCP bridge (localhost:9223)
  pnpm <args...>    Run any pnpm command inside container (auto GUI when pnpm tauri*)
  cargo <args...>   Run any cargo command inside container
  exec <cmd...>     Run an arbitrary command inside container
  build-portable    Build portable glibc 2.35+ AppImage & DEB inside ubuntu:22.04 container
  doctor            Print detected environment (host vs Distrobox), backend, and GUI status
  clean             Remove dev container and cached Podman volumes

Environment overrides:
  TYPING_FREEX_HOST_PODMAN=auto|1|0   Auto-detect Distrobox host-exec (default: auto)
EOF
}

CMD="${1:-help}"
if [[ $# -gt 0 ]]; then
  shift
fi

if [[ "$CMD" == "-h" || "$CMD" == "--help" || "$CMD" == "help" ]]; then
  usage
  exit 0
fi

setup_podman_backend
detect_storage_mode

case "$CMD" in
  build)
    build_dev_image
    ;;
  up)
    compose_up
    ;;
  down)
    compose_down
    ;;
  shell)
    run_in_ephemeral_dev true true bash
    ;;
  install)
    run_in_ephemeral_dev false false pnpm install --frozen-lockfile
    ;;
  gate)
    run_in_ephemeral_dev false false bash -lc '
      set -euo pipefail
      if [[ ! -d node_modules/.pnpm ]]; then
        pnpm install --frozen-lockfile
      fi
      bash scripts/ci/run-quality-gate.sh --stage all
    '
    ;;
  dev)
    run_in_ephemeral_dev false true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile; fi
      pnpm dev
    '
    ;;
  tauri)
    run_in_ephemeral_dev true true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile; fi
      pnpm tauri dev
    '
    ;;
  tauri-release)
    run_in_ephemeral_dev true true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile; fi
      pnpm tauri dev --release
    '
    ;;
  tauri-mcp)
    run_in_ephemeral_dev true true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile; fi
      pnpm tauri:mcp
    '
    ;;
  pnpm)
    if [[ $# -eq 0 ]]; then
      echo "ERROR: 'pnpm' requires arguments, e.g. ./scripts/podman-dev.sh pnpm tauri dev --release" >&2
      exit 1
    fi
    WITH_GUI=false
    PUBLISH_PORTS=false
    if is_gui_pnpm_command "${1:-}" "${2:-}"; then
      WITH_GUI=true
    fi
    if is_server_pnpm_command "${1:-}" "${2:-}"; then
      PUBLISH_PORTS=true
    fi
    run_in_ephemeral_dev "$WITH_GUI" "$PUBLISH_PORTS" bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile; fi
      exec pnpm "$@"
    ' _ "$@"
    ;;
  cargo)
    if [[ $# -eq 0 ]]; then
      echo "ERROR: 'cargo' requires arguments, e.g. ./scripts/podman-dev.sh cargo test --locked" >&2
      exit 1
    fi
    run_in_ephemeral_dev false false cargo "$@"
    ;;
  exec)
    if [[ $# -eq 0 ]]; then
      echo "ERROR: 'exec' requires a command, e.g. ./scripts/podman-dev.sh exec bash -lc \"pnpm test\"" >&2
      exit 1
    fi
    run_in_ephemeral_dev true true "$@"
    ;;
  build-portable)
    run_portable_build
    ;;
  doctor)
    print_podman_doctor
    ;;
  clean)
    clean_container_state
    ;;
  *)
    echo "ERROR: Unknown command '${CMD}'." >&2
    usage >&2
    exit 1
    ;;
esac
