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
 * Pure Headless Certificate Visual Presenter (UNIX Rule of Separation).
 * Zero Svelte, DOM, or reactive store dependencies.
 *
 * Maps each canonical `CertificateTier` (`silver` | `gold` | `distinction`) to
 * deterministic WCAG 2.2 AA theme metadata, non-color star count (1..3),
 * gallery statistics, and formal serial formatting.
 */

import type { LearningCertificateDto } from '@/core/ipc/contracts';
import {
  getCertificateTierRank,
  type CertificateTier,
  type LearningChapterDef,
} from '@/core/learning';

export type CertificateBadgeVariant = 'muted' | 'warning' | 'success';

export interface CertificateTierTheme {
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly cssTierAttr: CertificateTier;
  readonly badgeVariant: CertificateBadgeVariant;
  readonly titleKey: string;
  readonly taglineKey: string;
  readonly criteriaShortKey: string;
  readonly criteriaFullKey: string;
  readonly sealSubtitleKey: string;
  readonly nextTier: CertificateTier | null;
}

export interface CertificateGalleryStats {
  readonly totalCount: number;
  readonly silverCount: number;
  readonly goldCount: number;
  readonly distinctionCount: number;
}

export const ORDERED_CERTIFICATE_TIERS: readonly CertificateTier[] = Object.freeze([
  'silver',
  'gold',
  'distinction',
]);

const CERTIFICATE_TIER_THEMES: Readonly<Record<CertificateTier, CertificateTierTheme>> =
  Object.freeze({
    silver: Object.freeze({
      tier: 'silver',
      romanRank: 'I',
      filledStars: 1,
      cssTierAttr: 'silver',
      badgeVariant: 'muted',
      titleKey: 'learning.certificates.tiers.silver',
      taglineKey: 'learning.certificates.tierTaglines.silver',
      criteriaShortKey: 'learning.certificates.tierCriteriaShort.silver',
      criteriaFullKey: 'learning.certificates.tierCriteria.silver',
      sealSubtitleKey: 'learning.certificates.sealSubtitles.silver',
      nextTier: 'gold',
    }),
    gold: Object.freeze({
      tier: 'gold',
      romanRank: 'II',
      filledStars: 2,
      cssTierAttr: 'gold',
      badgeVariant: 'warning',
      titleKey: 'learning.certificates.tiers.gold',
      taglineKey: 'learning.certificates.tierTaglines.gold',
      criteriaShortKey: 'learning.certificates.tierCriteriaShort.gold',
      criteriaFullKey: 'learning.certificates.tierCriteria.gold',
      sealSubtitleKey: 'learning.certificates.sealSubtitles.gold',
      nextTier: 'distinction',
    }),
    distinction: Object.freeze({
      tier: 'distinction',
      romanRank: 'III',
      filledStars: 3,
      cssTierAttr: 'distinction',
      badgeVariant: 'success',
      titleKey: 'learning.certificates.tiers.distinction',
      taglineKey: 'learning.certificates.tierTaglines.distinction',
      criteriaShortKey: 'learning.certificates.tierCriteriaShort.distinction',
      criteriaFullKey: 'learning.certificates.tierCriteria.distinction',
      sealSubtitleKey: 'learning.certificates.sealSubtitles.distinction',
      nextTier: null,
    }),
  });

export function resolveCertificateTierTheme(tier: CertificateTier): CertificateTierTheme {
  return CERTIFICATE_TIER_THEMES[tier] ?? CERTIFICATE_TIER_THEMES.silver;
}

export function formatCertificateSerial(certificateId: string): string {
  const cleaned = certificateId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const partA = cleaned.slice(0, 4).padEnd(4, '0');
  const partB = cleaned.slice(4, 8).padEnd(4, '0');
  return `TFX-${partA}-${partB}`;
}

export function buildCertificateGalleryStats(
  certificates: readonly LearningCertificateDto[],
): CertificateGalleryStats {
  let silverCount = 0;
  let goldCount = 0;
  let distinctionCount = 0;

  for (const cert of certificates) {
    if (cert.tier === 'distinction') {
      distinctionCount++;
    } else if (cert.tier === 'gold') {
      goldCount++;
    } else {
      silverCount++;
    }
  }

  return Object.freeze({
    totalCount: certificates.length,
    silverCount,
    goldCount,
    distinctionCount,
  });
}

export function sortCertificatesByChapterOrder(
  certificates: readonly LearningCertificateDto[],
  chapters: readonly LearningChapterDef[],
): LearningCertificateDto[] {
  const chapterOrder = new Map<string, number>();
  for (const ch of chapters) {
    chapterOrder.set(ch.id, ch.order);
  }

  return [...certificates].sort((a, b) => {
    const orderA = chapterOrder.get(a.chapter_id) ?? Number.MAX_SAFE_INTEGER;
    const orderB = chapterOrder.get(b.chapter_id) ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;

    const rankDiff = getCertificateTierRank(b.tier) - getCertificateTierRank(a.tier);
    if (rankDiff !== 0) return rankDiff;

    return b.issued_at.localeCompare(a.issued_at);
  });
}
