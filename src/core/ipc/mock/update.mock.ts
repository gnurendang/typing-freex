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

import { APP_VERSION } from '../../app/app-version';
import type {
  RuntimeDistributionDto,
  UpdateCheckResponseDto,
} from '../contracts';
import { readArg, type MockHandler } from './store';

function resolveMockDistro(): RuntimeDistributionDto {
  return {
    os: 'linux',
    arch: 'x86_64',
    distro_id: 'debian',
    distro_name: 'GNU/Linux',
    package_format: 'appimage',
  };
}

export const updateHandlers: Record<string, MockHandler> = {
  update_get_distribution: () => resolveMockDistro(),
  update_check_latest: (args): UpdateCheckResponseDto => {
    const etag = readArg<string | null>(args, 'etag', 'etag', null);
    const currentTag = `v${APP_VERSION}`;
    const mockEtag = `"mock-${currentTag}"`;
    if (etag && etag === mockEtag) {
      return {
        status: 'not_modified',
        tag_name: null,
        published_at: null,
        etag: mockEtag,
        assets: [],
        error_message: null,
      };
    }
    return {
      status: 'ok',
      tag_name: currentTag,
      published_at: null,
      etag: mockEtag,
      assets: [],
      error_message: null,
    };
  },
};
