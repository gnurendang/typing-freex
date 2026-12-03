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
# Rootless Podman launcher for Typing FreeX local development & portable builds.
# Keeps host OS completely clean while forwarding Wayland/X11, PipeWire/PulseAudio,
# D-Bus, and DRI hardware acceleration dynamically when running GUI commands.
#
# Usage:
#   scripts/podman-dev.sh <command> [args...]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "$ROOT_DIR"

DEV_IMAGE="${TYPING_FREEX_DEV_IMAGE:-localhost/typing-freex-dev:24.04}"
PORTABLE_IMAGE="${TYPING_FREEX_PORTABLE_IMAGE:-localhost/typing-freex-portable:22.04}"
CONTAINER_NAME="typing-freex-dev"

PODMAN_RUNNER=(podman)
PODMAN_GLOBAL_ARGS=()
PODMAN_BUILD_ARGS=()
IS_SINGLE_UID=0
USING_HOST_EXEC=0

setup_podman_backend() {
  if [[ "${TYPING_FREEX_HOST_PODMAN:-0}" == "1" ]] && command -v distrobox-host-exec >/dev/null 2>&1; then
    if distrobox-host-exec podman --version >/dev/null 2>&1 && distrobox-host-exec test -d "$ROOT_DIR" >/dev/null 2>&1; then
      PODMAN_RUNNER=(distrobox-host-exec podman)
      USING_HOST_EXEC=1
      return 0
    fi
  fi

  if ! command -v podman >/dev/null 2>&1; then
    echo "ERROR: 'podman' is not installed on the host." >&2
    exit 1
  fi
}

has_subid_entry() {
  local file="$1"
  local user_name uid_num
  user_name="$(id -un)"
  uid_num="$(id -u)"

  if [[ "$USING_HOST_EXEC" == "1" ]]; then
    distrobox-host-exec grep -Eq "^(${user_name}|${uid_num}):[0-9]+:[0-9]+" "$file" >/dev/null 2>&1
    return $?
  fi

  [[ -r "$file" ]] || return 1
  grep -Eq "^(${user_name}|${uid_num}):[0-9]+:[0-9]+" "$file"
}

detect_storage_mode() {
  if [[ "${TYPING_FREEX_PODMAN_FORCE_SUBID:-0}" == "1" ]]; then
    return 0
  fi

  if ! has_subid_entry /etc/subuid || ! has_subid_entry /etc/subgid; then
    IS_SINGLE_UID=1
    PODMAN_GLOBAL_ARGS=(--storage-opt overlay.ignore_chown_errors=true)
    PODMAN_BUILD_ARGS=(--build-arg APT_SINGLE_UID=1)
    echo "[podman-dev] Notice: /etc/subuid or /etc/subgid has no mapping for '$(id -un)'." >&2
    echo "[podman-dev] Using single-UID fallback (overlay.ignore_chown_errors=true)." >&2
    echo "[podman-dev] For full multi-UID isolation on bare-metal host, run:" >&2
    echo "[podman-dev]   sudo usermod --add-subuids 100000-165535 --add-subgids 100000-165535 $(id -un) && podman system migrate" >&2
  fi
}

podman_cmd() {
  "${PODMAN_RUNNER[@]}" "${PODMAN_GLOBAL_ARGS[@]}" "$@"
}

build_target_image() {
  local target="$1"
  local tag="$2"
  podman_cmd build \
    --target "$target" \
    --build-arg "DEV_UID=$(id -u)" \
    --build-arg "DEV_GID=$(id -g)" \
    "${PODMAN_BUILD_ARGS[@]}" \
    -t "$tag" \
    -f Containerfile .
}

build_dev_image() {
  build_target_image dev "$DEV_IMAGE"
}

build_portable_image() {
  build_target_image portable-builder "$PORTABLE_IMAGE"
}

ensure_volumes() {
  local vol
  for vol in \
    typing_freex_node_modules \
    typing_freex_target \
    typing_freex_pnpm_store \
    typing_freex_cargo_home \
    typing_freex_app_data; do
    if ! podman_cmd volume exists "$vol" >/dev/null 2>&1; then
      podman_cmd volume create "$vol" >/dev/null
    fi
  done
}

