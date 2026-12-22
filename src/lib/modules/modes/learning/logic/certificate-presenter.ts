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
import type { SpeedUnit } from '@/core/typing-engine';
import {
  getCertificateTierRank,
  type CertificateTier,
  type ChapterCertificateEvaluation,
  type LearningChapterDef,
} from '@/core/learning';
import { formatShortCalendarDate } from '#lib/shared/utils/date-format.js';
import { convertLearningSpeed } from './learning-speed-format.js';
import type {
  CertificateChapterGroupViewModel,
  CertificateHistoryItemViewModel,
  CertificateLegendItemViewModel,
  CertificateMiniCardViewModel,
  CertificateUpgradeGuidance,
} from '../types/learning-ui.types.js';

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
  readonly certifiedChapterCount: number;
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
  const uniqueChapters = new Set<string>();

  for (const cert of certificates) {
    uniqueChapters.add(`${cert.language}::${cert.chapter_id}`);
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
    certifiedChapterCount: uniqueChapters.size,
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

/**
 * Single Source of Truth for certificate tier upgrade guidance across Gallery cards and Modal.
 */
export function resolveCertificateUpgradeGuidance(
  tier: CertificateTier,
  evalData: ChapterCertificateEvaluation | null,
): CertificateUpgradeGuidance {
  if (tier === 'distinction') {
    return { kind: 'max_tier', starsNeeded: 0 };
  }
  if (evalData && evalData.nextTier) {
    return {
      kind: evalData.nextTier === 'gold' ? 'upgrade_gold' : 'upgrade_distinction',
      starsNeeded: Math.max(1, evalData.starsNeededForNextTier),
    };
  }
  return { kind: 'criteria_fallback', starsNeeded: 0 };
}

/**
 * Projects the 3-tier certificate legend panel with deterministic per-tier earned counts.
 */
export function buildCertificateLegendViewModels(
  certificates: readonly LearningCertificateDto[],
): readonly CertificateLegendItemViewModel[] {
  const stats = buildCertificateGalleryStats(certificates);
  return ORDERED_CERTIFICATE_TIERS.map((tier) => {
    const theme = resolveCertificateTierTheme(tier);
    const count =
      tier === 'distinction'
        ? stats.distinctionCount
        : tier === 'gold'
          ? stats.goldCount
          : stats.silverCount;
    return {
      tier,
      romanRank: theme.romanRank,
      filledStars: theme.filledStars,
      titleKey: theme.titleKey,
      criteriaShortKey: theme.criteriaShortKey,
      count,
    };
  });
}

/**
 * Resolves the highest tier superseding a given certificate within the same (language, chapter_id),
 * or null if this certificate is currently the highest earned tier.
 */
export function resolveSupersedingCertificateTier(
  cert: LearningCertificateDto,
  allCertificates: readonly LearningCertificateDto[],
): CertificateTier | null {
  const selfRank = getCertificateTierRank(cert.tier);
  let highestRank = selfRank;
  let highestTier: CertificateTier | null = null;

  for (const other of allCertificates) {
    if (other.language !== cert.language || other.chapter_id !== cert.chapter_id) {
      continue;
    }
    const otherRank = getCertificateTierRank(other.tier);
    if (otherRank > highestRank) {
      highestRank = otherRank;
      highestTier = other.tier;
    }
  }

  return highestTier;
}

/**
 * Formats an issued_at ISO timestamp via the shared locale-aware short calendar formatter.
 */
export function formatCertificateIssuedDate(isoTimestamp: string): string {
  return formatShortCalendarDate(isoTimestamp) || isoTimestamp.slice(0, 10);
}

/**
 * Projects a single miniature 16:9 gallery certificate card view-model.
 * Strictly isolates recorded star snapshots on historical certificates so Tier III live stars
 * never overwrite historical Tier I / Tier II records.
 */
export function buildCertificateMiniCardViewModel(input: {
  readonly cert: LearningCertificateDto;
  readonly chapter: LearningChapterDef | null;
  readonly evalData: ChapterCertificateEvaluation | null;
  readonly speedUnit: SpeedUnit;
  readonly isHistorical?: boolean;
  readonly supersededByTier?: CertificateTier | null;
}): CertificateMiniCardViewModel {
  const {
    cert,
    chapter,
    evalData,
    speedUnit,
    isHistorical = false,
    supersededByTier = null,
  } = input;
  const theme = resolveCertificateTierTheme(cert.tier);

  const hasRecordedStars =
    typeof cert.earned_stars === 'number' &&
    typeof cert.max_stars === 'number' &&
    cert.max_stars > 0;
  const earnedStars = hasRecordedStars
    ? cert.earned_stars!
    : !isHistorical && evalData && evalData.maxStars > 0
      ? evalData.earnedStars
      : null;
  const maxStars = hasRecordedStars
    ? cert.max_stars!
    : !isHistorical && evalData && evalData.maxStars > 0
      ? evalData.maxStars
      : null;

  return {
    certificateId: cert.certificate_id,
    chapterId: cert.chapter_id,
    chapterOrder: chapter ? chapter.order : null,
    language: cert.language,
    tier: cert.tier,
    romanRank: theme.romanRank,
    filledStars: theme.filledStars,
    titleKey: theme.titleKey,
    sealSubtitleKey: theme.sealSubtitleKey,
    serial: formatCertificateSerial(cert.certificate_id),
    issuedDateText: formatCertificateIssuedDate(cert.issued_at),
    speedValue: convertLearningSpeed(cert.wpm, speedUnit),
    accuracyRounded: Math.round(cert.accuracy),
    earnedStars,
    maxStars,
    isHistorical,
    supersededByTier,
    upgradeGuidance: resolveCertificateUpgradeGuidance(
      cert.tier,
      isHistorical ? null : evalData,
    ),
    criteriaShortKey: theme.criteriaShortKey,
  };
}

/**
 * Groups preserved Tier I / II / III certificates per (chapter_id, language),
 * ordering chapters by curriculum sequence with the highest earned tier prominent
 * and preserved lower tiers neatly listed as Progress History.
 */
export function buildCertificateChapterGroups(input: {
  readonly certificates: readonly LearningCertificateDto[];
  readonly chapters: readonly LearningChapterDef[];
  readonly speedUnit: SpeedUnit;
  readonly resolveChapterEvaluation?: (
    chapter: LearningChapterDef,
    language: string,
  ) => ChapterCertificateEvaluation;
}): CertificateChapterGroupViewModel[] {
  const { certificates, chapters, speedUnit, resolveChapterEvaluation } = input;
  const chapterById = new Map<string, LearningChapterDef>();
  for (const ch of chapters) {
    chapterById.set(ch.id, ch);
  }

  const buckets = new Map<string, LearningCertificateDto[]>();
  for (const cert of certificates) {
    const key = `${cert.language}::${cert.chapter_id}`;
    const list = buckets.get(key);
    if (list) {
      list.push(cert);
    } else {
      buckets.set(key, [cert]);
    }
  }

  const groups: CertificateChapterGroupViewModel[] = [];
  for (const [groupKey, rows] of buckets.entries()) {
    const sortedRows = [...rows].sort((a, b) => {
      const rankDiff = getCertificateTierRank(b.tier) - getCertificateTierRank(a.tier);
      if (rankDiff !== 0) return rankDiff;
      if (b.wpm !== a.wpm) return b.wpm - a.wpm;
      return b.issued_at.localeCompare(a.issued_at);
    });

    const activeCertificate = sortedRows[0];
    if (!activeCertificate) continue;

    const historyCertificates = sortedRows.slice(1);
    const chapter = chapterById.get(activeCertificate.chapter_id) ?? null;
    const evalData =
      chapter && resolveChapterEvaluation
        ? resolveChapterEvaluation(chapter, activeCertificate.language)
        : null;

    const activeCard = buildCertificateMiniCardViewModel({
      cert: activeCertificate,
      chapter,
      evalData,
      speedUnit,
      isHistorical: false,
      supersededByTier: null,
    });

    const historyItems: CertificateHistoryItemViewModel[] = historyCertificates.map(
      (hist) => {
        const theme = resolveCertificateTierTheme(hist.tier);
        const hasRecordedStars =
          typeof hist.earned_stars === 'number' &&
          typeof hist.max_stars === 'number' &&
          hist.max_stars > 0;
        return {
          certificateId: hist.certificate_id,
          tier: hist.tier,
          romanRank: theme.romanRank,
          filledStars: theme.filledStars,
          titleKey: theme.titleKey,
          sealSubtitleKey: theme.sealSubtitleKey,
          serial: formatCertificateSerial(hist.certificate_id),
          issuedDateText: formatCertificateIssuedDate(hist.issued_at),
          speedValue: convertLearningSpeed(hist.wpm, speedUnit),
          accuracyRounded: Math.round(hist.accuracy),
          earnedStars: hasRecordedStars ? hist.earned_stars! : null,
          maxStars: hasRecordedStars ? hist.max_stars! : null,
          supersededByTier: activeCertificate.tier,
        };
      },
    );

    groups.push({
      groupKey,
      chapterId: activeCertificate.chapter_id,
      chapterOrder: chapter ? chapter.order : null,
      chapter,
      language: activeCertificate.language,
      activeCertificate,
      activeCard,
      historyCertificates,
      historyItems,
    });
  }

  return groups.sort((a, b) => {
    const orderA = a.chapterOrder ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.chapterOrder ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.language.localeCompare(b.language);
  });
}
