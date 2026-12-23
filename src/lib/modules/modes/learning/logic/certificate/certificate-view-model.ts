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
 * Pure Headless Certificate View-Model Builders (UNIX Rule of Separation).
 * Zero Svelte, DOM, or reactive store dependencies.
 *
 * Projects deterministic view-models for the full 16:9 diploma document,
 * gallery mini cards, grouped progress history, tier legend, and upgrade guidance.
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
import { convertLearningSpeed } from '../learning-speed-format.js';
import type {
  CertificateChapterGroupViewModel,
  CertificateDocumentViewModel,
  CertificateHistoryItemViewModel,
  CertificateLegendItemViewModel,
  CertificateMiniCardViewModel,
  CertificateRecipientScale,
  CertificateStarSnapshot,
  CertificateUpgradeGuidance,
} from '../../types/learning-ui.types.js';
import {
  ORDERED_CERTIFICATE_TIERS,
  resolveCertificateDocumentKind,
  resolveCertificateTierTheme,
} from './certificate-tier-registry.js';

export interface CertificateGalleryStats {
  readonly totalCount: number;
  readonly certifiedChapterCount: number;
  readonly silverCount: number;
  readonly goldCount: number;
  readonly distinctionCount: number;
}

export function formatCertificateSerial(certificateId: string): string {
  const cleaned = certificateId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const partA = cleaned.slice(0, 4).padEnd(4, '0');
  const partB = cleaned.slice(4, 8).padEnd(4, '0');
  return `TFX-${partA}-${partB}`;
}

export function formatCertificateIssuedDate(isoTimestamp: string, locale?: string): string {
  return formatShortCalendarDate(isoTimestamp, locale) || isoTimestamp.slice(0, 10);
}

/**
 * Stress-tested recipient name scaling tier so 35-45+ character names fit cleanly
 * inside the 16:9 diploma focal band without overflowing or breaking the aspect ratio.
 */
export function resolveRecipientScaleClass(name: string): CertificateRecipientScale {
  const len = name.trim().length;
  if (len > 32) return 'long';
  if (len > 20) return 'medium';
  return 'normal';
}

/**
 * Strictly isolates recorded star snapshots on historical certificates so live
 * Tier III stars never leak backward into preserved Tier I / Tier II milestones.
 */
export function resolveCertificateSnapshotStars(input: {
  readonly certificate: LearningCertificateDto;
  readonly isHistorical: boolean;
  readonly chapterEval: ChapterCertificateEvaluation | null;
}): CertificateStarSnapshot | null {
  const { certificate, isHistorical, chapterEval } = input;
  if (
    typeof certificate.earned_stars === 'number' &&
    typeof certificate.max_stars === 'number' &&
    certificate.max_stars > 0
  ) {
    return Object.freeze({
      earned: certificate.earned_stars,
      max: certificate.max_stars,
    });
  }
  if (!isHistorical && chapterEval && chapterEval.maxStars > 0) {
    return Object.freeze({
      earned: chapterEval.earnedStars,
      max: chapterEval.maxStars,
    });
  }
  return null;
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
 * Projects the full 16:9 formal diploma view-model consumed by CertificateDocument
 * and its atomic header/body/ledger/footer leaf components.
 */
export function buildCertificateDocumentViewModel(input: {
  readonly certificate: LearningCertificateDto;
  readonly chapter: LearningChapterDef | null;
  readonly profileName: string;
  readonly speedUnit: SpeedUnit;
  readonly chapterEval?: ChapterCertificateEvaluation | null;
  readonly isHistorical?: boolean;
  readonly supersededByTier?: CertificateTier | null;
  readonly locale?: string;
}): CertificateDocumentViewModel {
  const {
    certificate,
    chapter,
    profileName,
    speedUnit,
    chapterEval = null,
    isHistorical = false,
    supersededByTier = null,
    locale,
  } = input;

  const theme = resolveCertificateTierTheme(certificate.tier);
  const supersededTheme = supersededByTier
    ? resolveCertificateTierTheme(supersededByTier)
    : null;
  const snapshotStars = resolveCertificateSnapshotStars({
    certificate,
    isHistorical,
    chapterEval,
  });
  const consistencyRounded =
    typeof certificate.consistency === 'number' && Number.isFinite(certificate.consistency)
      ? Math.round(certificate.consistency)
      : null;

  return Object.freeze({
    documentKind: resolveCertificateDocumentKind(isHistorical),
    tier: certificate.tier,
    romanRank: theme.romanRank,
    filledStars: theme.filledStars,
    titleKey: theme.titleKey,
    sealSubtitleKey: theme.sealSubtitleKey,
    chapterOrder: chapter ? chapter.order : null,
    serialCode: formatCertificateSerial(certificate.certificate_id),
    issuedDateText: formatCertificateIssuedDate(certificate.issued_at, locale),
    speedValue: convertLearningSpeed(certificate.wpm, speedUnit),
    accuracyRounded: Math.round(certificate.accuracy),
    consistencyRounded,
    snapshotStars,
    ledgerColumnCount: snapshotStars ? 4 : 3,
    recipientScale: resolveRecipientScaleClass(profileName),
    isHistorical,
    supersededRank: supersededTheme ? supersededTheme.romanRank : null,
    supersededTitleKey: supersededTheme ? supersededTheme.titleKey : null,
  });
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
  readonly locale?: string;
}): CertificateMiniCardViewModel {
  const {
    cert,
    chapter,
    evalData,
    speedUnit,
    isHistorical = false,
    supersededByTier = null,
    locale,
  } = input;
  const theme = resolveCertificateTierTheme(cert.tier);
  const snapshotStars = resolveCertificateSnapshotStars({
    certificate: cert,
    isHistorical,
    chapterEval: evalData,
  });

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
    issuedDateText: formatCertificateIssuedDate(cert.issued_at, locale),
    speedValue: convertLearningSpeed(cert.wpm, speedUnit),
    accuracyRounded: Math.round(cert.accuracy),
    earnedStars: snapshotStars ? snapshotStars.earned : null,
    maxStars: snapshotStars ? snapshotStars.max : null,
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
  readonly locale?: string;
  readonly resolveChapterEvaluation?: (
    chapter: LearningChapterDef,
    language: string,
  ) => ChapterCertificateEvaluation;
}): CertificateChapterGroupViewModel[] {
  const { certificates, chapters, speedUnit, locale, resolveChapterEvaluation } = input;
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
      locale,
    });

    const historyItems: CertificateHistoryItemViewModel[] = historyCertificates.map(
      (hist) => {
        const theme = resolveCertificateTierTheme(hist.tier);
        const histStars = resolveCertificateSnapshotStars({
          certificate: hist,
          isHistorical: true,
          chapterEval: null,
        });
        return {
          certificateId: hist.certificate_id,
          tier: hist.tier,
          romanRank: theme.romanRank,
          filledStars: theme.filledStars,
          titleKey: theme.titleKey,
          sealSubtitleKey: theme.sealSubtitleKey,
          serial: formatCertificateSerial(hist.certificate_id),
          issuedDateText: formatCertificateIssuedDate(hist.issued_at, locale),
          speedValue: convertLearningSpeed(hist.wpm, speedUnit),
          accuracyRounded: Math.round(hist.accuracy),
          earnedStars: histStars ? histStars.earned : null,
          maxStars: histStars ? histStars.max : null,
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
