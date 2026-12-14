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
 * Canonical External URL Allowlist Policy (UNIX Rule of Separation).
 * Single Source of Truth shared across Donate and Update modules.
 * Pure module: zero Svelte, DOM, or Tauri runtime dependencies.
 */

export const DONATE_TRAKTEER_URL = 'https://trakteer.id/gnurendang' as const;
export const OFFICIAL_DOWNLOAD_URL = 'https://typing-freex.unix.my.id/download/' as const;
export const GITHUB_RELEASES_URL = 'https://github.com/gnurendang/typing-freex/releases' as const;

export const ALLOWED_EXTERNAL_URLS = [
  DONATE_TRAKTEER_URL,
  OFFICIAL_DOWNLOAD_URL,
  GITHUB_RELEASES_URL,
] as const;

export type AllowedExternalUrl = (typeof ALLOWED_EXTERNAL_URLS)[number];

/**
 * Trims whitespace and returns the canonical allowlisted external URL if exact-matched,
 * or `null` otherwise. Prevents arbitrary domain/scheme launching.
 */
export function resolveAllowedExternalUrl(rawUrl: string): AllowedExternalUrl | null {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  for (const allowed of ALLOWED_EXTERNAL_URLS) {
    if (trimmed === allowed) {
      return allowed;
    }
  }
  return null;
}

/**
 * Pure predicate verifying whether a URL is strictly inside the compile-time allowlist.
 */
export function isAllowedExternalUrl(rawUrl: string): rawUrl is AllowedExternalUrl {
  return resolveAllowedExternalUrl(rawUrl) !== null;
}
