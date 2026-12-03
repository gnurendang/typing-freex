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

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/svelte';
import type { LearningLevelDef } from '@/core/learning';
import LevelLessonCard from './LevelLessonCard.svelte';

const MOCK_LEVEL: LearningLevelDef = {
  id: 'ch01_l05',
  chapterId: 'ch01',
  order: 5,
  archetype: 'key_intro',
  supportsLanguage: true,
  titleKey: 'learning.levelCard.recommendedBadge',
  objectiveKey: 'learning.levelCard.recommendedBadge',
  tipKey: 'learning.levelCard.recommendedBadge',
  focusKeys: ['g', 'h'],
  unlockedKeys: ['a', 's', 'd', 'f', 'g', 'h'],
  prerequisiteLevelId: 'ch01_l04',
  criteria: {
    minAccuracy: 93,
    minWpm: 16,
    starWpm: [16, 22, 30],
    starAccuracy: [93, 96, 98],
    targetWordCount: 30,
  },
  drills: {
    pattern: 'home_row',
    en: ['go', 'hi'],
    id: ['ke', 'ya'],
  },
  subLevels: [],
};

describe('LevelLessonCard language dropdown stacking', () => {
  it('elevates z-index above sibling cards and removes card opacity attenuation while language dropdown is open', async () => {
    const onlevellanguagechange = vi.fn();
    const { container } = render(LevelLessonCard, {
      props: {
        level: MOCK_LEVEL,
        progress: undefined,
        subSummary: undefined,
        isUnlocked: false,
        isRecommended: false,
        freeExploreEnabled: false,
        levelLanguage: 'en',
        languageOptions: [
          { value: 'en', label: 'English' },
          { value: 'id', label: 'Indonesian' },
        ],
        subLevelProgressById: {},
        subLevelUnlockMap: {},
        onlevellanguagechange,
        onstartlevel: vi.fn(),
        onstartsublevel: vi.fn(),
      },
    });

    const listItem = container.querySelector('[role="listitem"]') as HTMLElement;
    const card = listItem.querySelector('.card') as HTMLElement;
    const trigger = listItem.querySelector('button[aria-expanded]') as HTMLButtonElement;

    expect(listItem.classList.contains('z-0')).toBe(true);
    expect(listItem.classList.contains('z-30')).toBe(false);
    expect(card.classList.contains('opacity-80')).toBe(true);

    // Open dropdown -> card item raises to z-30 and becomes fully opaque
    await fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(listItem.classList.contains('z-30')).toBe(true);
    expect(card.classList.contains('opacity-80')).toBe(false);
    expect(listItem.querySelector('[role="listbox"]')).not.toBeNull();

    // Selecting an option closes dropdown and restores locked card styling
    const optionId = listItem.querySelectorAll('[role="option"]')[1] as HTMLButtonElement;
    await fireEvent.click(optionId);
    expect(onlevellanguagechange).toHaveBeenCalledWith('ch01_l05', 'id');
    expect(listItem.classList.contains('z-30')).toBe(false);
    expect(card.classList.contains('opacity-80')).toBe(true);
  });
});

