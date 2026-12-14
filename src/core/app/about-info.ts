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
 * Pure headless About metadata contract (Stage 1 of About UNIX Pipeline).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import { APP_VERSION, normalizeAppVersion } from './app-version.js';

export type AboutSpecRowId = 'version' | 'runtime' | 'license' | 'architecture';

export interface AboutSpecRowDescriptor {
  readonly id: AboutSpecRowId;
  readonly labelKey: string;
  readonly valueKey: string;
  readonly valueParams?: Readonly<Record<string, string>>;
  readonly detailKey?: string;
  readonly tabular?: boolean;
}

export interface AboutMetadata {
  readonly brandName: 'Typing FreeX';
  readonly licenseId: 'AGPL-3.0-only';
  readonly appVersion: string;
  readonly titleKey: 'settings.about';
  readonly descriptionKey: 'settings.aboutDesc';
  readonly rows: readonly AboutSpecRowDescriptor[];
}

export interface AboutReleaseHighlight {
  readonly version: string;
  readonly date: string;
  readonly titleKey: string;
  readonly summaryKey: string;
}

export interface AboutCreditItem {
  readonly id: string;
  readonly name: string;
  readonly roleKey: string;
  readonly detail: string;
}

export const ABOUT_CONTRIBUTORS_LABEL = 'Typing FreeX Contributors' as const;
export const ABOUT_LICENSE_COPYRIGHT = 'Copyright (C) 2026 Typing FreeX Contributors' as const;

export const ABOUT_RELEASE_HIGHLIGHTS: readonly AboutReleaseHighlight[] = [
  {
    version: '0.1.2',
    date: '2026-12-08',
    titleKey: 'aboutDialog.release012Title',
    summaryKey: 'aboutDialog.release012Summary',
  },
  {
    version: '0.1.1',
    date: '2026-12-05',
    titleKey: 'aboutDialog.release011Title',
    summaryKey: 'aboutDialog.release011Summary',
  },
  {
    version: '0.1.0',
    date: '2026-09-30',
    titleKey: 'aboutDialog.release010Title',
    summaryKey: 'aboutDialog.release010Summary',
  },
] as const;

export const ABOUT_CREDITS_STACK: readonly AboutCreditItem[] = [
  {
    id: 'tauri',
    name: 'Tauri v2 & Rust (Edition 2024)',
    roleKey: 'aboutDialog.creditDesktopRole',
    detail: 'Native desktop shell, IPC, and OS runtime integration',
  },
  {
    id: 'svelte',
    name: 'Svelte 5 & SvelteKit 3',
    roleKey: 'aboutDialog.creditFrontendRole',
    detail: 'Runes reactive UI compiled to a static SPA',
  },
  {
    id: 'ui',
    name: 'Skeleton UI v5.0.1 & Tailwind CSS v4',
    roleKey: 'aboutDialog.creditUiRole',
    detail: 'Design tokens, accessible dialogs, and Phosphor Icons',
  },
  {
    id: 'storage',
    name: 'SQLite (rusqlite) & CPAL + ZzFX',
    roleKey: 'aboutDialog.creditEngineRole',
    detail: 'Per-profile WAL databases and real-time mechanical audio mixer',
  },
  {
    id: 'update',
    name: 'ureq (rustls)',
    roleKey: 'aboutDialog.creditNetworkRole',
    detail: 'Lightweight conditional ETag release metadata checks',
  },
] as const;

/**
 * Builds an immutable metadata descriptor for the About Typing FreeX surface.
 * Uses the build-time `APP_VERSION` from `package.json` by default.
 */
export function buildAboutMetadata(rawVersion: string = APP_VERSION): AboutMetadata {
  const appVersion = normalizeAppVersion(rawVersion);

  return {
    brandName: 'Typing FreeX',
    licenseId: 'AGPL-3.0-only',
    appVersion,
    titleKey: 'settings.about',
    descriptionKey: 'settings.aboutDesc',
    rows: [
      {
        id: 'version',
        labelKey: 'settings.aboutVersionLabel',
        valueKey: 'settings.aboutVersion',
        valueParams: { version: appVersion },
        tabular: true,
      },
      {
        id: 'runtime',
        labelKey: 'settings.aboutRuntimeLabel',
        valueKey: 'settings.aboutStatus',
      },
      {
        id: 'license',
        labelKey: 'settings.aboutLicenseTitle',
        valueKey: 'settings.aboutLicenseType',
        detailKey: 'settings.aboutLicenseDesc',
      },
      {
        id: 'architecture',
        labelKey: 'settings.aboutArchitectureTitle',
        valueKey: 'settings.aboutArchitectureStack',
        detailKey: 'settings.aboutArchitectureDesc',
      },
    ],
  };
}
