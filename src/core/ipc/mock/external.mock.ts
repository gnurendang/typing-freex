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

import { resolveAllowedExternalUrl } from '../../external/external-url-policy';
import { getMockStore, readArg, type MockHandler } from './store';

export const externalHandlers: Record<string, MockHandler> = {
  external_open_url: (args) => {
    const rawUrl = readArg<string>(args, 'url', 'url', '');
    const safeUrl = resolveAllowedExternalUrl(rawUrl);
    if (!safeUrl) {
      throw new Error('External URL is not in the allowlist.');
    }
    getMockStore().openedExternalUrls.push(safeUrl);
    return undefined;
  },
};