collect_gui_podman_args() {
  GUI_ARGS=()
  local runtime_dir="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
  local container_runtime="/tmp/xdg-runtime"

  GUI_ARGS+=(-e "XDG_RUNTIME_DIR=${container_runtime}")

  if [[ -n "${WAYLAND_DISPLAY:-}" && -S "${runtime_dir}/${WAYLAND_DISPLAY}" ]]; then
    GUI_ARGS+=(
      -e "WAYLAND_DISPLAY=${WAYLAND_DISPLAY}"
      -v "${runtime_dir}/${WAYLAND_DISPLAY}:${container_runtime}/${WAYLAND_DISPLAY}:ro"
    )
  fi

  if [[ -n "${DISPLAY:-}" && -d /tmp/.X11-unix ]]; then
    GUI_ARGS+=(
      -e "DISPLAY=${DISPLAY}"
      -v "/tmp/.X11-unix:/tmp/.X11-unix:ro"
    )
  fi

  if [[ -n "${XAUTHORITY:-}" && -f "${XAUTHORITY}" ]]; then
    GUI_ARGS+=(
      -e "XAUTHORITY=/tmp/.Xauthority"
      -v "${XAUTHORITY}:/tmp/.Xauthority:ro"
    )
  fi

  if [[ -S "${runtime_dir}/pipewire-0" ]]; then
    GUI_ARGS+=(
      -e "PIPEWIRE_REMOTE=pipewire-0"
      -v "${runtime_dir}/pipewire-0:${container_runtime}/pipewire-0:ro"
    )
  fi

  if [[ -S "${runtime_dir}/pulse/native" ]]; then
    GUI_ARGS+=(
      -e "PULSE_SERVER=unix:${container_runtime}/pulse/native"
      -v "${runtime_dir}/pulse/native:${container_runtime}/pulse/native:ro"
    )
  fi

  if [[ -S "${runtime_dir}/bus" ]]; then
    GUI_ARGS+=(
      -e "DBUS_SESSION_BUS_ADDRESS=unix:path=${container_runtime}/bus"
      -v "${runtime_dir}/bus:${container_runtime}/bus:ro"
    )
  fi

  if [[ -d /dev/dri ]]; then
    GUI_ARGS+=(--device /dev/dri:/dev/dri)
  fi

  if [[ -d /dev/snd ]]; then
    GUI_ARGS+=(--device /dev/snd:/dev/snd)
  fi

  if [[ -f /proc/driver/nvidia/version ]]; then
    GUI_ARGS+=(
      -e "WEBKIT_DMABUF_RENDERER_FORCE_SHM=1"
      -e "__NV_DISABLE_EXPLICIT_SYNC=1"
    )
  fi
}

append_runtime_isolation_args() {
  local -n target_args="$1"
  local with_gui="$2"
  local publish_ports="$3"

  if [[ "$with_gui" == "true" && -e /dev/mqueue ]]; then
    target_args+=(--ipc=host)
  else
    target_args+=(--ipc=private)
  fi

  if [[ "$IS_SINGLE_UID" == "1" ]]; then
    target_args+=(--user 0:0 --network=host)
  else
    target_args+=(--userns=keep-id)
    if [[ "$publish_ports" == "true" ]]; then
      target_args+=(
        -p "127.0.0.1:1420:1420"
        -p "127.0.0.1:1421:1421"
        -p "127.0.0.1:9223:9223"
      )
    fi
  fi
}

run_in_ephemeral_dev() {
  local with_gui="$1"
  shift
  ensure_volumes

  if ! podman_cmd image exists "$DEV_IMAGE" >/dev/null 2>&1; then
    build_dev_image
  fi

  local tty_flags=(-i)
  if [[ -t 0 && -t 1 ]]; then
    tty_flags=(-it)
  fi

  local run_args=(
    --rm "${tty_flags[@]}"
    --security-opt label=disable
    -v "${ROOT_DIR}:/workspace:Z"
    -v "typing_freex_node_modules:/workspace/node_modules"
    -v "typing_freex_target:/workspace/src-tauri/target"
    -v "typing_freex_pnpm_store:/pnpm-store"
    -v "typing_freex_cargo_home:/cargo"
    -v "typing_freex_app_data:/home/dev/.local/share"
    -e "CARGO_HOME=/cargo"
    -e "PNPM_STORE_DIR=/pnpm-store"
    -e "npm_config_store_dir=/pnpm-store"
    -e "TAURI_DEV_HOST=0.0.0.0"
    -e "CARGO_TERM_COLOR=always"
    -w /workspace
  )
  append_runtime_isolation_args run_args "$with_gui" true

  if [[ "$with_gui" == "true" ]]; then
    collect_gui_podman_args
    run_args+=("${GUI_ARGS[@]}")
  fi

  podman_cmd run "${run_args[@]}" "$DEV_IMAGE" "$@"
}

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

