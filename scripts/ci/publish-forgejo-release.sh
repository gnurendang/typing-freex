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
# Idempotent Codeberg / Forgejo Release publisher via Forgejo REST API v1.
# Supports creating a new release (draft/prerelease) or updating an existing
# release by tag and replacing matching attachments cleanly without 409 conflicts.
#
# Required env:
#   FORGEJO_TOKEN, FORGEJO_SERVER_URL, FORGEJO_REPO, RELEASE_TAG, RELEASE_COMMIT_SHA
# Optional env:
#   IS_DRAFT (default: true), IS_PRERELEASE (default: false)
#
# Usage:
#   scripts/ci/publish-forgejo-release.sh <assets_dir> <release_body_file>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <assets_dir> <release_body_file>"
  exit 0
fi

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <assets_dir> <release_body_file>" >&2
  exit 1
fi

ASSETS_DIR="$1"
BODY_FILE="$2"

if [[ ! -d "$ASSETS_DIR" ]]; then
  echo "ERROR: Assets directory not found: ${ASSETS_DIR}" >&2
  exit 1
fi

if [[ ! -f "$BODY_FILE" ]]; then
  echo "ERROR: Release notes file not found: ${BODY_FILE}" >&2
  exit 1
fi

for var in FORGEJO_TOKEN FORGEJO_SERVER_URL FORGEJO_REPO RELEASE_TAG RELEASE_COMMIT_SHA; do
  if [[ -z "${!var:-}" ]]; then
    echo "ERROR: Required environment variable '${var}' is missing." >&2
    exit 1
  fi
done

API_BASE="${FORGEJO_SERVER_URL%/}/api/v1/repos/${FORGEJO_REPO}"

ENCODED_TAG="$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$RELEASE_TAG")"

PAYLOAD="$(node -e '
  const fs = require("fs");
  const body = fs.readFileSync(process.argv[1], "utf8");
  process.stdout.write(JSON.stringify({
    tag_name: process.env.RELEASE_TAG,
    target_commitish: process.env.RELEASE_COMMIT_SHA,
    name: "Typing FreeX " + process.env.RELEASE_TAG,
    body,
    draft: (process.env.IS_DRAFT || "true") === "true",
    prerelease: (process.env.IS_PRERELEASE || "false") === "true"
  }));
' "$BODY_FILE")"

RESP_BODY_FILE="$(mktemp)"
cleanup() {
  rm -f "$RESP_BODY_FILE"
}
trap cleanup EXIT

LOOKUP_STATUS="$(curl -sS -o "$RESP_BODY_FILE" -w '%{http_code}' \
  -H "Authorization: token ${FORGEJO_TOKEN}" \
  "${API_BASE}/releases/tags/${ENCODED_TAG}")"

RELEASE_ID=""
if [[ "$LOOKUP_STATUS" == "200" ]]; then
  RELEASE_ID="$(node -e '
    const data = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    if (!data.id) process.exit(1);
    process.stdout.write(String(data.id));
  ' "$RESP_BODY_FILE")"
  echo "Found existing Codeberg/Forgejo release ID ${RELEASE_ID} for ${RELEASE_TAG}; updating metadata..."

  PATCH_STATUS="$(curl -sS -o "$RESP_BODY_FILE" -w '%{http_code}' -X PATCH \
    "${API_BASE}/releases/${RELEASE_ID}" \
    -H "Authorization: token ${FORGEJO_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")"
  if [[ ! "$PATCH_STATUS" =~ ^2 ]]; then
    echo "ERROR: Failed to update release ${RELEASE_ID} (HTTP ${PATCH_STATUS}):" >&2
    cat "$RESP_BODY_FILE" >&2
    exit 1
  fi
elif [[ "$LOOKUP_STATUS" == "404" ]]; then
  CREATE_STATUS="$(curl -sS -o "$RESP_BODY_FILE" -w '%{http_code}' -X POST \
    "${API_BASE}/releases" \
    -H "Authorization: token ${FORGEJO_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")"
  if [[ ! "$CREATE_STATUS" =~ ^2 ]]; then
    echo "ERROR: Failed to create release for ${RELEASE_TAG} (HTTP ${CREATE_STATUS}):" >&2
    cat "$RESP_BODY_FILE" >&2
    exit 1
  fi
  RELEASE_ID="$(node -e '
    const data = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    if (!data.id) process.exit(1);
    process.stdout.write(String(data.id));
  ' "$RESP_BODY_FILE")"
  echo "Created Codeberg/Forgejo release ID ${RELEASE_ID} for ${RELEASE_TAG}."
else
  echo "ERROR: Unexpected HTTP ${LOOKUP_STATUS} checking release tag ${RELEASE_TAG}:" >&2
  cat "$RESP_BODY_FILE" >&2
  exit 1
fi

ASSETS_JSON="$(curl -fsSL \
  -H "Authorization: token ${FORGEJO_TOKEN}" \
  "${API_BASE}/releases/${RELEASE_ID}/assets")"

shopt -s nullglob
for asset in "${ASSETS_DIR}"/*; do
  [[ -f "$asset" ]] || continue
  fname="$(basename "$asset")"

  EXISTING_ASSET_ID="$(printf '%s' "$ASSETS_JSON" | node -e '
    const fs = require("fs");
    const target = process.argv[1];
    const items = JSON.parse(fs.readFileSync(0, "utf8"));
    const hit = Array.isArray(items) ? items.find((a) => a && a.name === target) : null;
    if (hit && hit.id) process.stdout.write(String(hit.id));
  ' "$fname")"

  if [[ -n "$EXISTING_ASSET_ID" ]]; then
    echo "Removing stale attachment ${fname} (ID ${EXISTING_ASSET_ID})..."
    curl -fsSL -X DELETE \
      -H "Authorization: token ${FORGEJO_TOKEN}" \
      "${API_BASE}/releases/${RELEASE_ID}/assets/${EXISTING_ASSET_ID}" >/dev/null
  fi

  ENCODED_NAME="$(node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$fname")"
  echo "Uploading ${fname}..."
  UPLOAD_STATUS="$(curl -sS -o "$RESP_BODY_FILE" -w '%{http_code}' -X POST \
    "${API_BASE}/releases/${RELEASE_ID}/assets?name=${ENCODED_NAME}" \
    -H "Authorization: token ${FORGEJO_TOKEN}" \
    -F "attachment=@${asset}")"

  if [[ ! "$UPLOAD_STATUS" =~ ^2 ]]; then
    echo "ERROR: Failed to upload asset '${fname}' (HTTP ${UPLOAD_STATUS}):" >&2
    cat "$RESP_BODY_FILE" >&2
    exit 1
  fi
done

echo "Codeberg/Forgejo release ${RELEASE_TAG} published successfully (ID ${RELEASE_ID})."
