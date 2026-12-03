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
 * Pure headless Learning Mode Navigation & Header Policy (UNIX Rule of Separation).
 * Mirrors Classic Mode's `Navigation.svelte` / `AppShell.svelte` responsive shell rules
 * with zero Svelte, DOM, or reactive store dependencies.
 */

export type LearningSubTab = 'curriculum' | 'mastery' | 'certificates' | 'settings';

export type LearningHeaderMode = 'browse' | 'arena_active';

export type LearningNavLayoutMode = 'toolbar' | 'tabbar-full' | 'tabbar-icons';

/**
 * Resolves whether the Learning header renders the distraction-free Active Arena bar
 * or the Classic-parity Browse Navigation bar.
 *
 * When a lesson finishes (`engineState === 'Finished'` / LessonResultPanel), the header
 * returns to `'browse'` mode so learners immediately see updated stars and can navigate
 * cleanly to Curriculum, TypingMeter, Certificates, Settings, or Modes without getting trapped.
 */
export function resolveLearningHeaderMode(
  isInArena: boolean,
  engineState: string,
): LearningHeaderMode {
  if (isInArena && engineState !== 'Finished') {
    return 'arena_active';
  }
  return 'browse';
}

/**
 * Matches Classic Mode `AppShell.svelte` viewport breakpoints (`1024px` / `560px`)
 * so Learning Mode switches cleanly between Desktop Top Toolbar and Compact Bottom Tabbar
 * without ever wrapping the header into multiple rows.
 */
export function resolveLearningNavLayoutMode(windowWidth: number): LearningNavLayoutMode {
  if (windowWidth >= 1024) return 'toolbar';
  if (windowWidth >= 560) return 'tabbar-full';
  return 'tabbar-icons';
}

/**
 * Resolves which tab appears highlighted as current in the navigation bar.
 * On the Lesson Result screen (`isInArena === true` with `engineState === 'Finished'`),
 * returns `null` so clicking Curriculum/Mastery/Certificates/Settings exits cleanly into that tab.
 */
export function resolveDisplayedActiveTab(
  activeTab: LearningSubTab,
  isInArena: boolean,
): LearningSubTab | null {
  return isInArena ? null : activeTab;
}
