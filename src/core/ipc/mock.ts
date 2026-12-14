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

import { customTextHandlers } from './mock/custom-text.mock';
import { externalHandlers } from './mock/external.mock';
import { learningSystemHandlers } from './mock/learning-system.mock';
import { profileResultsHandlers } from './mock/profile-results.mock';
import { settingsGamificationHandlers } from './mock/settings-gamification.mock';
import { updateHandlers } from './mock/update.mock';
import { clone, resetMockStore, type Args, type MockHandler } from './mock/store';

/**
 * In-memory IPC mock facade used when the app runs outside Tauri
 * (browser development & vitest).
 */
const handlers: Record<string, MockHandler> = {
    ...profileResultsHandlers,
    ...customTextHandlers,
    ...externalHandlers,
    ...settingsGamificationHandlers,
    ...learningSystemHandlers,
    ...updateHandlers,
};

export { resetMockStore };

/**
 * Dispatches a command to its mock handler. Results are cloned so callers
 * can never mutate the in-memory store by accident. Unknown commands resolve
 * to `{}`, matching the previous behaviour.
 */
export async function handleMockIpc<T>(command: string, args?: Args): Promise<T> {
    const handler = handlers[command];
    return clone(handler ? handler(args) : {}) as T;
}
