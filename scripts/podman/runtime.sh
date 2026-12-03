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
# Stage 3 (UNIX Pipeline): Container image builds, named volume isolation,
# Compose/ephemeral lifecycle, portable AppImage/DEB builder, and diagnostics.

DEV_IMAGE="${TYPING_FREEX_DEV_IMAGE:-localhost/typing-freex-dev:24.04}"
PORTABLE_IMAGE="${TYPING_FREEX_PORTABLE_IMAGE:-localhost/typing-freex-portable:22.04}"
CONTAINER_NAME="typing-freex-dev"

PIN_NODE_VERSION="24.18.0"
PIN_PNPM_VERSION="12.11.2"

read_toolchain_pins() {
  if [[ -f "${ROOT_DIR}/.node-version" ]]; then
    local raw_node
    IFS= read -r raw_node < "${ROOT_DIR}/.node-version" || true
    raw_node="${raw_node//[[:space:]]/}"
    if [[ -n "$raw_node" ]]; then
      PIN_NODE_VERSION="$raw_node"
    fi
  fi

  if [[ -f "${ROOT_DIR}/package.json" ]]; then
    local line
    while IFS= read -r line; do
      if [[ "$line" =~ \"packageManager\"[[:space:]]*:[[:space:]]*\"pnpm@([^\"]+)\" ]]; then
        PIN_PNPM_VERSION="${BASH_REMATCH[1]}"
        break
      fi
    done < "${ROOT_DIR}/package.json"
  fi
}

build_target_image() {
  local target="$1"
  local tag="$2"
  read_toolchain_pins
  podman_cmd build \
    --target "$target" \
    --build-arg "DEV_UID=$(id -u)" \
    --build-arg "DEV_GID=$(id -g)" \
    --build-arg "NODE_VERSION=${PIN_NODE_VERSION}" \
    --build-arg "PNPM_VERSION=${PIN_PNPM_VERSION}" \
    "${PODMAN_BUILD_ARGS[@]}" \
    -t "$tag" \
    -f "${HOST_ROOT_DIR}/Containerfile" \
    "${HOST_ROOT_DIR}"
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
    typing_freex_target_portable \
    typing_freex_pnpm_store \
    typing_freex_cargo_home \
    typing_freex_app_data; do
    if ! podman_cmd volume exists "$vol" >/dev/null 2>&1; then
      podman_cmd volume create "$vol" >/dev/null
    fi
  done
}

append_runtime_isolation_args() {
  local -n target_args="$1"
  local with_gui="$2"
  local publish_ports="$3"

  if [[ "$with_gui" == "true" ]] && host_test -e /dev/mqueue; then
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
  local publish_ports="$2"
  shift 2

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
    -v "${HOST_ROOT_DIR}:/workspace"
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
  append_runtime_isolation_args run_args "$with_gui" "$publish_ports"

  if [[ "$with_gui" == "true" ]]; then
    collect_gui_podman_args
    run_args+=("${GUI_ARGS[@]}")
  fi

  podman_cmd run "${run_args[@]}" "$DEV_IMAGE" "$@"
}

compose_up() {
  ensure_volumes
  build_dev_image

  if [[ "$IS_SINGLE_UID" == "0" ]] && podman_compose_cmd version >/dev/null 2>&1; then
    podman_compose_cmd -f "${HOST_ROOT_DIR}/compose.yaml" up -d
    return 0
  fi

  local up_args=(
    -d --replace
    --name "$CONTAINER_NAME"
    --security-opt label=disable
    -v "${HOST_ROOT_DIR}:/workspace"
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
  append_runtime_isolation_args up_args false true
  podman_cmd run "${up_args[@]}" "$DEV_IMAGE" sleep infinity
}

compose_down() {
  if [[ "$IS_SINGLE_UID" == "0" ]] && podman_compose_cmd version >/dev/null 2>&1; then
    podman_compose_cmd -f "${HOST_ROOT_DIR}/compose.yaml" down
  else
    podman_cmd rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
  fi
}

run_portable_build() {
  ensure_volumes
  build_portable_image

  local tty_flags=(-i)
  if [[ -t 0 && -t 1 ]]; then
    tty_flags=(-it)
  fi

  local portable_args=(
    --rm "${tty_flags[@]}"
    --security-opt label=disable
    -v "${HOST_ROOT_DIR}:/workspace"
    -v "typing_freex_node_modules:/workspace/node_modules"
    -v "typing_freex_target_portable:/workspace/src-tauri/target"
    -v "typing_freex_pnpm_store:/pnpm-store"
    -v "typing_freex_cargo_home:/cargo"
    -e "HOME=/tmp/portable-home"
    -e "XDG_CACHE_HOME=/tmp/portable-home/.cache"
    -e "XDG_DATA_HOME=/tmp/portable-home/.local/share"
    -e "CARGO_HOME=/cargo"
    -e "PNPM_STORE_DIR=/pnpm-store"
    -e "npm_config_store_dir=/pnpm-store"
    -w /workspace
  )
  append_runtime_isolation_args portable_args false false

  podman_cmd run "${portable_args[@]}" \
    "$PORTABLE_IMAGE" \
    bash -lc 'mkdir -p /tmp/portable-home && pnpm install --frozen-lockfile && bash scripts/ci/build-gnu-linux.sh appimage,deb raw-artifacts'
}

clean_container_state() {
  podman_cmd rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true
  podman_cmd volume rm -f \
    typing_freex_node_modules \
    typing_freex_target \
    typing_freex_target_portable \
    typing_freex_pnpm_store \
    typing_freex_cargo_home \
    typing_freex_app_data >/dev/null 2>&1 || true
}

print_podman_doctor() {
  read_toolchain_pins
  local compose_status="unavailable (native podman fallback)"
  if podman_compose_cmd version >/dev/null 2>&1; then
    compose_status="available"
  fi
  local dev_img_status="missing"
  if podman_cmd image exists "$DEV_IMAGE" >/dev/null 2>&1; then
    dev_img_status="present"
  fi

  collect_gui_podman_args
  cat <<EOF
Typing FreeX Podman Diagnostics
  context          : ${EXEC_CONTEXT}
  using_host_exec  : ${USING_HOST_EXEC} (symlinked=${HOST_PODMAN_SYMLINKED})
  podman_runner    : ${PODMAN_RUNNER[*]}
  host_root_dir    : ${HOST_ROOT_DIR}
  storage_mode     : $([[ "$IS_SINGLE_UID" == "1" ]] && echo "single-uid fallback (overlay.ignore_chown_errors=true)" || echo "multi-uid (userns=keep-id)")
  compose_provider : ${compose_status}
  dev_image        : ${DEV_IMAGE} (${dev_img_status})
  toolchain_pins   : node=${PIN_NODE_VERSION}, pnpm=${PIN_PNPM_VERSION}
  gui_passthrough  : ${#GUI_ARGS[@]} args
EOF
}
