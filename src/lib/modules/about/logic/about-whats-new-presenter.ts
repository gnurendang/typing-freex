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
 * Pure What's New Presenter (Stage 3b of About Dialog UNIX Pipeline).
 * Projects a pre-parsed single-version `CHANGELOG.md` payload into a clean ViewModel.
 * Zero Svelte, DOM, store, Tauri, or virtual-module imports.
 */

import { formatAppVersionTag } from '$core/app/app-version';
import type { CurrentChangelogPayload } from '$core/app/changelog-parser';
import type { AboutWhatsNewViewModel } from '../types/about-ui.types.js';

export function buildAboutWhatsNewViewModel(
  rawVersion: string,
  payload: CurrentChangelogPayload,
): AboutWhatsNewViewModel {
  const versionTag = formatAppVersionTag(rawVersion);
  const hasGroups = payload.groups.length > 0;

  if (payload.source === 'version' && hasGroups) {
    return {
      versionTag,
      date: payload.date,
      source: 'version',
      statusLabelKey: null,
      sourceNoteKey: 'aboutDialog.whatsNewFromVersion',
      sourceNoteParams: { version: versionTag },
      groups: payload.groups,
      emptyMessageKey: null,
      footerKey: 'aboutDialog.whatsNewFooter',
    };
  }

  if (payload.source === 'unreleased' && hasGroups) {
    return {
      versionTag,
      date: null,
      source: 'unreleased',
      statusLabelKey: 'aboutDialog.whatsNewUnreleasedLabel',
      sourceNoteKey: 'aboutDialog.whatsNewUnreleasedNote',
      sourceNoteParams: { version: versionTag },
      groups: payload.groups,
      emptyMessageKey: null,
      footerKey: 'aboutDialog.whatsNewFooter',
    };
  }

  return {
    versionTag,
    date: null,
    source: 'empty',
    statusLabelKey: null,
    sourceNoteKey: 'aboutDialog.whatsNewFromVersion',
    sourceNoteParams: { version: versionTag },
    groups: [],
    emptyMessageKey: 'aboutDialog.whatsNewEmpty',
    footerKey: 'aboutDialog.whatsNewFooter',
  };
}
