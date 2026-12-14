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
  isAllowedExternalUrl,
  resolveAllowedExternalUrl,
} from '../external/external-url-policy';

export type DonateLaunchState = 'idle' | 'opening' | 'opened' | 'error';
export type DonateCopyState = 'idle' | 'copied' | 'error';

export { isAllowedExternalUrl, resolveAllowedExternalUrl };

/**
 * Resolves responsive QR image dimension classes for compact vs enlarged scan mode.
 */
export function resolveDonateQrDimensionClass(zoomed: boolean): string {
  return zoomed ? 'w-52 h-52 sm:w-60 sm:h-60' : 'w-32 h-32 sm:w-36 sm:h-36';
}
