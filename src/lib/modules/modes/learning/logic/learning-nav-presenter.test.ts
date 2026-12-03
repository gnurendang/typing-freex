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
  resolveDisplayedActiveTab,
  resolveLearningHeaderMode,
  resolveLearningNavLayoutMode,
} from './learning-nav-presenter.js';

describe('learning-nav-presenter', () => {
  it('switches header between browse and arena_active, restoring browse navigation on Finished result screen', () => {
    expect(resolveLearningHeaderMode(false, 'Idle')).toBe('browse');
    expect(resolveLearningHeaderMode(true, 'Ready')).toBe('arena_active');
    expect(resolveLearningHeaderMode(true, 'Running')).toBe('arena_active');
    expect(resolveLearningHeaderMode(true, 'Suspended')).toBe('arena_active');
    // Finished (LessonResultPanel) restores full browse navigation so users are never trapped
    expect(resolveLearningHeaderMode(true, 'Finished')).toBe('browse');
  });

  it('matches Classic AppShell responsive breakpoints (1024px / 560px)', () => {
    expect(resolveLearningNavLayoutMode(1440)).toBe('toolbar');
    expect(resolveLearningNavLayoutMode(1024)).toBe('toolbar');
    expect(resolveLearningNavLayoutMode(1023)).toBe('tabbar-full');
    expect(resolveLearningNavLayoutMode(560)).toBe('tabbar-full');
    expect(resolveLearningNavLayoutMode(559)).toBe('tabbar-icons');
    expect(resolveLearningNavLayoutMode(360)).toBe('tabbar-icons');
  });

  it('clears highlighted tab on LessonResultPanel while preserving active tab during browsing', () => {
    expect(resolveDisplayedActiveTab('curriculum', false)).toBe('curriculum');
    expect(resolveDisplayedActiveTab('settings', false)).toBe('settings');
    expect(resolveDisplayedActiveTab('curriculum', true)).toBeNull();
  });
});
