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
import { evaluateReactPulse } from './keymap-react';

describe('evaluateReactPulse', () => {
  it('correctly marks matching character as correct', () => {
    const res = evaluateReactPulse({ code: 'KeyA', key: 'a' }, 'a', 'words');
    expect(res).toEqual({
      code: 'KeyA',
      isCorrect: true,
    });
  });

  it('correctly marks mismatched character as incorrect', () => {
    const res = evaluateReactPulse({ code: 'KeyB', key: 'b' }, 'a', 'words');
    expect(res).toEqual({
      code: 'KeyB',
      isCorrect: false,
    });
  });

  it('correctly handles Enter key for newline character', () => {
    const correctRes = evaluateReactPulse({ code: 'Enter', key: 'Enter' }, '\n', 'custom');
    expect(correctRes).toEqual({
      code: 'Enter',
      isCorrect: true,
    });

    const incorrectRes = evaluateReactPulse({ code: 'KeyA', key: 'a' }, '\n', 'custom');
    expect(incorrectRes).toEqual({
      code: 'KeyA',
      isCorrect: false,
    });
  });

  it('always marks keypress as correct in zen mode', () => {
    const res = evaluateReactPulse({ code: 'KeyZ', key: 'z' }, 'a', 'zen');
    expect(res).toEqual({
      code: 'KeyZ',
      isCorrect: true,
    });
  });

  it('marks keypress as correct if expected character is null', () => {
    const res = evaluateReactPulse({ code: 'KeyX', key: 'x' }, null, 'words');
    expect(res).toEqual({
      code: 'KeyX',
      isCorrect: true,
    });
  });
});

