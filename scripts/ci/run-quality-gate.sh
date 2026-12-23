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
# Modular Quality Gate UNIX pipeline runner (Single Source of Truth).
# Stages:
#   meta     - lockfile guard, shell syntax check, version parity, AGPL-3.0 headers
#   frontend - lint, typecheck (includes svelte-kit sync), check:i18n, test, build, check:budget:ci
#   rust     - cargo check, clippy (-D warnings), cargo test (--locked)
#   all      - runs meta -> frontend -> rust sequentially
#
# Usage:
#   scripts/ci/run-quality-gate.sh [--stage meta|frontend|rust|all] [--skip-license]

set -euo pipefail

STAGE="all"
SKIP_LICENSE=false

usage() {
  cat <<'EOF'
Usage: scripts/ci/run-quality-gate.sh [OPTIONS]

Options:
  --stage <name>    Stage to execute: meta | frontend | rust | all (default: all)
  --skip-license    Skip AGPL-3.0 header verification in the meta stage
  -h, --help        Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --stage)
      STAGE="${2:-}"
      shift 2
      ;;
    --skip-license)
      SKIP_LICENSE=true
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
cd "$ROOT_DIR"

run_meta_stage() {
  if [[ -f "package-lock.json" || -f "yarn.lock" ]]; then
    echo "ERROR: Foreign lockfile found! Typing FreeX strictly requires PNPM." >&2
    exit 1
  fi

  bash -n scripts/sync-version.sh
  bash -n scripts/podman-dev.sh
  bash -n scripts/podman-env.sh
  local script_file
  for script_file in scripts/podman/*.sh scripts/ci/*.sh scripts/brand/*.sh; do
    bash -n "$script_file"
  done

  bash scripts/sync-version.sh --check
  node scripts/ci/verify-workflows.mjs
  bash scripts/ci/verify-flatpak-preflight.sh --metadata-only
  pnpm run check:icons

  if [[ "$SKIP_LICENSE" != "true" ]]; then
    bash scripts/ci/check-license.sh --check
  fi
}

run_frontend_stage() {
  pnpm run gate:frontend
}

run_rust_stage() {
  bash "${SCRIPT_DIR}/resolve-rust-deps.sh" --check-lock
  cargo check --manifest-path src-tauri/Cargo.toml --locked
  cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings
  cargo test --manifest-path src-tauri/Cargo.toml --locked
}

case "$STAGE" in
  meta)
    run_meta_stage
    ;;
  frontend)
    run_frontend_stage
    ;;
  rust)
    run_rust_stage
    ;;
  all)
    run_meta_stage
    run_frontend_stage
    run_rust_stage
    ;;
  *)
    echo "ERROR: Unknown stage '${STAGE}'. Expected: meta | frontend | rust | all." >&2
    exit 1
    ;;
esac
