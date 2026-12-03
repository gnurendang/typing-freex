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
  computeEditorDirtyState,
  canSaveDocument,
  computeCursorPosition,
  hasAutoFixableIssues,
  formatEstimatedDuration,
  resolveRevisionAgeSpec,
} from './editor-state.logic';

describe('editor-state.logic', () => {
  it('tracks dirty state ignoring outer whitespace on title only', () => {
    expect(computeEditorDirtyState(' Title ', 'Body', 'Title', 'Body')).toBe(false);
    expect(computeEditorDirtyState('Title 2', 'Body', 'Title', 'Body')).toBe(true);
    expect(computeEditorDirtyState('Title', 'Body ', 'Title', 'Body')).toBe(true);
  });

  it('enforces save eligibility for new vs edited documents', () => {
    expect(
      canSaveDocument({ title: 'Test', body: 'Hello', isDirty: false, isEditing: true, isSaving: false })
    ).toBe(false);
    expect(
      canSaveDocument({ title: 'Test', body: 'Hello', isDirty: true, isEditing: true, isSaving: false })
    ).toBe(true);
    expect(
      canSaveDocument({ title: 'Test', body: 'Hello', isDirty: false, isEditing: false, isSaving: false })
    ).toBe(true);
    expect(
      canSaveDocument({ title: '   ', body: 'Hello', isDirty: true, isEditing: true, isSaving: false })
    ).toBe(false);
  });

  it('computes 1-based cursor line and column accurately', () => {
    const text = 'abc\ndefg\nhi';
    expect(computeCursorPosition(text, 0)).toEqual({ line: 1, column: 1 });
    expect(computeCursorPosition(text, 2)).toEqual({ line: 1, column: 3 });
    expect(computeCursorPosition(text, 4)).toEqual({ line: 2, column: 1 });
    expect(computeCursorPosition(text, 9)).toEqual({ line: 3, column: 1 });
    expect(computeCursorPosition(text, 11)).toEqual({ line: 3, column: 3 });
  });

  it('checks auto-fixable issue availability', () => {
    expect(
      hasAutoFixableIssues([
        {
          code: 'TOO_LONG_FOR_SESSION',
          category: 'structure',
          titleKey: 'customText.issueTitleTooLong',
          title: 'Too long',
          count: 1,
          severity: 'Info',
          canAutoFix: false,
          samples: [],
        },
      ])
    ).toBe(false);

    expect(
      hasAutoFixableIssues([
        {
          code: 'SMART_PUNCTUATION',
          category: 'typography',
          titleKey: 'customText.issueTitleSmartPunctuation',
          title: 'Smart punctuation',
          count: 2,
          severity: 'Warning',
          canAutoFix: true,
          samples: ['“'],
        },
      ])
    ).toBe(true);
  });

  it('formats duration and relative revision age specs deterministically', () => {
    expect(formatEstimatedDuration(42)).toBe('~42s');
    expect(formatEstimatedDuration(120)).toBe('~2m');
    expect(formatEstimatedDuration(135)).toBe('~2m 15s');

    const now = new Date('2026-06-15T12:00:00Z').getTime();
    expect(resolveRevisionAgeSpec('2026-06-15T11:59:30Z', now)).toEqual({ kind: 'justNow' });
    expect(resolveRevisionAgeSpec('2026-06-15T11:45:00Z', now)).toEqual({ kind: 'minutes', count: 15 });
    expect(resolveRevisionAgeSpec('2026-06-15T09:00:00Z', now)).toEqual({ kind: 'hours', count: 3 });
    expect(resolveRevisionAgeSpec('2026-06-14T12:00:00Z', now)).toEqual({ kind: 'yesterday' });
    expect(resolveRevisionAgeSpec('2026-06-10T12:00:00Z', now)).toEqual({ kind: 'days', count: 5 });
    expect(resolveRevisionAgeSpec('2026-01-01T12:00:00Z', now)).toEqual({
      kind: 'date',
      isoString: '2026-01-01T12:00:00Z',
    });
  });
});
