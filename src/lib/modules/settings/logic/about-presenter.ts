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
 * Pure presentation adapter for the About Settings Section (Stage 2 of About UNIX Pipeline).
 * Zero Svelte, DOM, or store dependencies — projects `AboutMetadata` through an injected translator.
 */

import { APP_VERSION } from '$core/app/app-version';
import {
  buildAboutMetadata,
  type AboutSpecRowId,
} from '$core/app/about-info';

export type AboutTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export interface AboutSpecRowView {
  readonly id: AboutSpecRowId;
  readonly label: string;
  readonly value: string;
  readonly detail: string | null;
  readonly tabular: boolean;
}

export interface AboutPresentation {
  readonly brandName: string;
  readonly sectionTitle: string;
  readonly description: string;
  readonly rows: readonly AboutSpecRowView[];
}

/**
 * Resolves localized display strings and structured specification rows for `AboutSettingsSection`.
 */
export function resolveAboutPresentation(
  t: AboutTranslator,
  rawVersion: string = APP_VERSION,
): AboutPresentation {
  const meta = buildAboutMetadata(rawVersion);

  return {
    brandName: meta.brandName,
    sectionTitle: t(meta.titleKey),
    description: t(meta.descriptionKey),
    rows: meta.rows.map((row) => ({
      id: row.id,
      label: t(row.labelKey),
      value: t(
        row.valueKey,
        row.valueParams ? { ...row.valueParams } : undefined,
      ),
      detail: row.detailKey ? t(row.detailKey) : null,
      tabular: row.tabular === true,
    })),
  };
}
