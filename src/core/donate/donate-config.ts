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
 * Canonical Donate / Support constants (Single Source of Truth).
 * Pure module: zero Svelte, DOM, or Tauri runtime dependencies.
 */

export const DONATE_TRAKTEER_URL = 'https://trakteer.id/gnurendang';
export const DONATE_TRAKTEER_HANDLE = 'trakteer.id/gnurendang';
export const DONATE_QR_ASSET_PATH = '/assets/donate/trakteer-qr.webp';

export const ALLOWED_EXTERNAL_URLS = [DONATE_TRAKTEER_URL] as const;

export type AllowedExternalUrl = (typeof ALLOWED_EXTERNAL_URLS)[number];
