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

import achievementsUiEn from './en/achievements/ui.json';
import advancementsUiEn from './en/advancements/ui.json';
import arenaEn from './en/modes/arena.json';
import analyticsHistoryEn from './en/modules/analytics-history.json';
import toolsSettingsEn from './en/modules/tools-settings.json';
import mainMenuEn from './en/pages/main-menu.json';
import commonEn from './en/shared/common.json';

import achievementsUiId from './id/achievements/ui.json';
import advancementsUiId from './id/advancements/ui.json';
import arenaId from './id/modes/arena.json';
import analyticsHistoryId from './id/modules/analytics-history.json';
import toolsSettingsId from './id/modules/tools-settings.json';
import mainMenuId from './id/pages/main-menu.json';
import commonId from './id/shared/common.json';

export const en = {
  ...commonEn,
  ...mainMenuEn,
  ...arenaEn,
  ...analyticsHistoryEn,
  ...toolsSettingsEn,
  achievements: {
    ...achievementsUiEn,
  },
  advancements: {
    ...advancementsUiEn,
  },
};

export const id = {
  ...commonId,
  ...mainMenuId,
  ...arenaId,
  ...analyticsHistoryId,
  ...toolsSettingsId,
  achievements: {
    ...achievementsUiId,
  },
  advancements: {
    ...advancementsUiId,
  },
};
