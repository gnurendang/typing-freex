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
# Stage 1 (UNIX Pipeline): Environment, Distrobox host-exec, and storage mode detector.
# Automatically selects `distrobox-host-exec podman` when executed inside Distrobox
# and bare `podman` when executed directly on a native host OS.

EXEC_CONTEXT="host"
USING_HOST_EXEC=0
HOST_PODMAN_SYMLINKED=0
PODMAN_RUNNER=(podman)
PODMAN_GLOBAL_ARGS=()
PODMAN_BUILD_ARGS=()
IS_SINGLE_UID=0
STORAGE_OPTS=""
TYPING_FREEX_USERNS_MODE="keep-id"
HOST_ROOT_DIR=""

is_distrobox_env() {
  [[ "${TYPING_FREEX_IN_CONTAINER:-0}" != "1" ]] || return 1
  [[ -f /run/.containerenv || -f /.dockerenv ]] || return 1
  [[ -n "${CONTAINER_ID:-}" || -n "${DISTROBOX_ENTER_PATH:-}" ]] || return 1
  command -v distrobox-host-exec >/dev/null 2>&1
}

podman_is_host_exec_symlink() {
  command -v podman >/dev/null 2>&1 || return 1
  local podman_bin resolved_podman resolved_host_exec
  podman_bin="$(command -v podman)"
  resolved_podman="$(readlink -f "$podman_bin" 2>/dev/null || printf '%s' "$podman_bin")"
  resolved_host_exec="$(readlink -f "$(command -v distrobox-host-exec)" 2>/dev/null || true)"
  [[ -n "$resolved_host_exec" && "$resolved_podman" == "$resolved_host_exec" ]] || [[ "$resolved_podman" == */distrobox-host-exec ]]
}

detect_execution_context() {
  if [[ "${TYPING_FREEX_IN_CONTAINER:-0}" == "1" ]]; then
    EXEC_CONTEXT="in-container"
  elif is_distrobox_env; then
    EXEC_CONTEXT="distrobox"
  else
    EXEC_CONTEXT="host"
  fi
}

host_exec() {
  if [[ "$USING_HOST_EXEC" == "1" ]]; then
    distrobox-host-exec "$@"
  else
    "$@"
  fi
}

host_test() {
  local flag="$1"
  local target="$2"
  if [[ "$USING_HOST_EXEC" == "1" ]]; then
    distrobox-host-exec test "$flag" "$target" >/dev/null 2>&1
  else
    test "$flag" "$target"
  fi
}

