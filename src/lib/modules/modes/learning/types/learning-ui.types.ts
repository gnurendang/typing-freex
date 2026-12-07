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
 * Pure headless UI view-model contracts for Learning Mode Curriculum,
 * TypingMeter, and Certificates (UNIX Stage 1 — zero runtime dependencies).
 */

import type {
  CertificateTier,
  FingerGroupId,
  HandDominanceKind,
  KeyboardRowZone,
  KeyMasteryTier,
  LearningChapterDef,
  LearningLevelDef,
  LevelLanguageScopeMode,
  TypingMeterLens,
  TypingMeterTone,
} from '@/core/learning';

export interface ChapterSidebarItemViewModel {
  readonly chapter: LearningChapterDef;
  readonly orderLabel: string;
  readonly isSelected: boolean;
  readonly isUnlocked: boolean;
  readonly isCompleted: boolean;
  readonly hasCertificate: boolean;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedStages: number;
  readonly totalStages: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly progressScale: number;
}

export interface ChapterHeroViewModel {
  readonly supportsLanguage: boolean;
  readonly languageScopeMode: LevelLanguageScopeMode;
  readonly languageLevelCount: number;
  readonly universalLevelCount: number;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedStages: number;
  readonly totalStages: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly starCompletionPct: number;
  readonly starCompletionScale: number;
}

export interface TypingMeterKpiViewModel {
  readonly id: 'mastered' | 'latency' | 'accuracy' | 'balance';
  readonly labelKey: string;
  readonly valueText: string;
  readonly subtextKind: 'tested' | 'speed' | 'no_data' | 'attempts' | 'balance';
  readonly subtextValue?: string;
  readonly subtextKey?: string;
  readonly subtextParams?: Readonly<Record<string, number | string>>;
  readonly highlight: boolean;
}

export interface TypingMeterTierDistributionItem {
  readonly id: KeyMasteryTier;
  readonly labelKey: string;
  readonly count: number;
  readonly scaleRatio: number;
}

export interface TypingMeterOverviewViewModel {
  readonly kpis: readonly TypingMeterKpiViewModel[];
  readonly totalTrackedKeys: number;
  readonly masteryCoveragePct: number;
  readonly tiers: readonly TypingMeterTierDistributionItem[];
}

export interface TypingMeterFingerColumnViewModel {
  readonly fingerGroup: FingerGroupId;
  readonly scoreText: string;
  readonly ariaScore: number;
  readonly latencyText: string;
  readonly scaleRatio: number;
  readonly tier: KeyMasteryTier;
}

export interface TypingMeterHandSummaryViewModel {
  readonly side: 'left' | 'right';
  readonly labelKey: string;
  readonly metricText: string;
  readonly dominantSide: HandDominanceKind;
}

export interface TypingMeterFingerChartViewModel {
  readonly columns: readonly TypingMeterFingerColumnViewModel[];
  readonly hands: readonly [TypingMeterHandSummaryViewModel, TypingMeterHandSummaryViewModel];
}

export interface TypingMeterRowZoneViewModel {
  readonly zone: KeyboardRowZone;
  readonly masteredKeyCount: number;
  readonly totalKeyCount: number;
  readonly scoreText: string;
  readonly scaleRatio: number;
  readonly tier: KeyMasteryTier;
  readonly accuracyText: string;
  readonly latencyText: string;
  readonly speedText: string | null;
}

export interface TypingMeterLegendItemViewModel {
  readonly id: Exclude<TypingMeterTone, 'idle'>;
  readonly labelKey: string;
  readonly dotClass: string;
}

export interface TypingMeterKeyInspectorViewModel {
  readonly isSpace: boolean;
  readonly activeChar: string;
  readonly fingerGroup: FingerGroupId | null;
  readonly rowZone: KeyboardRowZone | 'space' | null;
  readonly tier: KeyMasteryTier;
  readonly scoreText: string;
  readonly accuracyText: string;
  readonly attemptsText: string | null;
  readonly latencyText: string;
  readonly speedText: string | null;
  readonly bridge: {
    readonly isUnlocked: boolean;
    readonly chapterId: string;
    readonly chapterOrder: number;
    readonly level: LearningLevelDef;
  } | null;
}

export type CertificateUpgradeKind =
  | 'max_tier'
  | 'upgrade_gold'
  | 'upgrade_distinction'
  | 'criteria_fallback';

export interface CertificateUpgradeGuidance {
  readonly kind: CertificateUpgradeKind;
  readonly starsNeeded: number;
}

export interface CertificateLegendItemViewModel {
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly titleKey: string;
  readonly criteriaShortKey: string;
  readonly count: number;
}

export interface CertificateMiniCardViewModel {
  readonly certificateId: string;
  readonly chapterId: string;
  readonly chapterOrder: number | null;
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly titleKey: string;
  readonly sealSubtitleKey: string;
  readonly serial: string;
  readonly issuedDateText: string;
  readonly speedValue: number;
  readonly accuracyRounded: number;
  readonly earnedStars: number | null;
  readonly maxStars: number | null;
  readonly upgradeGuidance: CertificateUpgradeGuidance;
  readonly criteriaShortKey: string;
}

export type { TypingMeterLens };
