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
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { LearningCertificateDto } from '@/core/ipc/contracts';
import {
  getCurriculumChapters,
  type CertificateTier,
  type ChapterCertificateEvaluation,
} from '@/core/learning';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { ensureLearningLocalesRegistered } from '#lib/modules/modes/learning/logic/learning-locales.js';
import {
  buildCertificateDocumentViewModel,
  buildSealSpec,
  formatCertificateIssuedDate,
  resolveRecipientScaleClass,
} from '#lib/modules/modes/learning/logic/certificate-presenter.js';
import CertificateDocument from '#lib/modules/modes/learning/components/CertificateDocument.svelte';
import CertificateModal from '#lib/modules/modes/learning/components/CertificateModal.svelte';
import CertificateTierSeal from '#lib/modules/modes/learning/components/CertificateTierSeal.svelte';
import CertificatesGalleryView from '#lib/modules/modes/learning/components/CertificatesGalleryView.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function parseHexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return [r, g, b];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexToRgb(hex).map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lA = relativeLuminance(hexA);
  const lB = relativeLuminance(hexB);
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

function extractCssVars(block: string): Record<string, string> {
  const map: Record<string, string> = {};
  const regex = /(--tt-cert-[a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  for (const match of block.matchAll(regex)) {
    map[match[1]!] = match[2]!;
  }
  return map;
}

function makeCert(
  tier: CertificateTier,
  overrides: Partial<LearningCertificateDto> = {},
): LearningCertificateDto {
  return {
    certificate_id: `cert-${tier}-1234`,
    chapter_id: 'ch01_home_row',
    language: 'en',
    tier,
    wpm: 42,
    accuracy: 97.4,
    consistency: 88.6,
    issued_at: '2026-11-24T10:00:00Z',
    earned_stars: tier === 'distinction' ? 210 : tier === 'gold' ? 152 : 80,
    max_stars: 210,
    ...overrides,
  };
}

const GOLD_EVAL: ChapterCertificateEvaluation = {
  chapterId: 'ch01_home_row',
  language: 'en',
  eligible: true,
  tier: 'gold',
  completedLevels: 7,
  totalLevels: 7,
  completedSubLevels: 70,
  totalSubLevels: 70,
  earnedStars: 152,
  maxStars: 210,
  starPct: 72,
  goldStarThreshold: 105,
  avgWpm: 42,
  avgAccuracy: 97.4,
  avgConsistency: 88.6,
  nextTier: 'distinction',
  starsNeededForNextTier: 58,
};

describe('Learning Certificate 7-Stage UNIX Pipeline', () => {
  const i18n = useI18n();
  const chapters = getCurriculumChapters();
  const firstChapter = chapters[0]!;

  beforeAll(async () => {
    await ensureLearningLocalesRegistered();
  });

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('enforces WCAG 2.2 AA contrast mathematically for all 3 tiers in Light and Dark tokens.css', () => {
    const tokensCss = readRepoFile('src/lib/shared/styles/tokens.css');
    const darkMarker = tokensCss.indexOf('[data-theme="dark"]');
    expect(darkMarker).toBeGreaterThan(0);

    const lightVars = extractCssVars(tokensCss.slice(0, darkMarker));
    const darkVars = extractCssVars(tokensCss.slice(darkMarker));

    const tiers: readonly CertificateTier[] = ['silver', 'gold', 'distinction'];
    for (const [modeName, vars] of [
      ['light', lightVars],
      ['dark', darkVars],
    ] as const) {
      const paperStarEmpty = vars['--tt-cert-paper-star-empty'];
      expect(paperStarEmpty, `${modeName} missing --tt-cert-paper-star-empty`).toBeDefined();

      for (const tier of tiers) {
        const paper = vars[`--tt-cert-${tier}-paper`]!;
        const ink = vars[`--tt-cert-${tier}-ink`]!;
        const inkMuted = vars[`--tt-cert-${tier}-ink-muted`]!;
        const accent = vars[`--tt-cert-${tier}-accent`]!;
        const frame = vars[`--tt-cert-${tier}-frame`]!;
        const rule = vars[`--tt-cert-${tier}-rule`]!;
        const ribbon = vars[`--tt-cert-${tier}-ribbon`]!;
        const star = vars[`--tt-cert-${tier}-star`]!;
        const sealBg = vars[`--tt-cert-${tier}-seal-bg`]!;
        const sealFg = vars[`--tt-cert-${tier}-seal-fg`]!;

        expect(contrastRatio(ink, paper), `${modeName} ${tier} ink/paper`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(inkMuted, paper), `${modeName} ${tier} inkMuted/paper`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(accent, paper), `${modeName} ${tier} accent/paper`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(sealFg, sealBg), `${modeName} ${tier} sealFg/sealBg`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(frame, paper), `${modeName} ${tier} frame/paper`).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(rule, paper), `${modeName} ${tier} rule/paper`).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(ribbon, paper), `${modeName} ${tier} ribbon/paper`).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(star, paper), `${modeName} ${tier} star/paper`).toBeGreaterThanOrEqual(3.0);
        expect(contrastRatio(paperStarEmpty!, paper), `${modeName} ${tier} emptyStar/paper`).toBeGreaterThanOrEqual(3.0);
      }
    }
  });

  it('generates valid distinct geometric seals with sheet vs compact LOD', () => {
    const silverSpec = buildSealSpec('silver');
    const goldSpec = buildSealSpec('gold');
    const distinctionSpec = buildSealSpec('distinction');

    expect(silverSpec.radialTicks.length).toBeGreaterThan(20);
    expect(silverSpec.medallionPath).toBeNull();
    expect(silverSpec.stars).toHaveLength(1);

    expect(goldSpec.medallionPath).toContain('Q');
    expect(goldSpec.ribbonPaths).toHaveLength(2);
    expect(goldSpec.stars).toHaveLength(2);

    expect(distinctionSpec.medallionPath).toContain('Q');
    expect(distinctionSpec.laurelLeaves.length).toBeGreaterThanOrEqual(8);
    expect(distinctionSpec.stars).toHaveLength(3);

    const { container: sheetSvg } = render(CertificateTierSeal, {
      props: { tier: 'gold', size: 'sheet', ariaLabel: 'Tier II Seal' },
    });
    expect(sheetSvg.querySelector('text')?.textContent?.trim()).toBe('II');

    cleanup();
    const { container: compactSvg } = render(CertificateTierSeal, {
      props: { tier: 'gold', size: 'compact', ariaLabel: 'Tier II Seal' },
    });
    expect(compactSvg.querySelector('text')).toBeNull();
  });

  it('handles active, historical, legacy null-star/null-consistency, and long recipient names', () => {
    expect(resolveRecipientScaleClass('bagas123')).toBe('normal');
    expect(resolveRecipientScaleClass('Alexander Montgomery-Vance')).toBe('medium');
    expect(resolveRecipientScaleClass('Alexander-Maximilian Montgomery-Vance Jr.')).toBe('long');

    const legacyCert = makeCert('silver', {
      consistency: null,
      earned_stars: null,
      max_stars: null,
    });
    const legacyVm = buildCertificateDocumentViewModel({
      certificate: legacyCert,
      chapter: firstChapter,
      profileName: 'Alexander-Maximilian Montgomery-Vance Jr.',
      speedUnit: 'wpm',
      chapterEval: null,
      isHistorical: true,
      supersededByTier: 'distinction',
      locale: 'en',
    });
    expect(legacyVm.documentKind).toBe('chapter_historical');
    expect(legacyVm.ledgerColumnCount).toBe(3);
    expect(legacyVm.snapshotStars).toBeNull();
    expect(legacyVm.consistencyRounded).toBeNull();
    expect(legacyVm.recipientScale).toBe('long');

    const { container } = render(CertificateDocument, {
      props: {
        certificate: legacyCert,
        chapter: firstChapter,
        chapterTitle: 'Home Row Foundation',
        profileName: 'Alexander-Maximilian Montgomery-Vance Jr.',
        languageLabel: 'English',
        speedUnit: 'wpm',
        chapterEval: GOLD_EVAL,
        isHistorical: true,
        supersededByTier: 'distinction',
      },
    });
    expect(container.querySelector('.tf-cert-ledger')?.getAttribute('data-ledger-cols')).toBe('3');
    expect(container.querySelector('.tf-cert-recipient')?.getAttribute('data-recipient-scale')).toBe('long');
    expect(container.textContent).toContain('N/A');
    expect(container.textContent).not.toContain('—');
    // Must not leak live Tier II/III evaluation stars into historical null-star records.
    expect(container.textContent).not.toContain('152 / 210');
  });

  it('formats issued dates according to the active EN/ID locale', () => {
    const enDate = formatCertificateIssuedDate('2026-11-24T10:00:00Z', 'en');
    const idDate = formatCertificateIssuedDate('2026-11-24T10:00:00Z', 'id');
    expect(enDate).toContain('2026');
    expect(idDate).toContain('2026');
    expect(enDate).not.toBe('');
    expect(idDate).not.toBe('');
  });

  it('enforces proper ARIA list ownership and primary Print action hierarchy', () => {
    const { container: gallery } = render(CertificatesGalleryView, {
      props: {
        certificates: [makeCert('gold')],
        chapters,
        resolveLanguageLabel: () => 'English',
        resolveChapterEvaluation: () => GOLD_EVAL,
        speedUnit: 'wpm',
        ongotocurriculum: vi.fn(),
        oninspectcertificate: vi.fn(),
      },
    });
    const listEl = gallery.querySelector('[role="list"]');
    expect(listEl).not.toBeNull();
    for (const child of Array.from(listEl!.children)) {
      expect(child.getAttribute('role')).toBe('listitem');
    }

    cleanup();
    const { container: modal } = render(CertificateModal, {
      props: {
        certificate: makeCert('gold'),
        allCertificates: [makeCert('gold')],
        chapters,
        profileName: 'bagas123',
        resolveLanguageLabel: () => 'English',
        resolveChapterEvaluation: () => GOLD_EVAL,
        speedUnit: 'wpm',
        onclose: vi.fn(),
      },
    });
    const dialog = modal.ownerDocument.querySelector('[role="dialog"]');
    expect(dialog).not.toBeNull();
    const buttons = Array.from(dialog!.querySelectorAll('button'));
    const printBtn = buttons.find((b) => b.textContent?.includes('Print / Save PDF'));
    const closeBtn = buttons.find((b) => b.textContent?.trim() === 'Close');
    expect(printBtn).toBeDefined();
    expect(closeBtn).toBeDefined();
    expect(printBtn?.className).toContain('bg-tt-primary');
    expect(closeBtn?.className).not.toContain('bg-tt-primary');
  });

  it('locks anti-slop, SSOT CSS scope, zero duplicated inline vars, and zero raw hex in print CSS', () => {
    const certFiles = [
      'src/lib/modules/modes/learning/components/CertificateDocument.svelte',
      'src/lib/modules/modes/learning/components/CertificateModal.svelte',
      'src/lib/modules/modes/learning/components/CertificateTierSeal.svelte',
      'src/lib/modules/modes/learning/components/CertificatesGalleryView.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateSheetHeader.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateSheetBody.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateLedgerBar.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateSheetFooter.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateTierLegend.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateMiniCard.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateChapterGroup.svelte',
    ];

    for (const relPath of certFiles) {
      const src = readRepoFile(relPath);
      const markup = src.slice(src.indexOf('</script>'));
      expect(src, `${relPath} must not duplicate inline --cert- style bindings`).not.toContain('style:--cert-');
      expect(src, `${relPath} must not contain hardcoded hex`).not.toMatch(/#[0-9a-fA-F]{6}\b/);
      expect(src, `${relPath} must not contain HUD corner SVGs`).not.toContain('tf-cert-corner');
      expect(markup, `${relPath} must not contain em-dash in markup`).not.toContain('—');
      expect(src, `${relPath} must not contain text-2xs/3xs`).not.toMatch(/text-(2|3)xs/);
    }

    const printCss = readRepoFile(
      'src/lib/modules/modes/learning/components/certificates/certificate-print.css',
    );
    const printCssNoComments = printCss.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(printCssNoComments).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(printCssNoComments).not.toContain(':global(');
    expect(printCssNoComments).toContain(':where(body:has(.tf-cert-sheet)) *');
    expect(printCssNoComments).toContain('.app-dialog-portal-root:has(.tf-cert-sheet) > div');
    expect(printCssNoComments).toContain("[role='dialog']:has(.tf-cert-sheet)");
    expect(printCssNoComments.indexOf('@page')).toBeGreaterThanOrEqual(0);
    expect(printCssNoComments.indexOf('@page')).toBeLessThan(
      printCssNoComments.indexOf('@media print'),
    );
    expect(printCssNoComments).toContain('print-color-adjust: exact');
    expect(printCssNoComments).toContain('var(--tt-cert-silver-paper-print)');
    expect(printCssNoComments).toContain('var(--tt-cert-gold-paper-print)');
    expect(printCssNoComments).toContain('var(--tt-cert-distinction-paper-print)');
  });
});
