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
  convertLearningSpeed,
  resolveSpeedUnitLabelKey,
} from './learning-speed-format.js';

describe('learning-speed-format (Headless WPM/CPM Conversion)', () => {
  it('converts canonical WPM to WPM and CPM using 1 WPM = 5 CPM', () => {
    expect(convertLearningSpeed(0, 'wpm')).toBe(0);
    expect(convertLearningSpeed(0, 'cpm')).toBe(0);
    expect(convertLearningSpeed(25, 'wpm')).toBe(25);
    expect(convertLearningSpeed(25, 'cpm')).toBe(125);
    expect(convertLearningSpeed(42.4, 'wpm')).toBe(42);
    expect(convertLearningSpeed(42.4, 'cpm')).toBe(212);
  });

  it('guards non-finite or negative speed values cleanly to 0', () => {
    expect(convertLearningSpeed(-10, 'wpm')).toBe(0);
    expect(convertLearningSpeed(Number.NaN, 'cpm')).toBe(0);
    expect(convertLearningSpeed(Number.POSITIVE_INFINITY, 'cpm')).toBe(0);
  });

  it('resolves canonical i18n unit label keys', () => {
    expect(resolveSpeedUnitLabelKey('wpm')).toBe('unit.wpm');
    expect(resolveSpeedUnitLabelKey('cpm')).toBe('unit.cpm');
  });
});

