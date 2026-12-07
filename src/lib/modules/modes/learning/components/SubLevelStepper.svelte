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
  import { Exam, Keyboard, LockSimple, Sparkle, Star } from 'phosphor-svelte';
  import { buildSubLevelStepViewModels } from '../logic/learning-ui-presenter.js';

  interface Props {
    subLevels: readonly LearningSubLevelDef[];
    levelTitle?: string;
    activeSubLevelId?: string | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    freeExploreEnabled: boolean;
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
    {@const screenTypeLabel = screenTypeLabels[step.screenCategory]}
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

    <div role="listitem" class="relative flex-1 min-w-0">
      <button
        type="button"
        disabled={!step.unlocked || !onselectsublevel}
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
          <span
            class={[
              'w-full h-7 sm:h-8 rounded-md px-1 flex items-center justify-center font-mono text-[0.8125rem] font-bold tabular-nums',
              segmentToneClass,
            ].join(' ')}
          >
            {step.screenNumberLabel}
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
            'pointer-events-none absolute bottom-full mb-1 z-40 w-max min-w-[164px] max-w-[240px] rounded-xl bg-tt-surface-elevated border border-tt-separator px-3.5 py-2.5 text-center shadow-sm',
            resolveTooltipAlignClass(idx, stepViewModels.length),
          ].join(' ')}
        >
          <div class="flex items-center justify-center gap-1.5 text-[0.8125rem] font-medium text-tt-text-secondary">
            {#if step.screenCategory === 'intro'}
              <Sparkle class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="fill" aria-hidden="true" />
            {:else if step.screenCategory === 'exam'}
              <Exam class="w-3.5 h-3.5 text-status-yellow shrink-0" weight="fill" aria-hidden="true" />
            {:else}
              <Keyboard class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
            {/if}
            <span>{screenTypeLabel}</span>
            {#if step.introducedKeyLabel}
              <span class="px-1.5 py-0.5 rounded bg-tt-surface-2 font-mono font-bold text-tt-text">
                {step.introducedKeyLabel}
              </span>
            {/if}
          </div>

          <div class="mt-0.5 text-sm font-bold text-tt-text leading-snug">
            {tooltipTitle}
          </div>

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
