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
 * Canonical Update Checker constants & global `app_setting` keys.
 * Pure module: zero Svelte, DOM, or Tauri runtime dependencies.
 */

import { GITHUB_RELEASES_URL, OFFICIAL_DOWNLOAD_URL } from '../external/external-url-policy';

export { GITHUB_RELEASES_URL, OFFICIAL_DOWNLOAD_URL };

export const GITHUB_LATEST_RELEASE_API_URL =
  'https://api.github.com/repos/gnurendang/typing-freex/releases/latest' as const;

export const LATEST_UPDATER_MANIFEST_URL =
  'https://github.com/gnurendang/typing-freex/releases/latest/download/latest.json' as const;

/** Strictly manual default: no background network requests unless user opts in. */
export const DEFAULT_AUTO_CHECK_ENABLED = false;

/** Minimum interval between optional online metadata checks (12 hours). */
export const UPDATE_CHECK_COOLDOWN_MS = 12 * 60 * 60 * 1000;

/** Global `registry.db` (`app_setting`) keys routed via `app.` prefix. */
export const UPDATE_SETTING_KEYS = {
  autoCheck: 'app.update.auto_check',
  etag: 'app.update.etag',
  lastCheckedAt: 'app.update.last_checked_at',
  skippedVersion: 'app.update.skipped_version',
  cachedReleaseJson: 'app.update.cached_release_json',
} as const;

export const ALL_UPDATE_SETTING_KEYS: readonly string[] = [
  UPDATE_SETTING_KEYS.autoCheck,
  UPDATE_SETTING_KEYS.etag,
  UPDATE_SETTING_KEYS.lastCheckedAt,
  UPDATE_SETTING_KEYS.skippedVersion,
  UPDATE_SETTING_KEYS.cachedReleaseJson,
];
