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
  import type { LearningProgressDto } from '@/core/ipc/contracts';
  import type { LearningSubLevelDef } from '@/core/learning/sublevel-blueprint';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    FlagCheckered,
    GraduationCap,
    Keyboard,
    LockSimple,
    Medal,
    Sparkle,
    Star,
    Trophy,
  } from 'phosphor-svelte';
  import { buildSubLevelStepViewModels } from '../logic/learning-ui-presenter.js';

  interface Props {
    subLevels: readonly LearningSubLevelDef[];
    levelTitle?: string;
    activeSubLevelId?: string | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    freeExploreEnabled: boolean;
    isChapterFinaleLevel?: boolean;
    variant?: 'card' | 'result' | 'compact' | 'arena';
    onselectsublevel?: (subLevel: LearningSubLevelDef) => void;
  }

  let {
    subLevels,
    levelTitle = '',
    activeSubLevelId = null,
    subLevelProgressById,
    subLevelUnlockMap,
    freeExploreEnabled,
    isChapterFinaleLevel = false,
    variant = 'card',
    onselectsublevel,
  }: Props = $props();

  const { t } = useI18n();

  let activeTooltipIdx = $state<number | null>(null);

  const isResultMode = $derived(variant === 'result' || variant === 'arena');
  const screenTypeLabels = $derived({
    intro: t('learning.sublevels.screenTypes.intro'),
    standard: t('learning.sublevels.screenTypes.standard'),
    exam: t('learning.sublevels.screenTypes.exam'),
  });
  const lockedStatusLabel = $derived(t('learning.sublevels.stepper.statusLocked'));
  const readyStatusLabel = $derived(t('learning.sublevels.stepper.statusReady'));
  const hasMixedLanguageScope = $derived.by(() => {
    let hasLang = false;
    let hasUniversal = false;
    for (const s of subLevels) {
      if (s.supportsLanguage) hasLang = true;
      else hasUniversal = true;
      if (hasLang && hasUniversal) return true;
    }
    return false;
  });

  const stepViewModels = $derived(
    buildSubLevelStepViewModels({
      subLevels,
      activeSubLevelId,
      subLevelProgressById,
      subLevelUnlockMap,
      freeExploreEnabled,
    }),
  );

  function resolveTooltipAlignClass(idx: number, total: number): string {
    if (idx <= 1) return 'left-0';
    if (idx >= total - 2) return 'right-0';
    return 'left-1/2 -translate-x-1/2';
  }
</script>

<div
  class="flex items-center gap-1 w-full"
  role="list"
  aria-label={t('learning.sublevels.stepper.listAria')}