usage() {
  cat <<'EOF'
Usage: scripts/podman-dev.sh <command> [args...]

Commands:
  build             Build the rootless dev container image (ubuntu:24.04)
  up                Start long-lived dev container via podman compose
  down              Stop dev container via podman compose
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
  clean             Remove dev container and cached Podman volumes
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
    build_dev_image
    podman_cmd compose -f compose.yaml up -d
    ;;
  down)
    podman_cmd compose -f compose.yaml down
    ;;
  shell)
    run_in_ephemeral_dev true bash
    ;;
  install)
    run_in_ephemeral_dev false bash -lc 'pnpm install --frozen-lockfile && pnpm exec svelte-kit sync'
    ;;
  gate)
    run_in_ephemeral_dev false bash -lc '
      set -euo pipefail
      if [[ ! -d node_modules/.pnpm ]]; then
        pnpm install --frozen-lockfile
      fi
      pnpm exec svelte-kit sync
      pnpm typecheck
      pnpm lint
      pnpm test
      pnpm run check:i18n
      pnpm build
      pnpm run check:budget
      pnpm run check:version
      pnpm run license:check
      cargo check --manifest-path src-tauri/Cargo.toml --locked
      cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings
      cargo test --manifest-path src-tauri/Cargo.toml --locked
    '
    ;;
  dev)
    run_in_ephemeral_dev false bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile && pnpm exec svelte-kit sync; fi
      pnpm dev
    '
    ;;
  tauri)
    run_in_ephemeral_dev true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile && pnpm exec svelte-kit sync; fi
      pnpm tauri dev
    '
    ;;
  tauri-release)
    run_in_ephemeral_dev true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile && pnpm exec svelte-kit sync; fi
      pnpm tauri dev --release
    '
    ;;
  tauri-mcp)
    run_in_ephemeral_dev true bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile && pnpm exec svelte-kit sync; fi
      pnpm tauri:mcp
    '
    ;;
  pnpm)
    if [[ $# -eq 0 ]]; then
      echo "ERROR: 'pnpm' requires arguments, e.g. ./scripts/podman-dev.sh pnpm tauri dev --release" >&2
      exit 1
    fi
    WITH_GUI=false
    if is_gui_pnpm_command "${1:-}" "${2:-}"; then
      WITH_GUI=true
    fi
    run_in_ephemeral_dev "$WITH_GUI" bash -lc '
      if [[ ! -d node_modules/.pnpm ]]; then pnpm install --frozen-lockfile && pnpm exec svelte-kit sync; fi
      exec pnpm "$@"
    ' _ "$@"
    ;;
  cargo)
    if [[ $# -eq 0 ]]; then
      echo "ERROR: 'cargo' requires arguments, e.g. ./scripts/podman-dev.sh cargo test --locked" >&2
      exit 1
    fi
    run_in_ephemeral_dev false cargo "$@"
    ;;
  exec)
    if [[ $# -eq 0 ]]; then
      echo "ERROR: 'exec' requires a command, e.g. ./scripts/podman-dev.sh exec bash -lc \"pnpm test\"" >&2
      exit 1
    fi
    run_in_ephemeral_dev true "$@"
    ;;
  build-portable)
    ensure_volumes
    build_portable_image
    tty_flags=(-i)
    if [[ -t 0 && -t 1 ]]; then
      tty_flags=(-it)
    fi
    portable_args=(
      --rm "${tty_flags[@]}"
      --security-opt label=disable
      -v "${ROOT_DIR}:/workspace:Z"
      -v "typing_freex_node_modules:/workspace/node_modules"
      -v "typing_freex_target:/workspace/src-tauri/target"
      -v "typing_freex_pnpm_store:/pnpm-store"
      -v "typing_freex_cargo_home:/cargo"
      -e "CARGO_HOME=/cargo"
      -e "PNPM_STORE_DIR=/pnpm-store"
      -e "npm_config_store_dir=/pnpm-store"
      -w /workspace
    )
    append_runtime_isolation_args portable_args false false
    podman_cmd run "${portable_args[@]}" \
      "$PORTABLE_IMAGE" \
      bash -lc 'pnpm install --frozen-lockfile && bash scripts/ci/build-gnu-linux.sh appimage,deb raw-artifacts'
    ;;
  clean)
    podman_cmd rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
    podman_cmd volume rm -f \
      typing_freex_node_modules \
      typing_freex_target \
      typing_freex_pnpm_store \
      typing_freex_cargo_home \
      typing_freex_app_data >/dev/null 2>&1 || true
    ;;
  *)
    echo "ERROR: Unknown command '${CMD}'." >&2
    usage >&2
    exit 1
    ;;
esac
