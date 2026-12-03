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
# Stage 2 (UNIX Pipeline): Wayland, X11, PipeWire, PulseAudio, D-Bus, DRI, and NVIDIA passthrough.
# Resolves socket and device paths against the active Podman execution host via env-detect.sh.

GUI_ARGS=()

collect_gui_podman_args() {
  GUI_ARGS=()
  local runtime_dir="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
  local container_runtime="/tmp/xdg-runtime"
  local resolved_path=""

  GUI_ARGS+=(-e "XDG_RUNTIME_DIR=${container_runtime}")

  if [[ -n "${WAYLAND_DISPLAY:-}" ]]; then
    resolved_path="$(resolve_host_path "${runtime_dir}/${WAYLAND_DISPLAY}" -S || true)"
    if [[ -n "$resolved_path" ]]; then
      GUI_ARGS+=(
        -e "WAYLAND_DISPLAY=${WAYLAND_DISPLAY}"
        -v "${resolved_path}:${container_runtime}/${WAYLAND_DISPLAY}:ro"
      )
    fi
  fi

  if [[ -n "${DISPLAY:-}" ]]; then
    resolved_path="$(resolve_host_path /tmp/.X11-unix -d || true)"
    if [[ -n "$resolved_path" ]]; then
      GUI_ARGS+=(
        -e "DISPLAY=${DISPLAY}"
        -v "${resolved_path}:/tmp/.X11-unix:ro"
      )
    fi
  fi

  if [[ -n "${XAUTHORITY:-}" ]]; then
    resolved_path="$(resolve_host_path "${XAUTHORITY}" -f || true)"
    if [[ -n "$resolved_path" ]]; then
      GUI_ARGS+=(
        -e "XAUTHORITY=/tmp/.Xauthority"
        -v "${resolved_path}:/tmp/.Xauthority:ro"
      )
    fi
  fi

  resolved_path="$(resolve_host_path "${runtime_dir}/pipewire-0" -S || true)"
  if [[ -n "$resolved_path" ]]; then
    GUI_ARGS+=(
      -e "PIPEWIRE_REMOTE=pipewire-0"
      -v "${resolved_path}:${container_runtime}/pipewire-0:ro"
    )
  fi

  resolved_path="$(resolve_host_path "${runtime_dir}/pulse/native" -S || true)"
  if [[ -n "$resolved_path" ]]; then
    GUI_ARGS+=(
      -e "PULSE_SERVER=unix:${container_runtime}/pulse/native"
      -v "${resolved_path}:${container_runtime}/pulse/native:ro"
    )
  fi

  resolved_path="$(resolve_host_path "${runtime_dir}/bus" -S || true)"
  if [[ -n "$resolved_path" ]]; then
    GUI_ARGS+=(
      -e "DBUS_SESSION_BUS_ADDRESS=unix:path=${container_runtime}/bus"
      -v "${resolved_path}:${container_runtime}/bus:ro"
    )
  fi

  if host_test -d /dev/dri; then
    GUI_ARGS+=(--device /dev/dri:/dev/dri)
  fi

  if host_test -d /dev/snd; then
    GUI_ARGS+=(--device /dev/snd:/dev/snd)
  fi

  if host_test -f /proc/driver/nvidia/version; then
    GUI_ARGS+=(
      -e "WEBKIT_DMABUF_RENDERER_FORCE_SHM=1"
      -e "__NV_DISABLE_EXPLICIT_SYNC=1"
    )
  fi
}
