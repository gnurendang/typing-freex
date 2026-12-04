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

import { describe, expect, it } from 'vitest';
import {
  DONATE_QR_ASSET_PATH,
  DONATE_TRAKTEER_HANDLE,
  DONATE_TRAKTEER_URL,
  isAllowedExternalUrl,
  resolveAllowedExternalUrl,
  resolveDonateQrDimensionClass,
} from '$core/donate';

describe('donate-policy', () => {
  it('exposes the canonical Trakteer donate URL, handle, and offline QR path', () => {
    expect(DONATE_TRAKTEER_URL).toBe('https://trakteer.id/gnurendang');
    expect(DONATE_TRAKTEER_HANDLE).toBe('trakteer.id/gnurendang');
    expect(DONATE_QR_ASSET_PATH).toBe('/assets/donate/trakteer-qr.webp');
  });

  it('allows only exact allowlisted Trakteer URL (with optional outer whitespace)', () => {
    expect(isAllowedExternalUrl(DONATE_TRAKTEER_URL)).toBe(true);
    expect(resolveAllowedExternalUrl(`  ${DONATE_TRAKTEER_URL}  `)).toBe(DONATE_TRAKTEER_URL);
  });

  it('rejects unlisted domains, insecure http, and dangerous schemes', () => {
    const rejected = [
      '',
      'http://trakteer.id/gnurendang',
      'https://trakteer.id/other-user',
      'https://trakteer.id/gnurendang/extra',
      'https://evil.example/trakteer.id/gnurendang',
      'javascript:alert(1)',
      'file:///etc/passwd',
    ];
    for (const candidate of rejected) {
      expect(isAllowedExternalUrl(candidate)).toBe(false);
      expect(resolveAllowedExternalUrl(candidate)).toBeNull();
    }
  });

  it('resolves compact vs enlarged QR dimension classes deterministically', () => {
    expect(resolveDonateQrDimensionClass(false)).toBe('w-36 h-36 sm:w-40 sm:h-40');
    expect(resolveDonateQrDimensionClass(true)).toBe('w-52 h-52 sm:w-60 sm:h-60');
  });
});
