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

import { afterEach, describe, expect, it } from 'vitest';
import { APP_VERSION } from '$core/app/app-version';
import { buildAboutMetadata } from '$core/app/about-info';
import { resolveAboutPresentation } from '#lib/modules/settings/logic/about-presenter.js';
import {
  SETTINGS_ITEMS,
  SETTINGS_SECTIONS,
} from '#lib/modules/settings/logic/settings-registry.js';
import { filterSettings } from '#lib/shared/settings/settings-search.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

describe('About Metadata & Presenter UNIX Pipeline', () => {
  const i18n = useI18n();

  afterEach(() => {
    i18n.setLocale('en');
  });

  it('builds canonical headless About metadata with dynamic APP_VERSION and AGPL-3.0-only', () => {
    const meta = buildAboutMetadata();

    expect(meta.brandName).toBe('Typing FreeX');
    expect(meta.licenseId).toBe('AGPL-3.0-only');
    expect(meta.appVersion).toBe(APP_VERSION);
    expect(meta.rows.map((r) => r.id)).toEqual([
      'version',
      'runtime',
      'license',
      'architecture',
    ]);
    expect(meta.rows[0]?.valueParams?.version).toBe(APP_VERSION);
    expect(meta.rows[0]?.tabular).toBe(true);
  });

  it('normalizes explicit version strings safely', () => {
    expect(buildAboutMetadata('v2.4.0').appVersion).toBe('2.4.0');
    expect(buildAboutMetadata('  ').appVersion).toBe('0.0.0');
  });

  it('resolves complete, em-dash-free localized presentation in EN and ID', () => {
    for (const locale of ['en', 'id'] as const) {
      i18n.setLocale(locale);
      const view = resolveAboutPresentation(i18n.t);

      expect(view.brandName).toBe('Typing FreeX');
      expect(view.sectionTitle.trim().length).toBeGreaterThan(0);
      expect(view.sectionTitle.startsWith('settings.')).toBe(false);
      expect(view.description.trim().length).toBeGreaterThan(0);
      expect(view.description).not.toContain('—');
      expect(view.rows).toHaveLength(4);

      for (const row of view.rows) {
        expect(row.label.trim().length).toBeGreaterThan(0);
        expect(row.label.startsWith('settings.')).toBe(false);
        expect(row.value.trim().length).toBeGreaterThan(0);
        expect(row.value.startsWith('settings.')).toBe(false);
        expect(row.value).not.toContain('—');
        if (row.detail !== null) {
          expect(row.detail.trim().length).toBeGreaterThan(0);
          expect(row.detail.startsWith('settings.')).toBe(false);
          expect(row.detail).not.toContain('—');
        }
      }

      const versionRow = view.rows.find((r) => r.id === 'version');
      const licenseRow = view.rows.find((r) => r.id === 'license');
      expect(versionRow?.value).toContain(APP_VERSION);
      expect(licenseRow?.value).toContain('AGPL-3.0-only');
    }
  });

  it('keeps About searchable via settings-registry keywords', () => {
    i18n.setLocale('en');
    for (const query of ['about', 'agpl-3.0-only', 'sqlite', 'privacy', 'version']) {
      const result = filterSettings(query, SETTINGS_ITEMS, SETTINGS_SECTIONS, i18n.t);
      expect(result.matchedItemIds.has('about_info')).toBe(true);
      expect(result.visibleSectionIds.has('about')).toBe(true);
    }
  });
});
