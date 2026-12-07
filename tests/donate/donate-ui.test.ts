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

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  DONATE_GUIDE_STEPS,
  buildDonateDialogViewModel,
} from '../../src/lib/modules/donate/logic/donate-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('buildDonateDialogViewModel (Pure Stage 4a Presenter)', () => {
  it('maps idle, compact, non-copied state cleanly with 3 ordered Trakteer guide steps', () => {
    const vm = buildDonateDialogViewModel({
      launchState: 'idle',
      copied: false,
      qrZoomed: false,
    });

    expect(vm.isLaunching).toBe(false);
    expect(vm.primaryCtaKey).toBe('donate.openTrakteerCta');
    expect(vm.copyActionKey).toBe('donate.copyLink');
    expect(vm.zoomActionKey).toBe('donate.zoomQr');
    expect(vm.statusKind).toBeNull();
    expect(vm.qrSizeClass).toContain('w-36');
    expect(vm.steps).toEqual(DONATE_GUIDE_STEPS);
    expect(vm.steps.map((s) => s.number)).toEqual(['1', '2', '3']);
  });

  it('maps opening, opened, error, copied, and zoomed states deterministically', () => {
    const opening = buildDonateDialogViewModel({
      launchState: 'opening',
      copied: true,
      qrZoomed: true,
    });
    expect(opening.isLaunching).toBe(true);
    expect(opening.primaryCtaKey).toBe('donate.openingBrowser');
    expect(opening.copyActionKey).toBe('donate.copied');
    expect(opening.zoomActionKey).toBe('donate.compactQr');
    expect(opening.statusKind).toBeNull();
    expect(opening.qrSizeClass).toContain('w-52');

    const opened = buildDonateDialogViewModel({
      launchState: 'opened',
      copied: false,
      qrZoomed: false,
    });
    expect(opened.statusKind).toBe('opened');

    const error = buildDonateDialogViewModel({
      launchState: 'error',
      copied: false,
      qrZoomed: false,
    });
    expect(error.statusKind).toBe('error');
  });
});

describe('Donate Modal Anti-AI-Slop & Verified Trakteer QR Contracts', () => {
  const svelteFiles = [
    'src/lib/modules/donate/components/DonateDialog.svelte',
    'src/lib/modules/donate/components/DonateSupportSection.svelte',
    'src/lib/modules/donate/components/DonateGuideSteps.svelte',
  ];

  it('enforces clean typography (>= 0.8125rem), no AppBadge, no nested card boxes, and no blur/transition-all', () => {
    for (const filePath of svelteFiles) {
      const source = readRepoFile(filePath);
      expect(source).not.toContain('AppBadge');
      expect(source).not.toMatch(/\btext-(?:xs|2xs|3xs)\b/);
      expect(source).not.toContain('transition-all');
      expect(source).not.toContain('backdrop-blur');
      expect(source).not.toMatch(/bg-tt-surface-2\/\d+/);
    }

    const supportSource = readRepoFile(
      'src/lib/modules/donate/components/DonateSupportSection.svelte',
    );
    expect(supportSource).toContain('data-donate-action="open-trakteer"');
    expect(supportSource).toContain('data-donate-action="copy-link"');
    expect(supportSource).toContain('data-donate-action="zoom-qr"');
    expect(supportSource).toContain('min-h-[44px]');
  });

  it('documents accurate non-direct QRIS compatibility, camera scanner support, and 3-step donation guide in EN & ID', () => {
    const enCommon = JSON.parse(readRepoFile('src/locales/en/shared/common.json')) as {
      donate: Record<string, string>;
    };
    const idCommon = JSON.parse(readRepoFile('src/locales/id/shared/common.json')) as {
      donate: Record<string, string>;
    };

    expect(enCommon.donate.methodsBadge).toBeUndefined();
    expect(idCommon.donate.methodsBadge).toBeUndefined();

    for (const value of Object.values(enCommon.donate)) {
      expect(value).not.toContain('—');
    }
    for (const value of Object.values(idCommon.donate)) {
      expect(value).not.toContain('—');
    }

    expect(enCommon.donate.qrCompatNote).toContain('not a direct QRIS');
    expect(enCommon.donate.qrCompatNote).toContain('Google Lens');
    expect(enCommon.donate.guideStep3Desc).toContain('QRIS');

    expect(idCommon.donate.qrCompatNote).toContain('bukan kode tagihan QRIS');
    expect(idCommon.donate.qrCompatNote).toContain('Google Lens');
    expect(idCommon.donate.guideStep3Desc).toContain('QRIS');
  });
});
