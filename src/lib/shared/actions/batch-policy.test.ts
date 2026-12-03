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

import { describe, it, expect } from 'vitest';
import {
  resolveInitialBatchLimit,
  clampBatchLimit,
  advanceBatchLimit,
  sliceGroupsWithinBudget,
} from './batch-policy';

describe('batch-policy', () => {
  it('bounds initial, clamped, and next batch sizes deterministically', () => {
    expect(resolveInitialBatchLimit(133, 24)).toBe(24);
    expect(resolveInitialBatchLimit(10, 24)).toBe(10);
    expect(clampBatchLimit(12, 48)).toBe(12);
    expect(advanceBatchLimit(133, 24, 24)).toBe(48);
    expect(advanceBatchLimit(133, 120, 24)).toBe(133);
  });

  it('distributes shared budget across groups while keeping accurate totalCount', () => {
    const map = new Map<string, number[]>([
      ['speed', [1, 2, 3, 4]],
      ['accuracy', [5, 6, 7]],
      ['empty', []],
      ['endurance', [8, 9]],
    ]);
    const sliced = sliceGroupsWithinBudget(
      ['speed', 'empty', 'accuracy', 'endurance'],
      (k) => map.get(k) ?? [],
      6,
    );
    expect(sliced).toEqual([
      { key: 'speed', totalCount: 4, items: [1, 2, 3, 4] },
      { key: 'accuracy', totalCount: 3, items: [5, 6] },
    ]);
  });
});
