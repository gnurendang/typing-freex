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
  DONATE_LICENSE_LABEL,
  DONATE_TRAKTEER_URL,
  isAllowedExternalUrl,
  resolveAllowedExternalUrl,
  resolveDonateQrDimensionClass,
} from '../../src/core/donate/index.js';
import {
  DONATE_GUIDE_STEPS,
  buildDonateDialogViewModel,
} from '../../src/lib/modules/donate/logic/donate-presenter.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Donate Core Policy & Allowlist (Stage 1)', () => {
  it('allows only exact Trakteer creator URL after trimming', () => {
    expect(resolveAllowedExternalUrl(DONATE_TRAKTEER_URL)).toBe(DONATE_TRAKTEER_URL);
    expect(resolveAllowedExternalUrl(`  ${DONATE_TRAKTEER_URL}  `)).toBe(DONATE_TRAKTEER_URL);
    expect(isAllowedExternalUrl(DONATE_TRAKTEER_URL)).toBe(true);

    expect(resolveAllowedExternalUrl('https://trakteer.id/other')).toBeNull();
    expect(resolveAllowedExternalUrl('http://trakteer.id/gnurendang')).toBeNull();
    expect(resolveAllowedExternalUrl('javascript:alert(1)')).toBeNull();
    expect(isAllowedExternalUrl('https://example.com')).toBe(false);
  });

  it('resolves compact and enlarged QR plate dimensions deterministically', () => {
    expect(resolveDonateQrDimensionClass(false)).toContain('w-32');
    expect(resolveDonateQrDimensionClass(true)).toContain('w-52');
  });
});

describe('buildDonateDialogViewModel (Pure Stage 3 Presenter)', () => {
  it('maps idle, compact, non-copied state cleanly with 3 ordered Trakteer guide steps', () => {
    const vm = buildDonateDialogViewModel({
      launchState: 'idle',
      copyState: 'idle',
      qrZoomed: false,
    });

    expect(vm.isLaunching).toBe(false);
    expect(vm.isCopied).toBe(false);
    expect(vm.isQrZoomed).toBe(false);
    expect(vm.primaryCtaKey).toBe('donate.openTrakteerCta');
    expect(vm.copyActionKey).toBe('donate.copyLink');
    expect(vm.zoomActionKey).toBe('donate.zoomQr');
    expect(vm.feedback).toBeNull();
    expect(vm.qrSizeClass).toContain('w-32');
    expect(vm.steps).toEqual(DONATE_GUIDE_STEPS);
    expect(vm.steps.map((s) => s.number)).toEqual(['1', '2', '3']);
    expect(vm.trustFooter.licenseLabel).toBe(DONATE_LICENSE_LABEL);
  });

  it('maps opening, opened, error, copied, copy error, and zoomed states with deterministic feedback priority', () => {
    const opening = buildDonateDialogViewModel({
      launchState: 'opening',
      copyState: 'copied',
      qrZoomed: true,
    });
    expect(opening.isLaunching).toBe(true);
    expect(opening.isCopied).toBe(true);
    expect(opening.isQrZoomed).toBe(true);
    expect(opening.primaryCtaKey).toBe('donate.openingBrowser');
    expect(opening.copyActionKey).toBe('donate.copied');
    expect(opening.zoomActionKey).toBe('donate.compactQr');
    expect(opening.feedback).toEqual({ tone: 'success', messageKey: 'donate.copiedStatus' });
    expect(opening.qrSizeClass).toContain('w-52');

    const opened = buildDonateDialogViewModel({
      launchState: 'opened',
      copyState: 'copied',
      qrZoomed: false,
    });
    expect(opened.feedback).toEqual({ tone: 'success', messageKey: 'donate.openedStatus' });

    const copyError = buildDonateDialogViewModel({
      launchState: 'opened',
      copyState: 'error',
      qrZoomed: false,
    });
    expect(copyError.feedback).toEqual({ tone: 'error', messageKey: 'donate.copyError' });

    const launchError = buildDonateDialogViewModel({
      launchState: 'error',
      copyState: 'error',
      qrZoomed: false,
    });
    expect(launchError.feedback).toEqual({ tone: 'error', messageKey: 'donate.launchError' });
  });
});

describe('Donate Modal Bottles-Inspired Anti-AI-Slop & Verified Trakteer Contracts', () => {
  const svelteFiles = [
    'src/lib/modules/donate/components/DonateDialog.svelte',
    'src/lib/modules/donate/components/DonateHeroHeader.svelte',
    'src/lib/modules/donate/components/DonateSupportSection.svelte',
    'src/lib/modules/donate/components/DonateGuideSteps.svelte',
    'src/lib/modules/donate/components/DonateTrustFooter.svelte',
  ];

  it('enforces clean typography (>= 0.8125rem), no AppBadge, no nested card cages, no hardcoded hex, and no blur/transition-all', () => {
    for (const filePath of svelteFiles) {
      const source = readRepoFile(filePath);
      expect(source).not.toContain('AppBadge');
      expect(source).not.toMatch(/\btext-(?:xs|2xs|3xs)\b/);
      expect(source).not.toContain('transition-all');
      expect(source).not.toContain('backdrop-blur');
      expect(source).not.toMatch(/bg-tt-surface-2\/\d+/);
      expect(source).not.toMatch(/uppercase\s+tracking-wider/);
      expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }

    const supportSource = readRepoFile(
      'src/lib/modules/donate/components/DonateSupportSection.svelte',
    );
    expect(supportSource).toContain('data-donate-action="open-trakteer"');
    expect(supportSource).toContain('data-donate-action="copy-link"');
    expect(supportSource).toContain('data-donate-action="zoom-qr"');
    expect(supportSource).toContain('min-h-[44px]');
    expect(supportSource).toContain('rounded');
  });

  it('defines calibrated Light & Dark --tt-donate-* surface tokens symmetrically in tokens.css', () => {
    const tokensCss = readRepoFile('src/lib/shared/styles/tokens.css');
    const requiredTokens = [
      '--tt-donate-panel-bg',
      '--tt-donate-panel-border',
      '--tt-donate-control-bg',
      '--tt-donate-control-hover',
      '--tt-donate-text-muted',
    ];
    for (const token of requiredTokens) {
      const matches = tokensCss.match(new RegExp(token, 'g')) ?? [];
      expect(matches.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('documents accurate non-direct QRIS compatibility, camera scanner support, and 3-step donation guide in EN & ID', () => {
    const enCommon = JSON.parse(readRepoFile('src/locales/en/shared/common.json')) as {
      donate: Record<string, string>;
    };
    const idCommon = JSON.parse(readRepoFile('src/locales/id/shared/common.json')) as {
      donate: Record<string, string>;
    };

    expect(Object.keys(enCommon.donate).sort()).toEqual(Object.keys(idCommon.donate).sort());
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
    expect(enCommon.donate.copyError).toContain('trakteer.id/gnurendang');

    expect(idCommon.donate.qrCompatNote).toContain('bukan kode tagihan QRIS');
    expect(idCommon.donate.qrCompatNote).toContain('Google Lens');
    expect(idCommon.donate.guideStep3Desc).toContain('QRIS');
    expect(idCommon.donate.copyError).toContain('trakteer.id/gnurendang');
  });
});
