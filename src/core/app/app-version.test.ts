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
import pkgJson from '../../../package.json';
import {
  APP_VERSION,
  APP_VERSION_TAG,
  formatAppVersionTag,
  normalizeAppVersion,
} from './app-version';

describe('app-version', () => {
  it('matches package.json version at build/test time', () => {
    expect(APP_VERSION).toBe(pkgJson.version);
    expect(APP_VERSION_TAG).toBe(`v${pkgJson.version}`);
  });

  it('normalizes leading prefixes, whitespace, and empty values safely', () => {
    expect(normalizeAppVersion('  v0.1.1  ')).toBe('0.1.1');
    expect(normalizeAppVersion('V1.2.3')).toBe('1.2.3');
    expect(normalizeAppVersion('')).toBe('0.0.0');
    expect(normalizeAppVersion(undefined)).toBe('0.0.0');
    expect(formatAppVersionTag('0.2.0')).toBe('v0.2.0');
  });
});