resolve_host_path() {
  local candidate="$1"
  local test_flag="${2:--e}"
  [[ -n "$candidate" ]] || return 1

  if host_test "$test_flag" "$candidate"; then
    printf '%s\n' "$candidate"
    return 0
  fi

  if [[ "$USING_HOST_EXEC" == "1" && "$candidate" == /run/host/* ]]; then
    local stripped="${candidate#/run/host}"
    if host_test "$test_flag" "$stripped"; then
      printf '%s\n' "$stripped"
      return 0
    fi
  fi

  return 1
}

setup_podman_backend() {
  detect_execution_context
  local mode="${TYPING_FREEX_HOST_PODMAN:-auto}"

  case "$mode" in
    1|true|TRUE)
      if ! command -v distrobox-host-exec >/dev/null 2>&1; then
        echo "ERROR: TYPING_FREEX_HOST_PODMAN=${mode}, but 'distrobox-host-exec' was not found in PATH." >&2
        exit 1
      fi
      USING_HOST_EXEC=1
      if podman_is_host_exec_symlink; then
        HOST_PODMAN_SYMLINKED=1
        PODMAN_RUNNER=(podman)
      else
        PODMAN_RUNNER=(distrobox-host-exec podman)
      fi
      if ! "${PODMAN_RUNNER[@]}" --version >/dev/null 2>&1; then
        echo "ERROR: Host 'podman' is unavailable via distrobox-host-exec." >&2
        exit 1
      fi
      ;;
    0|false|FALSE)
      USING_HOST_EXEC=0
      if ! command -v podman >/dev/null 2>&1; then
        echo "ERROR: 'podman' is not installed in the current environment." >&2
        exit 1
      fi
      PODMAN_RUNNER=(podman)
      ;;
    auto|"")
      if [[ "$EXEC_CONTEXT" == "distrobox" ]]; then
        USING_HOST_EXEC=1
        if podman_is_host_exec_symlink; then
          HOST_PODMAN_SYMLINKED=1
          PODMAN_RUNNER=(podman)
        else
          PODMAN_RUNNER=(distrobox-host-exec podman)
        fi
        if ! "${PODMAN_RUNNER[@]}" --version >/dev/null 2>&1; then
          echo "ERROR: Distrobox detected (CONTAINER_ID=${CONTAINER_ID:-unknown}), but host 'podman' is not installed or unreachable via distrobox-host-exec." >&2
          exit 1
        fi
      else
        if [[ "$EXEC_CONTEXT" == "in-container" ]] && ! command -v podman >/dev/null 2>&1; then
          echo "ERROR: Already running inside Typing FreeX container (TYPING_FREEX_IN_CONTAINER=1); run pnpm/cargo directly." >&2
          exit 1
        fi
        USING_HOST_EXEC=0
        if ! command -v podman >/dev/null 2>&1; then
          echo "ERROR: 'podman' is not installed on the host." >&2
          exit 1
        fi
        PODMAN_RUNNER=(podman)
      fi
      ;;
    *)
      echo "ERROR: Invalid TYPING_FREEX_HOST_PODMAN='${mode}'. Expected: auto | 1 | 0." >&2
      exit 1
      ;;
  esac

  HOST_ROOT_DIR="$(resolve_host_path "$ROOT_DIR" -d || true)"
  if [[ -z "$HOST_ROOT_DIR" ]]; then
    echo "ERROR: Project directory '${ROOT_DIR}' is not accessible on the target Podman host." >&2
    exit 1
  fi
}

has_subid_entry() {
  local file="$1"
  local user_name uid_num
  user_name="$(id -un)"
  uid_num="$(id -u)"

  if [[ "$USING_HOST_EXEC" == "1" ]]; then
    host_exec grep -Eq "^(${user_name}|${uid_num}):[0-9]+:[0-9]+" "$file" >/dev/null 2>&1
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
    STORAGE_OPTS="overlay.ignore_chown_errors=true"
    PODMAN_GLOBAL_ARGS=(--storage-opt "$STORAGE_OPTS")
    PODMAN_BUILD_ARGS=(--build-arg APT_SINGLE_UID=1)
    TYPING_FREEX_USERNS_MODE=""
    if [[ "${TYPING_FREEX_PODMAN_QUIET:-0}" != "1" ]]; then
      echo "[podman-dev] Notice: /etc/subuid or /etc/subgid has no mapping for '$(id -un)'." >&2
      echo "[podman-dev] Using single-UID fallback (overlay.ignore_chown_errors=true)." >&2
      echo "[podman-dev] For full multi-UID isolation on bare-metal host, run:" >&2
      echo "[podman-dev]   sudo usermod --add-subuids 100000-165535 --add-subgids 100000-165535 $(id -un) && podman system migrate" >&2
    fi
  fi
}

podman_cmd() {
  "${PODMAN_RUNNER[@]}" "${PODMAN_GLOBAL_ARGS[@]}" "$@"
}

podman_compose_cmd() {
  local compose_env=()
  if [[ -n "$STORAGE_OPTS" ]]; then
    compose_env+=(STORAGE_OPTS="$STORAGE_OPTS")
  fi
  if [[ -n "${TYPING_FREEX_USERNS_MODE:-}" ]]; then
    compose_env+=(TYPING_FREEX_USERNS_MODE="$TYPING_FREEX_USERNS_MODE")
  fi

  if [[ "$USING_HOST_EXEC" == "1" && "$HOST_PODMAN_SYMLINKED" == "0" ]]; then
    distrobox-host-exec env "${compose_env[@]}" podman compose "$@"
  elif [[ ${#compose_env[@]} -gt 0 ]]; then
    env "${compose_env[@]}" "${PODMAN_RUNNER[@]}" compose "$@"
  else
    "${PODMAN_RUNNER[@]}" compose "$@"
  fi
}
