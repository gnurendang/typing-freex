<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningProgressDto } from '@/core/ipc/contracts';
  import type {
    LearningLevelDef,
    LearningSubLevelDef,
    LevelSubLevelSummary,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppButton,
    AppCard,
    AppSelect,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import { GraduationCap, LockSimple, Medal, Play, Star, Trophy } from 'phosphor-svelte';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../logic/learning-speed-format.js';
  import { buildLevelCardViewModel } from '../logic/learning-ui-presenter.js';
  import SubLevelStepper from './SubLevelStepper.svelte';

  interface Props {
    level: LearningLevelDef;
    progress: LearningProgressDto | undefined;
    subSummary: LevelSubLevelSummary | undefined;
    isUnlocked: boolean;
    isRecommended: boolean;
    freeExploreEnabled: boolean;
    levelLanguage: string;
    languageOptions: SelectOption[];
    completedLanguages?: readonly string[];
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    speedUnit?: SpeedUnit;
    chapterOrder?: number | null;
    isChapterFinalLevel?: boolean;
    nextChapterOrder?: number | null;
    nextChapterTitleKey?: string | null;
    onlevellanguagechange: (levelId: string, lang: string) => void;
    onstartlevel: (level: LearningLevelDef) => void;
    onstartsublevel: (level: LearningLevelDef, subLevel: LearningSubLevelDef) => void;
  }

  let {
    level,
    progress,
    subSummary,
    isUnlocked,
    isRecommended,
    freeExploreEnabled,
    levelLanguage,
    languageOptions,
    completedLanguages = [],
    subLevelProgressById,
    subLevelUnlockMap,
    speedUnit = 'wpm',
    chapterOrder = null,
    isChapterFinalLevel,
    nextChapterOrder = null,
    nextChapterTitleKey = null,
    onlevellanguagechange,
    onstartlevel,
    onstartsublevel,
  }: Props = $props();

  const { t } = useI18n();

  let isLangMenuOpen = $state(false);

  const vm = $derived(
    buildLevelCardViewModel({
      level,
      progress,
      subSummary,
      isUnlocked,
      isRecommended,
      freeExploreEnabled,
      activeLanguage: levelLanguage,
      completedLanguages,
      isChapterFinalLevel,
      nextChapterOrder,
      nextChapterTitleKey,
    }),
  );

  const showLanguageSelector = $derived(vm.languageScopeMode !== 'universal_only');

  const levelLangMenuHeader = $derived.by(() => {
    if (!showLanguageSelector) return undefined;
    if (vm.languageScopeMode === 'hybrid') {
      return t('learning.levelCard.languageMenuScopeHybrid', {
        langCount: vm.languageSubLevelCount,
        universalCount: vm.universalSubLevelCount,
      });
    }
    return t('learning.levelCard.languageMenuScopeAll', {
      total: vm.languageSubLevelCount,
    });
  });
</script>

<div
  role="listitem"
  data-chapter-final-level={vm.isChapterFinalLevel ? 'true' : undefined}
  class={['relative', isLangMenuOpen ? 'z-30' : 'z-0'].join(' ')}
>
  <AppCard
    padding="p-4 sm:p-5"
    class={[
      '[contain:layout_style] motion-safe:transition-colors',
      isLangMenuOpen ? 'relative z-30' : '',
      vm.isChapterFinalLevel ? 'border-l-[3px] border-l-[var(--tt-chapter-finale-bar)]' : '',
      vm.isRecommended ? 'ring-2 ring-tt-primary' : '',
      !vm.unlocked && !isLangMenuOpen ? 'opacity-80' : '',
    ].filter(Boolean).join(' ')}
  >
    <div class="flex flex-col gap-3.5">
      <!-- Row 1: Identity, Calm Typographic Metadata, Language Selector, Inline Stars, Primary CTA -->
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div class="flex items-start sm:items-center gap-3 min-w-0 flex-1">
          <span
            class={[
              'w-10 h-10 rounded-xl flex items-center justify-center text-sm font-mono font-bold shrink-0 tabular-nums',
              vm.isRecommended
                ? 'bg-tt-primary text-white'
                : vm.isChapterFinalLevel
                  ? 'bg-[var(--tt-chapter-finale-bg)] text-[var(--tt-chapter-finale-fg)] border border-[var(--tt-chapter-finale-border)]'
                  : 'bg-tt-surface-2 text-tt-text',
            ].join(' ')}
          >
            {vm.orderLabel}
          </span>

          <div class="flex flex-col gap-1 min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h3 class="text-base font-bold text-tt-text leading-snug">
                {t(level.titleKey)}
              </h3>
              {#if vm.isRecommended}
                <span class="text-[0.8125rem] font-semibold text-tt-primary shrink-0">
                  {t('learning.levelCard.recommendedBadge')}
                </span>
              {/if}
            </div>

            <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.8125rem] text-tt-text-secondary tabular-nums">
              <span
                class={vm.isChapterFinalLevel
                  ? 'inline-flex items-center gap-1 font-semibold text-[var(--tt-chapter-finale-accent)]'
                  : level.archetype === 'chapter_exam'
                    ? 'inline-flex items-center gap-1 font-semibold text-tt-text'
                    : ''}
              >
                {#if vm.isChapterFinalLevel}
                  <GraduationCap
                    class="w-3.5 h-3.5 text-[var(--tt-chapter-finale-accent)] shrink-0"
                    weight="fill"
                    aria-hidden="true"
                  />
                {:else if level.archetype === 'chapter_exam'}
                  <Medal class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="fill" aria-hidden="true" />
                {/if}
                <span>{t(`learning.archetypes.${level.archetype}`)}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {freeExploreEnabled
                  ? t('learning.sublevels.badgeTotalOnly', { total: vm.totalSubLevels })
                  : t('learning.sublevels.badgeProgress', {
                      completed: vm.completedSubLevels,
                      total: vm.totalSubLevels,
                    })}
              </span>
              {#if !showLanguageSelector}
                <span aria-hidden="true">·</span>
                <span>{t('learning.levelCard.universalBadge')}</span>
              {:else if vm.unlockedViaOtherLanguage}
                <span aria-hidden="true">·</span>
                <span
                  class="font-medium text-tt-success"
                  aria-label={t('learning.levelCard.clearedOtherLangAria', {
                    count: vm.completedLanguageCount,
                  })}
                >
                  {t('learning.levelCard.clearedOtherLangBadge', {
                    count: vm.completedLanguageCount,
                  })}
                </span>
              {/if}
            </div>

            <p class="text-sm text-tt-text-secondary leading-relaxed">
              {t(level.objectiveKey)}
            </p>
            {#if vm.isChapterFinalLevel}
              <p class="text-[0.8125rem] font-medium text-[var(--tt-chapter-finale-accent)] leading-snug">
                {#if vm.nextChapterOrder !== null && vm.nextChapterTitleKey && chapterOrder !== null}
                  {t('learning.levelCard.unlocksNextChapter', {
                    order: chapterOrder,
                    nextOrder: vm.nextChapterOrder,
                    nextTitle: t(vm.nextChapterTitleKey),
                  })}
                {:else}
                  {t('learning.levelCard.finalCurriculumLevel')}
                {/if}
              </p>
            {/if}
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-3 shrink-0 lg:justify-end">
          {#if showLanguageSelector}
            <div class="w-48 sm:w-52 shrink-0">
              <AppSelect
                value={levelLanguage}
                options={languageOptions}
                size="sm"
                block={true}
                align="right"
                menuHeader={levelLangMenuHeader}
                ariaLabel={t('learning.levelCard.levelLanguageAria')}
                onchange={(val) => onlevellanguagechange(level.id, String(val))}
                onopenchange={(open) => (isLangMenuOpen = open)}
              />
            </div>
          {/if}

          {#if !freeExploreEnabled}
            <div
              class="flex items-center gap-1.5 px-1 min-h-[44px] shrink-0 tabular-nums"
              role="status"
              aria-label={t('learning.levelCard.starsSyncAria', {
                earned: vm.earnedSubLevelStars,
                max: vm.maxSubLevelStars,
              })}
            >
              <div class="flex items-center gap-0.5" aria-hidden="true">
                {#each [1, 2, 3] as starIdx (starIdx)}
                  <Star
                    class={[
                      'w-4 h-4',
                      starIdx <= vm.stars ? 'text-status-yellow' : 'text-tt-text-secondary/40',
                    ].join(' ')}
                    weight={starIdx <= vm.stars ? 'fill' : 'regular'}
                  />
                {/each}
              </div>
              <span class="text-[0.8125rem] font-mono font-semibold text-tt-text">
                {vm.earnedSubLevelStars}/{vm.maxSubLevelStars}
              </span>
            </div>
          {/if}

          {#if vm.unlocked}
            <AppButton
              variant={vm.ctaVariant}
              inline={true}
              class="min-h-[44px] px-4 shrink-0 whitespace-nowrap"
              onclick={() => onstartlevel(level)}
            >
              <Play class="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
              <span>
                {#if vm.ctaMode === 'free'}
                  {t('learning.levelCard.freePractice')}
                {:else if vm.ctaMode === 'practice'}
                  {t('learning.levelCard.practiceAgain')}
                {:else}
                  {t('learning.levelCard.start')}
                {/if}
              </span>
            </AppButton>
          {:else}
            <AppButton
              variant="tonal"
              inline={true}
              disabled={true}
              class="min-h-[44px] px-4 shrink-0 whitespace-nowrap"
            >
              <LockSimple class="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
              <span>{t('learning.levelCard.locked')}</span>
            </AppButton>
          {/if}
        </div>
      </div>

      <!-- Row 2: Focus Keys & Pass / Best Benchmarks -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
        <div class="flex flex-wrap items-center gap-1.5 min-w-0">
          {#each level.focusKeys.slice(0, 10) as k (k)}
            <span class="px-2 py-0.5 rounded-md bg-tt-surface-2 text-[0.8125rem] font-mono font-semibold text-tt-text">
              {k}
            </span>
          {/each}
        </div>

        <div class="flex flex-wrap items-center gap-3 text-[0.8125rem] font-mono text-tt-text-secondary shrink-0 tabular-nums">
          <span>
            {freeExploreEnabled
              ? t('learning.levelCard.freeGoalLabel', {
                  wpm: convertLearningSpeed(level.criteria.minWpm, speedUnit),
                  unit: t(resolveSpeedUnitLabelKey(speedUnit)),
                  acc: level.criteria.minAccuracy,
                })
              : t('learning.levelCard.targetLabel', {
                  wpm: convertLearningSpeed(level.criteria.minWpm, speedUnit),
                  unit: t(resolveSpeedUnitLabelKey(speedUnit)),
                  acc: level.criteria.minAccuracy,
                })}
          </span>

          {#if vm.hasAttempts}
            <span class="text-tt-text font-semibold inline-flex items-center gap-1">
              <Trophy class="w-3.5 h-3.5 text-status-blue shrink-0" weight="fill" aria-hidden="true" />
              {t('learning.levelCard.bestLabel', {
                wpm: convertLearningSpeed(vm.bestWpm, speedUnit),
                unit: t(resolveSpeedUnitLabelKey(speedUnit)),
                acc: vm.bestAccuracy,
              })}
            </span>
          {/if}
        </div>
      </div>

      <!-- Row 3: Minimalist Segmented Sub-Level Bar (Typing.com Parity) -->
      <div class="pt-1.5 border-t border-tt-separator/30">
        <SubLevelStepper
          subLevels={level.subLevels}
          levelTitle={t(level.titleKey)}
          activeSubLevelId={vm.activeSubLevelId}
          {subLevelProgressById}
          {subLevelUnlockMap}
          {freeExploreEnabled}
          isChapterFinaleLevel={vm.isChapterFinalLevel}
          variant="card"
          onselectsublevel={(sub) => onstartsublevel(level, sub)}
        />
      </div>
    </div>
  </AppCard>
</div>