>
  {#each stepViewModels as step, idx (step.subLevel.id)}
    {@const sub = step.subLevel}
    {@const screenTypeLabel = step.isFinalExam
      ? isChapterFinaleLevel
        ? t('learning.sublevels.stepper.chapterFinaleLabel')
        : t('learning.sublevels.stepper.finalExamLabel')
      : screenTypeLabels[step.screenCategory]}
    {@const statusLabel = !step.unlocked
      ? lockedStatusLabel
      : step.isCompleted
        ? t('learning.sublevels.stepper.statusCompleted', { stars: step.stars })
        : readyStatusLabel}
    {@const segmentToneClass =
      step.segmentTone === 'active-gold'
        ? 'bg-status-yellow text-neutral-950'
        : step.segmentTone === 'completed-blue'
          ? 'bg-tt-primary text-white'
          : step.segmentTone === 'completed-partial'
            ? 'bg-tt-primary/25 ring-1 ring-inset ring-tt-primary text-tt-text'
            : step.segmentTone === 'ready-neutral'
              ? 'bg-tt-surface-2 text-tt-text hover:bg-tt-surface-elevated'
              : 'bg-tt-surface-2 text-tt-text-secondary'}

    {#if idx > 0 && step.isFinalExam}
      <span class="w-px h-4 bg-tt-separator/55 mx-0.5 shrink-0" aria-hidden="true"></span>
    {/if}

    <div
      role="listitem"
      class={[
        'relative min-w-0',
        step.isFinalExam
          ? isResultMode
            ? 'flex-[1.4] min-w-[3.25rem]'
            : 'flex-[1.4]'
          : 'flex-1',
      ].join(' ')}
    >
      <button
        type="button"
        disabled={!step.unlocked || !onselectsublevel}
        data-final-exam-step={step.isFinalExam ? 'true' : undefined}
        data-chapter-finale-step={step.isFinalExam && isChapterFinaleLevel ? 'true' : undefined}
        aria-current={step.isActive ? 'step' : undefined}
        aria-label={t('learning.sublevels.stepper.stepAria', {
          order: sub.order,
          total: sub.totalSubLevels,
          kind: screenTypeLabel,
          status: statusLabel,
        })}
        class={[
          'w-full min-h-[44px] flex items-center justify-center rounded-md',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary',
          step.unlocked && onselectsublevel ? 'cursor-pointer' : 'cursor-not-allowed',
        ].join(' ')}
        onpointerenter={() => {
          activeTooltipIdx = idx;
        }}
        onpointerleave={() => {
          if (activeTooltipIdx === idx) activeTooltipIdx = null;
        }}
        onfocus={() => {
          activeTooltipIdx = idx;
        }}
        onblur={() => {
          if (activeTooltipIdx === idx) activeTooltipIdx = null;
        }}
        onclick={() => {
          if (step.unlocked && onselectsublevel) {
            onselectsublevel(sub);
          }
        }}
      >
        {#if isResultMode}
          {#if step.isFinalExam}
            <span
              data-final-exam-segment="true"
              data-exam-kind={isChapterFinaleLevel ? 'chapter-finale' : 'lesson-exam'}
              data-exam-tone={step.segmentTone}
              class={[
                'tf-stepper-exam-seg w-full h-8 sm:h-9 rounded-lg px-2 flex items-center justify-center gap-1 font-mono text-[0.8125rem] font-bold tabular-nums border-2 motion-safe:transition-[background-color,border-color,color] duration-150',
                step.segmentTone === 'locked-muted' ? 'border-dashed' : 'border-solid',
              ].join(' ')}
            >
              {#if step.stars >= 3}
                <Trophy class="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
              {:else if step.isCompleted}
                <Medal class="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
              {:else if isChapterFinaleLevel}
                <GraduationCap class="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
              {:else}
                <FlagCheckered class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              {/if}
              <span>{step.screenNumberLabel}</span>
            </span>
          {:else}
            <span
              class={[
                'w-full h-8 sm:h-9 rounded-md px-1 flex items-center justify-center font-mono text-[0.8125rem] font-bold tabular-nums motion-safe:transition-[background-color,color] duration-150',
                segmentToneClass,
              ].join(' ')}
            >
              {step.screenNumberLabel}
            </span>
          {/if}
        {:else if step.isFinalExam}
          <span
            data-final-exam-segment="true"
            data-exam-kind={isChapterFinaleLevel ? 'chapter-finale' : 'lesson-exam'}
            data-exam-tone={step.segmentTone}
            class={[
              'tf-stepper-exam-seg w-full h-4 sm:h-[18px] rounded-md border-[1.5px] flex items-center justify-center motion-safe:transition-[background-color,border-color,color] duration-150',
              step.segmentTone === 'locked-muted' ? 'border-dashed' : 'border-solid',
            ].join(' ')}
          >
            {#if step.stars >= 3}
              <Trophy class="w-3 h-3 shrink-0" weight="fill" aria-hidden="true" />
            {:else if isChapterFinaleLevel}
              <GraduationCap class="w-3 h-3 shrink-0" weight="fill" aria-hidden="true" />
            {:else}
              <FlagCheckered class="w-3 h-3 shrink-0" weight="bold" aria-hidden="true" />
            {/if}
          </span>
        {:else}
          <span
            class={[
              'w-full h-2.5 sm:h-3 rounded-sm',
              segmentToneClass,
            ].join(' ')}
          ></span>
        {/if}
      </button>

      <!-- On-Demand Floating Hover/Focus Tooltip (mounts 1 tooltip at a time for zero scroll lag) -->
      {#if activeTooltipIdx === idx}
        {@const tooltipTitle = levelTitle
          ? t('learning.sublevels.tooltipTitle', { title: levelTitle, order: sub.order })
          : t('learning.sublevels.arenaBadge', { order: sub.order, total: sub.totalSubLevels })}
        <div
          role="tooltip"
          class={[
            'pointer-events-none absolute bottom-full mb-1 z-40 w-max min-w-[176px] max-w-[250px] rounded-xl bg-tt-surface-elevated border border-tt-separator px-3.5 py-2.5 text-center shadow-sm',
            resolveTooltipAlignClass(idx, stepViewModels.length),
          ].join(' ')}
        >
          <div class="flex items-center justify-center gap-1.5 text-[0.8125rem] font-medium text-tt-text-secondary">
            {#if step.screenCategory === 'intro'}
              <Sparkle class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="fill" aria-hidden="true" />
            {:else if step.isFinalExam && isChapterFinaleLevel}
              <GraduationCap
                class="w-3.5 h-3.5 text-[var(--tt-chapter-finale-accent)] shrink-0"
                weight="fill"
                aria-hidden="true"
              />
            {:else if step.isFinalExam}
              <FlagCheckered class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="fill" aria-hidden="true" />
            {:else}
              <Keyboard class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
            {/if}
            <span
              class={step.isFinalExam
                ? isChapterFinaleLevel
                  ? 'font-semibold text-[var(--tt-chapter-finale-accent)]'
                  : 'font-semibold text-tt-primary'
                : ''}
            >
              {screenTypeLabel}
            </span>
            {#if step.introducedKeyLabel}
              <span class="px-1.5 py-0.5 rounded bg-tt-surface-2 font-mono font-bold text-tt-text">
                {step.introducedKeyLabel}
              </span>
            {/if}
          </div>

          <div class="mt-0.5 text-sm font-bold text-tt-text leading-snug">
            {tooltipTitle}
          </div>

          {#if step.isFinalExam}
            <div class="mt-0.5 text-[0.8125rem] text-tt-text-secondary leading-snug">
              {isChapterFinaleLevel
                ? t('learning.sublevels.stepper.chapterFinaleHint')
                : t('learning.sublevels.stepper.finalExamHint')}
            </div>
          {/if}

          {#if hasMixedLanguageScope}
            <div class="mt-0.5 text-[0.8125rem] font-medium text-tt-text-secondary leading-snug">
              {step.supportsLanguage
                ? t('learning.sublevels.stepper.scopeLanguage')
                : t('learning.sublevels.stepper.scopeUniversal')}
            </div>
          {/if}

          {#if !freeExploreEnabled}
            <div class="mt-1.5 flex items-center justify-center gap-1" aria-hidden="true">
              {#if !step.unlocked}
                <LockSimple class="w-3.5 h-3.5 text-tt-text-secondary" weight="bold" />
              {:else}
                {#each [1, 2, 3] as starIdx (starIdx)}
                  <Star
                    class={[
                      'w-3.5 h-3.5',
                      starIdx <= step.stars ? 'text-status-yellow' : 'text-tt-text-secondary/35',
                    ].join(' ')}
                    weight={starIdx <= step.stars ? 'fill' : 'regular'}
                  />
                {/each}
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .tf-stepper-exam-seg[data-exam-tone='active-gold'] {
    background-color: var(--tt-stepper-exam-active-bg);
    border-color: var(--tt-stepper-exam-active-border);
    color: var(--tt-stepper-exam-active-fg);
  }

  .tf-stepper-exam-seg[data-exam-tone='completed-blue'] {
    background-color: var(--tt-stepper-exam-done-bg);
    border-color: var(--tt-stepper-exam-done-border);
    color: var(--tt-stepper-exam-done-fg);
  }

  .tf-stepper-exam-seg[data-exam-tone='completed-partial'] {
    background-color: var(--tt-stepper-exam-partial-bg);
    border-color: var(--tt-stepper-exam-partial-border);
    color: var(--tt-stepper-exam-partial-fg);
  }

  .tf-stepper-exam-seg[data-exam-tone='ready-neutral'] {
    background-color: var(--tt-stepper-exam-ready-bg);
    border-color: var(--tt-stepper-exam-ready-border);
    color: var(--tt-stepper-exam-ready-fg);
  }

  .tf-stepper-exam-seg[data-exam-tone='locked-muted'] {
    background-color: var(--tt-stepper-exam-locked-bg);
    border-color: var(--tt-stepper-exam-locked-border);
    color: var(--tt-stepper-exam-locked-fg);
  }

  .tf-stepper-exam-seg[data-exam-kind='chapter-finale'][data-exam-tone='ready-neutral'],
  .tf-stepper-exam-seg[data-exam-kind='chapter-finale'][data-exam-tone='completed-partial'] {
    background-color: var(--tt-stepper-finale-ready-bg);
    border-color: var(--tt-stepper-finale-ready-border);
    color: var(--tt-stepper-finale-ready-fg);
  }

  .tf-stepper-exam-seg[data-exam-kind='chapter-finale'][data-exam-tone='completed-blue'] {
    background-color: var(--tt-stepper-finale-done-bg);
    border-color: var(--tt-stepper-finale-done-border);
    color: var(--tt-stepper-finale-done-fg);
  }

  .tf-stepper-exam-seg[data-exam-kind='chapter-finale'][data-exam-tone='locked-muted'] {
    border-color: var(--tt-chapter-finale-border);
  }
</style>
