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
# Configures deterministic reproducible build flags per target triple/architecture:
#   - SOURCE_DATE_EPOCH from last commit timestamp
#   - Architecture-safe target-cpu (x86-64 v1 baseline vs apple-m1 for ARM64)
#   - Path sanitization (--remap-path-prefix) for workspace and Cargo registry
#
# Usage:
#   scripts/ci/configure-build-env.sh <target-triple> [--github-env]

set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "Usage: $0 <target-triple> [--github-env]" >&2
  exit 1
fi

TARGET_TRIPLE="$1"
WRITE_GH_ENV="${2:-}"

COMMIT_EPOCH="$(git log -1 --pretty=%ct)"

case "$TARGET_TRIPLE" in
  aarch64-apple-darwin)
    CPU_FLAG="-C target-cpu=apple-m1"
    ;;
  x86_64-unknown-linux-gnu|x86_64-pc-windows-msvc|x86_64-apple-darwin)
    CPU_FLAG="-C target-cpu=x86-64"
    ;;
  *)
    echo "ERROR: Unsupported target triple '${TARGET_TRIPLE}'." >&2
    exit 1
    ;;
esac

WS_RAW="${GITHUB_WORKSPACE:-$(pwd)}"
if [[ "${RUNNER_OS:-}" == "Windows" || "$TARGET_TRIPLE" == *"windows"* ]]; then
  WS_NORM="${WS_RAW//\\//}"
  CARGO_BASE="${CARGO_HOME:-${USERPROFILE:-${HOME:-}}/.cargo}"
  CARGO_NORM="${CARGO_BASE//\\//}"
else
  WS_NORM="${WS_RAW}"
  CARGO_NORM="${CARGO_HOME:-${HOME:-}/.cargo}"
fi

RUSTFLAGS_VAL="${CPU_FLAG} --remap-path-prefix=${WS_NORM}=/workspace --remap-path-prefix=${CARGO_NORM}=/cargo"
USE_GLOBAL_RUSTFLAGS="true"

EXTRA_ENV_LINES=()
case "$TARGET_TRIPLE" in
  aarch64-apple-darwin)
    # Use target-scoped RUSTFLAGS so switching between arm64 and x86_64 never
    # invalidates shared host proc-macro & build-script artifacts in target/release.
    USE_GLOBAL_RUSTFLAGS="false"
    EXTRA_ENV_LINES+=(
      "CARGO_TARGET_AARCH64_APPLE_DARWIN_RUSTFLAGS=${RUSTFLAGS_VAL}"
      "CC_aarch64_apple_darwin=clang"
      "CXX_aarch64_apple_darwin=clang++"
      "CFLAGS_aarch64_apple_darwin=-arch arm64"
      "CXXFLAGS_aarch64_apple_darwin=-arch arm64"
      "CARGO_TARGET_AARCH64_APPLE_DARWIN_LINKER=clang"
    )
    ;;
  x86_64-apple-darwin)
    USE_GLOBAL_RUSTFLAGS="false"
    EXTRA_ENV_LINES+=(
      "CARGO_TARGET_X86_64_APPLE_DARWIN_RUSTFLAGS=${RUSTFLAGS_VAL}"
      "CC_x86_64_apple_darwin=clang"
      "CXX_x86_64_apple_darwin=clang++"
      "CFLAGS_x86_64_apple_darwin=-arch x86_64"
      "CXXFLAGS_x86_64_apple_darwin=-arch x86_64"
      "CARGO_TARGET_X86_64_APPLE_DARWIN_LINKER=clang"
    )
    ;;
esac

if [[ "$WRITE_GH_ENV" == "--github-env" && -n "${GITHUB_ENV:-}" ]]; then
  {
    echo "SOURCE_DATE_EPOCH=${COMMIT_EPOCH}"
    if [[ "$USE_GLOBAL_RUSTFLAGS" == "true" ]]; then
      echo "RUSTFLAGS=${RUSTFLAGS_VAL}"
    fi
    for line in "${EXTRA_ENV_LINES[@]}"; do
      echo "$line"
    done
  } >> "$GITHUB_ENV"
fi

printf 'SOURCE_DATE_EPOCH=%s\n' "$COMMIT_EPOCH"
if [[ "$USE_GLOBAL_RUSTFLAGS" == "true" ]]; then
  printf 'RUSTFLAGS=%s\n' "$RUSTFLAGS_VAL"
fi
for line in "${EXTRA_ENV_LINES[@]}"; do
  printf '%s\n' "$line"
done
