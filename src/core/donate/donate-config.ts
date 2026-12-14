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

import {
  ALLOWED_EXTERNAL_URLS,
  DONATE_TRAKTEER_URL,
  type AllowedExternalUrl,
} from '../external/external-url-policy';

export { ALLOWED_EXTERNAL_URLS, DONATE_TRAKTEER_URL, type AllowedExternalUrl };
export const DONATE_TRAKTEER_HANDLE = 'trakteer.id/gnurendang';
export const DONATE_QR_ASSET_PATH = '/assets/donate/trakteer-qr.webp';
export const DONATE_SUPPORTED_CHANNELS = ['QRIS', 'E-Wallet'] as const;
export const DONATE_LICENSE_LABEL = 'AGPL-3.0';
