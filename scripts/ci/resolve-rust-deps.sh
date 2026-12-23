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
# Modular Rust Dependency Resolver & Fail-Fast Lockfile Verifier (UNIX helper).
# Fixes sparse-index HTTP/2 curl [28] low-speed stalls (e.g. `system-configuration-sys`
# pulled transitively by `tauri-plugin-updater` -> `reqwest 0.13` -> `hyper-util`)
# without modifying global `.cargo/config.toml` or weakening CI hang detection.
#
# Modes:
#   --check-lock  Verify `src-tauri/Cargo.lock` matches `Cargo.toml` (fail-fast diagnostic)
#   --resolve     Resolve/update `Cargo.lock` via bounded HTTP/1.1 sparse retries
#   --verify      Strictly chained: --resolve && clippy --locked -D warnings && test --locked
#
# Options:
#   --git-index   Opt-in fallback to Cargo Git registry index (if sparse HTTP is blocked)
#   -h, --help    Show this help message
#
# Usage:
#   scripts/ci/resolve-rust-deps.sh [--check-lock|--resolve|--verify] [--git-index]

set -euo pipefail

MODE="verify"
USE_GIT_INDEX=false

usage() {
  cat <<'EOF'
Usage: scripts/ci/resolve-rust-deps.sh [--check-lock|--resolve|--verify] [--git-index]

Modes:
  --check-lock  Validate src-tauri/Cargo.lock against Cargo.toml with --locked
  --resolve     Update/check src-tauri/Cargo.lock using resilient HTTP/1.1 sparse retries
  --verify      Fail-fast pipeline: --resolve && clippy --locked -D warnings && test --locked

Options:
  --git-index   Opt-in fallback to Git index (CARGO_REGISTRIES_CRATES_IO_PROTOCOL=git)
  -h, --help    Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --check-lock)
      MODE="check-lock"
      shift
      ;;
    --resolve)
      MODE="resolve"
      shift
      ;;
    --verify)
      MODE="verify"
      shift
      ;;
    --git-index)
      USE_GIT_INDEX=true
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument '$1'." >&2
      usage >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
MANIFEST_PATH="src-tauri/Cargo.toml"
cd "$ROOT_DIR"

export CARGO_HTTP_MULTIPLEXING="false"
export CARGO_HTTP_LOW_SPEED_LIMIT="0"
export CARGO_HTTP_TIMEOUT="120"
export CARGO_NET_RETRY="5"

if [[ "$USE_GIT_INDEX" == "true" ]]; then
  export CARGO_REGISTRIES_CRATES_IO_PROTOCOL="git"
  export CARGO_NET_GIT_FETCH_WITH_CLI="true"
else
  export CARGO_REGISTRIES_CRATES_IO_PROTOCOL="sparse"
fi

run_check_lock() {
  if cargo metadata --manifest-path "$MANIFEST_PATH" --locked --format-version 1 > /dev/null; then
    echo "OK: src-tauri/Cargo.lock is synchronized with Cargo.toml."
    return 0
  fi

  echo "ERROR: src-tauri/Cargo.lock is out of sync with src-tauri/Cargo.toml." >&2
  echo "Run: bash scripts/ci/resolve-rust-deps.sh --verify" >&2
  return 1
}

run_resolve() {
  if [[ "$USE_GIT_INDEX" == "true" ]]; then
    echo "Resolving Rust dependencies via Cargo Git index (retries enabled)..."
  else
    echo "Resolving Rust dependencies via HTTP/1.1 sparse index (multiplexing=false, low-speed-limit=0, timeout=120s)..."
  fi

  bash "${SCRIPT_DIR}/retry.sh" --attempts 3 --delay 5 -- \
    cargo fetch --manifest-path "$MANIFEST_PATH"
  cargo check --manifest-path "$MANIFEST_PATH" --locked
}

run_verify() {
  run_resolve
  cargo clippy --manifest-path "$MANIFEST_PATH" --locked -- -D warnings
  cargo test --manifest-path "$MANIFEST_PATH" --locked
}

case "$MODE" in
  check-lock)
    run_check_lock
    ;;
  resolve)
    run_resolve
    ;;
  verify)
    run_verify
    ;;
esac
