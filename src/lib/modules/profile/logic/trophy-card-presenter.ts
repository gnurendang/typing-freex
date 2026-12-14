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
 * Trophy Card Presenter (Stage 5 UNIX Pipeline)
 * Pure headless projection mapping AchievementItem + speedUnit + i18n translator
 * into a clean, render-ready TrophyCardViewModel.
 * Zero Svelte, zero DOM, zero store dependencies.
 */

import {
  formatMissionDescription,
  formatTierDisplay,
  getDifficultyScopeKind,
  getMissionEligibleDifficulties,
  getMissionEligibleModes,
  type AchievementDefinition,
  type AdvancementRankMeta,
  type DifficultyScope,
  type DifficultyScopeKind,
  type SpeedUnit,
  type TierMeta,
} from '@/core/achievements';
import type { AchievementItem, GalleryDifficultyTag } from '../types/profile-ui.types';
import { resolveTrophyTierDetails, type Translator } from './trophy-item-resolver';

export interface ConstraintBadge {
  key: string;
  label: string;
}

export interface DifficultyBadgeItem {
  key: DifficultyScope;
  label: string;
  badgeClasses: string;
}

export interface ModeBadgeItem {
  key: string;
  label: string;
}

export interface TrophyProgressViewModel {
  currentFormatted: string;
  targetFormatted: string;
  ratio: number; // 0..1 for GPU transform: scaleX(ratio)
  percent: number; // 0..100
  isMaxTier: boolean;
  isMultiCountAdvancement: boolean;
  unitSuffix: string;
}

export interface TrophyCardViewModel {
  id: string;
  isAdvancement: boolean;
  isUnlocked: boolean;
  isSpeedMetric: boolean;
  title: string;
  description: string;
  difficultyBadges: DifficultyScope[];
  difficultyItems: DifficultyBadgeItem[];
  difficultyScopeKind: DifficultyScopeKind;
  difficultyScopeLabel: string;
  isHardcoreExclusive: boolean;
  eligibleModes: string[];
  eligibleModesText: string;
  modeItems: ModeBadgeItem[];
  constraintBadges: ConstraintBadge[];
  constraintsText: string;
  tierMeta: TierMeta;
  rankMeta: AdvancementRankMeta | null;
  badgeText: string;
  nextTierLabel: string | null;
  progress: TrophyProgressViewModel;
  accentColor: string;
  totalTiers: number;
  currentTier: number;
  unlockedAt: string | null;
}

export function resolveGalleryDifficultyTag(
  def: AchievementDefinition,
): GalleryDifficultyTag | null {
  const diffScope = getDifficultyScopeKind(getMissionEligibleDifficulties(def));
  if (diffScope === 'master_only') {
    return {
      key: 'master',
      badgeClasses: getDifficultyBadgeClasses('master'),
      labelKey: 'arena.diffMaster',
    };
  }
  if (diffScope === 'expert_only') {
    return {
      key: 'expert',
      badgeClasses: getDifficultyBadgeClasses('expert'),
      labelKey: 'arena.diffExpert',
    };
  }
  if (diffScope === 'normal_only') {
    return {
      key: 'normal',
      badgeClasses: getDifficultyBadgeClasses('normal'),
      labelKey: 'arena.diffNormal',
    };
  }
  if (diffScope === 'hardcore') {
    return {
      key: 'hardcore',
      badgeClasses: getDifficultyBadgeClasses('expert'),
      labelKey: 'achievements.difficultyHardcore',
    };
  }
  return null;
}

export function getDifficultyLabel(diff: DifficultyScope, t: Translator): string {
  if (diff === 'expert') return t('arena.diffExpert');
  if (diff === 'master') return t('arena.diffMaster');
  return t('arena.diffNormal');
}

export function getDifficultyBadgeClasses(diff: DifficultyScope): string {
  if (diff === 'expert') {
    return 'bg-tt-diff-expert-bg text-tt-diff-expert-fg border-0';
  }
  if (diff === 'master') {
    return 'bg-tt-diff-master-bg text-tt-diff-master-fg border-0';
  }
  return 'bg-tt-diff-normal-bg text-tt-diff-normal-fg border-0';
}

