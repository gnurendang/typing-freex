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

import { registerLocaleMessages } from '#lib/shared/stores/i18n.svelte.js';

let registrationPromise: Promise<void> | null = null;
let isRegistered = false;

/**
 * Loads and registers both `en` and `id` Learning Mode dictionaries once per session
 * so Initial JS stays under the 150 KB bundle budget while language switching inside
 * `/learning` remains instant and synchronous once mounted.
 */
export async function ensureLearningLocalesRegistered(): Promise<void> {
  if (isRegistered) return;
  if (!registrationPromise) {
    registrationPromise = Promise.all([
      import('@/locales/en/modes/learning.json'),
      import('@/locales/id/modes/learning.json'),
    ]).then(([enMod, idMod]) => {
      registerLocaleMessages('en', enMod.default as Record<string, unknown>);
      registerLocaleMessages('id', idMod.default as Record<string, unknown>);
      isRegistered = true;
    });
  }
  await registrationPromise;
}

