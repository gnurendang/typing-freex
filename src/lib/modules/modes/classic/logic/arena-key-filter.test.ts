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
import { classifyArenaKeyInput, type ArenaKeyEventSnapshot } from './arena-key-filter';

function keyEvent(overrides: Partial<ArenaKeyEventSnapshot> = {}): ArenaKeyEventSnapshot {
  return {
    key: 'a',
    code: 'KeyA',
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    isComposing: false,
    isAltGraph: false,
    ...overrides,
  };
}

describe('classifyArenaKeyInput', () => {
  it('ignores composing and Dead/Process keys cleanly', () => {
    const res = classifyArenaKeyInput(
      keyEvent({ isComposing: true }),
      { mode: 'time', expectedChar: 'a', nowMs: 1000, lastTabTimestampMs: 0 },
    );
    expect(res.kind).toBe('ignore_composing');
    expect(res.shouldTriggerSecondaryEffects).toBe(false);
  });

  it('tracks Tab timestamp for Tab+Enter restart within 1500ms', () => {
    const tabRes = classifyArenaKeyInput(
      keyEvent({ key: 'Tab', code: 'Tab' }),
      { mode: 'words', expectedChar: 'a', nowMs: 2000, lastTabTimestampMs: 0 },
    );
    expect(tabRes.kind).toBe('tab');
    expect(tabRes.nextLastTabTimestampMs).toBe(2000);

    const enterRes = classifyArenaKeyInput(
      keyEvent({ key: 'Enter', code: 'Enter' }),
      { mode: 'words', expectedChar: ' ', nowMs: 2400, lastTabTimestampMs: tabRes.nextLastTabTimestampMs },
    );
    expect(enterRes.isTabEnterRestart).toBe(true);
    expect(enterRes.shouldTriggerSecondaryEffects).toBe(false);
    expect(enterRes.nextLastTabTimestampMs).toBe(0);
  });

  it('preserves Tab timestamp across Shift key between Tab and Shift', () => {
    const shiftRes = classifyArenaKeyInput(
      keyEvent({ key: 'Shift', code: 'ShiftLeft', shiftKey: true }),
      { mode: 'zen', expectedChar: null, nowMs: 2200, lastTabTimestampMs: 2000 },
    );
    expect(shiftRes.nextLastTabTimestampMs).toBe(2000);
  });

  it('allows AltGr printable characters while blocking Ctrl/Meta shortcuts', () => {
    const altGr = classifyArenaKeyInput(
      keyEvent({ key: '@', code: 'Digit2', ctrlKey: true, altKey: true }),
      { mode: 'quote', expectedChar: '@', nowMs: 5000, lastTabTimestampMs: 0 },
    );
    expect(altGr.hasBlockingModifier).toBe(false);
    expect(altGr.shouldTriggerSecondaryEffects).toBe(true);
    expect(altGr.isCorrectSound).toBe(true);

    const ctrlC = classifyArenaKeyInput(
      keyEvent({ key: 'c', code: 'KeyC', ctrlKey: true }),
      { mode: 'quote', expectedChar: 'c', nowMs: 5100, lastTabTimestampMs: 0 },
    );
    expect(ctrlC.hasBlockingModifier).toBe(true);
    expect(ctrlC.shouldHideCursor).toBe(false);
    expect(ctrlC.shouldTriggerSecondaryEffects).toBe(false);
  });
});
