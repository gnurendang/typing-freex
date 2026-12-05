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

import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { APP_VERSION } from '$core/app/app-version';
import AboutSettingsSection from '#lib/modules/settings/components/AboutSettingsSection.svelte';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

describe('AboutSettingsSection (Anti-Slop & Modularity Contract)', () => {
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('renders semantic specification sheet without decorative badges, nested cards, or micro-text', () => {
    i18n.setLocale('en');
    const { container, getByText } = render(AboutSettingsSection);

    expect(getByText('About Typing FreeX')).toBeTruthy();
    expect(getByText('Typing FreeX')).toBeTruthy();
    expect(getByText(`v${APP_VERSION} (Desktop Native)`)).toBeTruthy();
    expect(getByText('GNU Affero General Public License v3 (AGPL-3.0-only)')).toBeTruthy();

    const dl = container.querySelector('dl');
    expect(dl).toBeTruthy();
    expect(dl?.querySelectorAll('dt')).toHaveLength(4);
    expect(dl?.querySelectorAll('dd')).toHaveLength(4);

    // Anti-slop invariants: zero decorative pills, zero nested bordered boxes, zero < 13px micro-text
    expect(container.querySelectorAll('.badge')).toHaveLength(0);
    const html = container.innerHTML;
    expect(html).not.toContain('bg-surface-100-900');
    expect(html).not.toContain('border-surface-200-800');
    expect(html).not.toContain('bg-tt-primary/10');
    expect(html).not.toContain('text-[10px]');
    expect(html).not.toContain('text-[11px]');
    expect(html).not.toContain('text-3xs');
    expect(html).not.toContain('transition-all');
    expect(html).not.toContain('backdrop-blur');

    if (APP_VERSION !== '0.1.0') {
      expect(container.textContent).not.toContain('v0.1.0 (Desktop Native)');
    }
  });

  it('localizes headings and specification labels cleanly in Indonesian', () => {
    i18n.setLocale('id');
    const { getByText } = render(AboutSettingsSection);

    expect(getByText('Tentang Typing FreeX')).toBeTruthy();
    expect(getByText('Versi')).toBeTruthy();
    expect(getByText('Privasi & Runtime')).toBeTruthy();
    expect(getByText('Lisensi & Kebebasan Perangkat Lunak')).toBeTruthy();
    expect(getByText('Arsitektur Inti')).toBeTruthy();
    expect(getByText('GNU Affero General Public License v3 (AGPL-3.0-only)')).toBeTruthy();
  });
});
