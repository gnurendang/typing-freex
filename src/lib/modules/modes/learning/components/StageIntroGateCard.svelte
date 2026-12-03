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
  import type { IntroGateState } from '@/core/learning/intro-gate';
  import type { StageTypographySpec } from '@/core/learning/stage-typography';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { Check } from 'phosphor-svelte';

  interface Props {
    introGate: IntroGateState;
    typography: StageTypographySpec;
    onconfirm: () => void;
  }

  let { introGate, typography, onconfirm }: Props = $props();

  const { t } = useI18n();

  const fingerNameText = $derived(
    introGate.fingerLabelKey ? t(introGate.fingerLabelKey) : '',
  );
  const shiftNameText = $derived(
    introGate.shiftLabelKey ? t(introGate.shiftLabelKey) : '',
  );
  const resolvedKeyLabel = $derived(
    introGate.isSpaceTarget
      ? t('learning.stageInstruction.spaceKeyLabel')
      : introGate.isEnterTarget
        ? t('learning.stageInstruction.enterKeyLabel')
        : introGate.keyLabel,
  );
</script>

<div
  class="w-full max-w-2xl mx-auto rounded-2xl bg-tt-surface border border-tt-separator/50 px-5 sm:px-7 py-3.5 sm:py-4 shadow-xs flex flex-col items-center text-center gap-2.5 [contain:layout_style]"
  style:--stage-intro-lead={typography.introLeadSizeCss}
  style:--stage-intro-title={typography.introTitleSizeCss}
  style:--stage-intro-key-font={typography.introKeySizeCss}
  style:--stage-intro-key-h={typography.introKeyHeightCss}
  role="region"
  aria-live="polite"
>
  {#if introGate.phase === 'discover_key'}
    <p class="tf-intro-lead text-tt-text-secondary max-w-xl">
      <span class="font-semibold text-tt-text">
        {t('learning.stageInstruction.greetings.discovery')}
      </span>
      {t(introGate.promptLeadKey, {
        ...introGate.promptLeadParams,
        finger: fingerNameText,
      })}
    </p>

    <div class="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 py-0.5">
      {#if introGate.requiresShift && shiftNameText}
        <span class="text-lg sm:text-xl font-bold text-tt-text">
          {t('learning.stageInstruction.holdShiftPrefix')}
        </span>
        <span
          class="min-w-[4rem] h-11 sm:h-12 px-3 rounded-xl border-2 border-tt-separator bg-tt-surface-elevated font-mono text-base sm:text-lg font-bold text-tt-text inline-flex items-center justify-center"
        >
          ⇧ {shiftNameText}
        </span>
        <span class="text-lg sm:text-xl font-bold text-tt-text">+</span>
      {/if}

      <span class="tf-intro-title font-bold tracking-tight text-tt-text">
        {t('learning.stageInstruction.typeKeyPrefix')}
      </span>

      <span
        class={[
          'tf-intro-keycap px-4 rounded-xl border-2 font-mono font-bold inline-flex items-center justify-center shadow-2xs',
          introGate.isSpaceTarget
            ? 'min-w-[7.5rem] border-tt-primary bg-tt-primary text-white'
            : 'border-tt-separator bg-tt-surface-elevated text-tt-text',
        ].join(' ')}
      >
        {resolvedKeyLabel}
      </span>

      <span class="tf-intro-title font-bold tracking-tight text-tt-text">
        {t('learning.stageInstruction.typeKeySuffix')}
      </span>
    </div>

    {#if introGate.lastMistypedKey}
      <p class="text-xs font-mono text-status-red">
        {t('learning.stageInstruction.introGate.wrongKeyHint', {
          pressed: introGate.lastMistypedKey,
          expected: resolvedKeyLabel,
        })}
      </p>
    {/if}
  {:else if introGate.phase === 'found_confirm'}
    <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-status-green/15 border border-status-green/40 text-status-green text-xs font-semibold">
      <Check class="w-3.5 h-3.5" weight="bold" aria-hidden="true" />
      <span class="font-mono font-bold">{resolvedKeyLabel}</span>
      <span>·</span>
      <span>{t('learning.stageInstruction.introGate.youFoundIt')}</span>
    </div>

    <p class="text-xs sm:text-sm text-tt-text-secondary max-w-lg leading-snug">
      {t('learning.stageInstruction.introGate.rememberKey', {
        key: resolvedKeyLabel,
      })}
    </p>

    <div class="w-full max-w-xs border-t border-tt-separator/45 pt-2 flex items-center justify-center">
      <button
        type="button"
        class="min-h-[44px] px-4 py-1.5 rounded-xl bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
        onclick={(e) => {
          e.stopPropagation();
          onconfirm();
        }}
      >
        <span>{t('learning.stageInstruction.introGate.pressEnterPrefix')}</span>
        <span class="px-2.5 py-0.5 rounded-md border border-tt-primary/60 bg-tt-primary text-white font-mono text-xs font-bold inline-flex items-center gap-1">
          <span>{t('learning.stageInstruction.enterKeyLabel')}</span>
          <span aria-hidden="true">↵</span>
        </span>
        <span>{t('learning.stageInstruction.introGate.pressEnterSuffix')}</span>
      </button>
    </div>
  {:else if introGate.phase === 'stage_briefing'}
    <p class="text-xs sm:text-sm font-semibold text-tt-primary uppercase tracking-wider">
      {t('learning.stageInstruction.greetings.exam')}
    </p>

    <p class="text-xs sm:text-sm text-tt-text-secondary max-w-xl leading-snug">
      {t(introGate.briefingSubtextKey, introGate.briefingSubtextParams)}
    </p>

    <div class="pt-1 flex items-center justify-center">
      <button
        type="button"
        class="min-h-[44px] px-4 py-1.5 rounded-xl bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
        onclick={(e) => {
          e.stopPropagation();
          onconfirm();
        }}
      >
        <span>{t('learning.stageInstruction.introGate.pressEnterPrefix')}</span>
        <span class="px-2.5 py-0.5 rounded-md border border-tt-primary/60 bg-tt-primary text-white font-mono text-xs font-bold inline-flex items-center gap-1">
          <span>{t('learning.stageInstruction.enterKeyLabel')}</span>
          <span aria-hidden="true">↵</span>
        </span>
        <span>{t('learning.stageInstruction.introGate.pressEnterSuffix')}</span>
      </button>
    </div>
  {/if}
</div>