export function getModeLabel(mode: string, t: Translator): string {
  switch (mode) {
    case 'time':
      return t('arena.modeTime');
    case 'words':
      return t('arena.modeWords');
    case 'quote':
      return t('arena.modeQuote');
    case 'tech':
      return t('arena.modeTech');
    case 'zen':
      return t('arena.modeZen');
    case 'custom':
      return t('arena.modeCustom');
    default:
      return mode.charAt(0).toUpperCase() + mode.slice(1);
  }
}

function formatCompactDuration(seconds: number): string {
  if (seconds >= 60 && seconds % 60 === 0) {
    return `${seconds / 60}m`;
  }
  return `${seconds}s`;
}

function formatMetricValue(value: number, isSpeedMetric: boolean, speedUnit: SpeedUnit): string {
  const scaled = isSpeedMetric && speedUnit === 'cpm' ? value * 5 : value;
  return scaled.toLocaleString();
}

export function buildTrophyCardViewModel(
  item: AchievementItem,
  speedUnit: SpeedUnit,
  t: Translator,
): TrophyCardViewModel {
  const def = item.definition;
  const isAdvancement = def.category === 'advancement';
  const isSpeedMetric = Boolean(def.isSpeedMetric);
  const currentTier = item.currentTier;
  const totalTiers = def.tiers.length;
  const isUnlocked = item.isUnlocked;

  const details = resolveTrophyTierDetails(item, t);
  const tierMeta = details.tierMeta;
  const rankMeta = details.rankMeta;
  const displayTierDef = details.tierDef;

  const nextTierDef = !isAdvancement
    ? def.tiers.find((td) => td.tier === currentTier + 1) ?? null
    : null;

  const title = details.title;
  const rawDesc = nextTierDef
    ? t(nextTierDef.descKey)
    : displayTierDef.descKey
      ? t(displayTierDef.descKey)
      : '';
  const description = formatMissionDescription(rawDesc, speedUnit);

  // Difficulty scope & badges
  const difficultyBadges = getMissionEligibleDifficulties(def);
  const difficultyItems: DifficultyBadgeItem[] = difficultyBadges.map((diff) => ({
    key: diff,
    label: getDifficultyLabel(diff, t),
    badgeClasses: getDifficultyBadgeClasses(diff),
  }));
  const difficultyScopeKind = getDifficultyScopeKind(difficultyBadges);
  const isHardcoreExclusive =
    difficultyScopeKind === 'expert_only' ||
    difficultyScopeKind === 'master_only' ||
    difficultyScopeKind === 'hardcore';

  const difficultyScopeLabel =
    difficultyScopeKind === 'normal_only'
      ? t('achievements.difficultyNormalOnly')
      : difficultyScopeKind === 'expert_only'
        ? t('achievements.difficultyExpertOnly')
        : difficultyScopeKind === 'master_only'
          ? t('achievements.difficultyMasterOnly')
          : difficultyScopeKind === 'hardcore'
            ? t('achievements.difficultyHardcore')
            : t('achievements.difficultyAll');

  // Eligible modes
  const eligibleModes = getMissionEligibleModes(def);
  const modeItems: ModeBadgeItem[] = eligibleModes.map((modeKey) => ({
    key: modeKey,
    label: getModeLabel(modeKey, t),
  }));

  // Explicit constraint chips (duration, accuracy, punctuation, numbers, zero backspace, variant)
  const constraintBadges: ConstraintBadge[] = [];
  if (def.minDuration && def.minDuration > 0) {
    constraintBadges.push({
      key: 'duration',
      label: t('achievements.constraintMinDuration', {
        duration: formatCompactDuration(def.minDuration),
      }),
    });
  }
  if (def.constraints?.modeVariantLabel) {
    constraintBadges.push({
      key: 'variant',
      label: def.constraints.modeVariantLabel,
    });
  }
  if (def.constraints?.requirePerfectAccuracy || def.constraints?.minAccuracy === 100) {
    constraintBadges.push({
      key: 'acc100',
      label: t('achievements.constraintPerfectAcc'),
    });
  } else if (def.constraints?.minAccuracy) {
    constraintBadges.push({
      key: 'accMin',
      label: t('achievements.constraintMinAcc', { acc: def.constraints.minAccuracy }),
    });
  }
  if (def.constraints?.minConsistency) {
    constraintBadges.push({
      key: 'consistency',
      label: t('achievements.constraintMinConsistency', {
        val: def.constraints.minConsistency,
      }),
    });
  }
  if (def.constraints?.requireZeroBackspace) {
    constraintBadges.push({
      key: 'zeroBs',
      label: t('achievements.constraintZeroBackspace'),
    });
  }
  if (def.constraints?.requirePunctuation) {
    constraintBadges.push({
      key: 'punctuation',
      label: t('achievements.constraintPunctuation'),
    });
  }
  if (def.constraints?.requireNumbers) {
    constraintBadges.push({
      key: 'numbers',
      label: t('achievements.constraintNumbers'),
    });
  }

  // Badge display & progress calculations
  let badgeText: string;
  let nextTierLabel: string | null = null;
  let accentColor: string;
  let progress: TrophyProgressViewModel;

  const unitSuffix = isSpeedMetric ? (speedUnit === 'cpm' ? ' CPM' : ' WPM') : '';

  if (isAdvancement && rankMeta) {
    badgeText = t(rankMeta.labelKey);
    accentColor = isUnlocked ? rankMeta.accentColor : 'var(--tt-text-secondary)';
    const target = Math.max(
      1,
      item.progress.target_value > 0
        ? item.progress.target_value
        : (def.tiers[0]?.target ?? 1),
    );
    const current = isUnlocked ? target : Math.min(target, item.progress.current_value);
    const ratio = target > 0 ? Math.min(1, Math.max(0, current / target)) : 0;

    progress = {
      currentFormatted: current.toLocaleString(),
      targetFormatted: target.toLocaleString(),
      ratio,
      percent: Math.round(ratio * 100),
      isMaxTier: isUnlocked,
      isMultiCountAdvancement: target > 1,
      unitSuffix: '',
    };
  } else {
    const tierDisplay = formatTierDisplay(isUnlocked ? currentTier : 0, t);
    badgeText = tierDisplay.badge;
    accentColor = isUnlocked ? tierMeta.accentColor : 'var(--tt-text-secondary)';

    const isMaxTier = !nextTierDef && currentTier >= totalTiers;
    const targetVal = nextTierDef
      ? nextTierDef.target
      : (def.tiers[totalTiers - 1]?.target ?? 1);
    const currentVal = item.progress.current_value;
    const ratio = isMaxTier
      ? 1
      : targetVal > 0
        ? Math.min(1, Math.max(0, currentVal / targetVal))
        : 0;

    if (nextTierDef) {
      nextTierLabel = formatTierDisplay(nextTierDef.tier, t).badge;
    }

    progress = {
      currentFormatted: formatMetricValue(currentVal, isSpeedMetric, speedUnit),
      targetFormatted: formatMetricValue(targetVal, isSpeedMetric, speedUnit),
      ratio,
      percent: Math.round(ratio * 100),
      isMaxTier,
      isMultiCountAdvancement: false,
      unitSuffix,
    };
  }

  const eligibleModesText = modeItems.map((m) => m.label).join(' · ');
  const constraintsText = constraintBadges.map((c) => c.label).join(' · ');
  const unlockedAt = item.progress.unlocked_at ?? null;

  return {
    id: def.id,
    isAdvancement,
    isUnlocked,
    isSpeedMetric,
    title,
    description,
    difficultyBadges,
    difficultyItems,
    difficultyScopeKind,
    difficultyScopeLabel,
    isHardcoreExclusive,
    eligibleModes,
    eligibleModesText,
    modeItems,
    constraintBadges,
    constraintsText,
    tierMeta,
    rankMeta,
    badgeText,
    nextTierLabel,
    progress,
    accentColor,
    totalTiers,
    currentTier,
    unlockedAt,
  };
}
