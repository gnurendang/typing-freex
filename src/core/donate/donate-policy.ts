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
 * Pure Donate Policy & External URL Allowlist Validator (UNIX Rule of Separation).
 * Zero Svelte, DOM, or Tauri runtime dependencies.
 */

import {
  ALLOWED_EXTERNAL_URLS,
  type AllowedExternalUrl,
} from './donate-config';

export type DonateLaunchState = 'idle' | 'opening' | 'opened' | 'error';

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

/**
 * Resolves responsive QR image dimension classes for compact vs enlarged scan mode.
 */
export function resolveDonateQrDimensionClass(zoomed: boolean): string {
  return zoomed ? 'w-52 h-52 sm:w-60 sm:h-60' : 'w-36 h-36 sm:w-40 sm:h-40';
}
