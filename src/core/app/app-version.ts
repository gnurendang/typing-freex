/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Normalizes a raw version string (stripping whitespace and optional leading `v`).
 */
export function normalizeAppVersion(raw: string | undefined): string {
  if (typeof raw !== 'string') return '0.0.0';
  const cleaned = raw.trim().replace(/^v+/i, '');
  return cleaned.length > 0 ? cleaned : '0.0.0';
}

/**
 * Formats a normalized version into a canonical `vX.Y.Z` tag.
 */
export function formatAppVersionTag(raw: string | undefined): string {
  return `v${normalizeAppVersion(raw)}`;
}

/**
 * Single Source of Truth build-time application version injected from `package.json`.
 */
export const APP_VERSION: string = normalizeAppVersion(
  typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : undefined,
);

/**
 * Canonical `vX.Y.Z` display tag synchronized at build time.
 */
export const APP_VERSION_TAG: string = formatAppVersionTag(APP_VERSION);
