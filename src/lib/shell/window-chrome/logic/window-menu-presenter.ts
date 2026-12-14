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
 * Pure Headless Window Header Hamburger Menu Presenter (UNIX Rule of Separation).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import { formatAppVersionTag } from '$core/app/app-version';

export type WindowHeaderMenuActionId = 'check-updates' | 'about';

export type WindowHeaderMenuGroup = 'updates' | 'info';

export interface WindowHeaderMenuItem {
  readonly id: WindowHeaderMenuActionId;
  readonly group: WindowHeaderMenuGroup;
  readonly labelKey: string;
  readonly statusText?: string;
  readonly hasUpdateDot?: boolean;
  readonly disabled: boolean;
}

export interface WindowHeaderMenuInput {
  readonly hasAvailableUpdate: boolean;
  readonly latestVersionTag: string | null;
}

/**
 * Builds the 2 global Bottles-inspired header menu items (`Check for Updates` and `About Typing FreeX`).
 * Both items open global lazy dialogs and remain available across all routes and modes.
 */
export function buildWindowHeaderMenuItems(
  input: WindowHeaderMenuInput,
): readonly WindowHeaderMenuItem[] {
  const updateTag =
    input.hasAvailableUpdate && input.latestVersionTag
      ? formatAppVersionTag(input.latestVersionTag)
      : undefined;

  return [
    {
      id: 'check-updates',
      group: 'updates',
      labelKey: 'windowMenu.checkUpdates',
      statusText: updateTag,
      hasUpdateDot: input.hasAvailableUpdate,
      disabled: false,
    },
    {
      id: 'about',
      group: 'info',
      labelKey: 'settings.about',
      disabled: false,
    },
  ];
}
