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
  import type { HandGuideHands } from '@/core/hand-guide';
  import type { KeymapShowKeys, KeymapStyle } from '@/core/keymap';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppRange, AppToggle } from '#lib/shared/ui/index.js';
  import {
    LEARNING_SCALE_MAX,
    LEARNING_SCALE_MIN,
    LEARNING_SCALE_STEP,
    VALID_LEARNING_SMOOTH_CARET_SPEEDS,
  } from '../logic/learning-settings-defaults.js';
  import type { CoachDisplayState } from '../logic/learning-settings-codec.js';
  import { useLearningSettingsStore } from '../stores/learning-settings.store.svelte.js';
  import { Gear, SlidersHorizontal, X } from 'phosphor-svelte';

  interface Props {
    isTypingActive?: boolean;
    onopenfullsettings?: () => void;
    onclose?: () => void;
    onopenchange?: (open: boolean) => void;
  }

  let {
    isTypingActive = false,
    onopenfullsettings,
    onclose,
    onopenchange,
  }: Props = $props();

  const { t } = useI18n();
  const learningSettings = useLearningSettingsStore();

  let isOpen = $state(false);

  const coachStates: readonly { readonly id: CoachDisplayState; readonly labelKey: string }[] = [
    { id: 'both', labelKey: 'learning.arena.coachToggle.both' },
    { id: 'keymap', labelKey: 'learning.arena.coachToggle.keymap' },
    { id: 'hands', labelKey: 'learning.arena.coachToggle.hands' },
    { id: 'off', labelKey: 'learning.arena.coachToggle.off' },
  ];

  const handSides: readonly { readonly id: HandGuideHands; readonly labelKey: string }[] = [
    { id: 'both', labelKey: 'learning.arena.quickSettings.handsBoth' },
    { id: 'left', labelKey: 'learning.arena.quickSettings.handsLeft' },
    { id: 'right', labelKey: 'learning.arena.quickSettings.handsRight' },
  ];

  const keymapStyles: readonly { readonly id: KeymapStyle; readonly label: string }[] = [
    { id: 'staggered', label: 'Staggered' },
    { id: 'alice', label: 'Alice' },
    { id: 'matrix', label: 'Matrix' },
    { id: 'split', label: 'Split' },
    { id: 'split_matrix', label: 'Split Matrix' },
    { id: 'steno', label: 'Steno' },
    { id: 'steno_matrix', label: 'Steno Matrix' },
  ];

  const keyScopes: readonly { readonly id: KeymapShowKeys; readonly labelKey: string }[] = [
    { id: 'full', labelKey: 'learning.arena.quickSettings.scopeFull' },
    { id: 'minimal_numrow', labelKey: 'learning.arena.quickSettings.scopeNumrow' },
    { id: 'minimal', labelKey: 'learning.arena.quickSettings.scopeMinimal' },
  ];

  function setOpen(next: boolean) {
    isOpen = next;
    onopenchange?.(next);
    if (!next) {
      onclose?.();
    }
  }

  $effect(() => {
    if (isTypingActive && isOpen) {
      setOpen(false);
    }
  });

  function handleWindowKeydown(e: KeyboardEvent) {
    if (isOpen && e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  }

  function portalToBody(node: HTMLElement) {
    if (typeof document === 'undefined') return {};
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="relative">
  <button
    type="button"
    class={[
      'min-h-[36px] min-w-[36px] w-9 h-9 rounded-xl inline-flex items-center justify-center cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-tt-primary border',
      isOpen
        ? 'bg-tt-primary text-white border-tt-primary shadow-2xs'
        : 'bg-tt-surface/80 hover:bg-tt-surface text-tt-text-secondary hover:text-tt-text border-tt-separator/45',
    ].join(' ')}
    aria-expanded={isOpen}
    aria-haspopup="dialog"
    aria-label={t('learning.arena.coachToggle.customizeAria')}
    title={t('learning.stageInstruction.keyboardSettingsButton')}
    onclick={() => setOpen(!isOpen)}
  >
    <SlidersHorizontal class="w-4 h-4 shrink-0" aria-hidden="true" />
  </button>

  {#if isOpen}
    <div use:portalToBody>
      <!-- Click-away scrim mounted on body, immune to [contain:layout_style] traps -->
      <button
        type="button"
        tabindex={-1}
        aria-label={t('learning.arena.quickSettings.closeAria')}
        class="fixed inset-0 z-[60] bg-black/30 cursor-default"
        onclick={() => setOpen(false)}
      ></button>

      <div
        role="dialog"
        aria-modal="false"
        aria-label={t('learning.stageInstruction.keyboardSettingsButton')}
        class="fixed right-4 sm:right-6 top-16 z-[70] w-[360px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl bg-tt-surface border border-tt-separator/80 shadow-2xl p-4 flex flex-col gap-3 text-left [contain:layout_style]"
      >
        <div class="flex items-center justify-between border-b border-tt-separator/40 pb-2.5">
          <span class="text-sm font-semibold text-tt-text">
            {t('learning.stageInstruction.keyboardSettingsButton')}
          </span>
          <button
            type="button"
            class="min-h-[36px] min-w-[36px] rounded-lg bg-tt-surface-2 hover:bg-tt-surface-3 inline-flex items-center justify-center text-tt-text-secondary hover:text-tt-text cursor-pointer"
            aria-label={t('learning.arena.quickSettings.closeAria')}
            onclick={() => setOpen(false)}
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Unambiguous 4-Mode Visual Guide Selector (Compact 2x2 Grid with High-Contrast Buttons) -->
        <div class="flex flex-col gap-1.5">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.coachDisplayLabel')}
          </span>
          <div class="grid grid-cols-2 gap-1.5">
            {#each coachStates as mode (mode.id)}
              <button
                type="button"
                class={[
                  'min-h-[36px] px-2.5 rounded-lg text-[0.8125rem] font-medium cursor-pointer transition-colors border',
                  learningSettings.coachDisplayState === mode.id
                    ? 'bg-tt-primary border-tt-primary text-white font-semibold'
                    : 'bg-tt-surface-2 border-tt-separator/50 text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3',
                ].join(' ')}
                onclick={() => void learningSettings.setCoachDisplayState(mode.id)}
              >
                {t(mode.labelKey)}
              </button>
            {/each}
          </div>
        </div>

        <!-- Smooth Caret Speed -->
        <div class="flex flex-col gap-1.5">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.smoothCaretLabel')}
          </span>
          <div class="grid grid-cols-4 gap-1.5">
            {#each VALID_LEARNING_SMOOTH_CARET_SPEEDS as speed (speed)}
              <button
                type="button"
                class={[
                  'min-h-[36px] px-2 rounded-lg text-[0.8125rem] font-medium cursor-pointer transition-colors border',
                  learningSettings.smoothCaret === speed
                    ? 'bg-tt-primary border-tt-primary text-white font-semibold'
                    : 'bg-tt-surface-2 border-tt-separator/50 text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3',
                ].join(' ')}
                onclick={() => void learningSettings.setSmoothCaret(speed)}
              >
                {t(`learning.settings.smoothCaretOptions.${speed}`)}
              </button>
            {/each}
          </div>
        </div>

        <!-- Active Hands -->
        <div class="flex flex-col gap-1.5">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.handsSideLabel')}
          </span>
          <div class="grid grid-cols-3 gap-1.5">
            {#each handSides as side (side.id)}
              <button
                type="button"
                class={[
                  'min-h-[36px] px-2 rounded-lg text-[0.8125rem] font-medium cursor-pointer transition-colors border',
                  learningSettings.handGuideHands === side.id
                    ? 'bg-tt-primary border-tt-primary text-white font-semibold'
                    : 'bg-tt-surface-2 border-tt-separator/50 text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3',
                ].join(' ')}
                onclick={() => void learningSettings.updateLearningSetting('learning.pref.hand_guide_hands', side.id)}
              >
                {t(side.labelKey)}
              </button>
            {/each}
          </div>
        </div>

        <!-- Fingertip Target Glow Toggle (Default ON) -->
        <div class="flex items-center justify-between gap-2 pt-1">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.tipGlowLabel')}
          </span>
          <AppToggle
            checked={learningSettings.handGuideTipGlow}
            aria-label={t('learning.arena.quickSettings.tipGlowLabel')}
            onchange={(e) => {
              const target = e.currentTarget as HTMLInputElement;
              void learningSettings.updateLearningSetting(
                'learning.pref.hand_guide_tip_glow',
                String(target.checked),
              );
            }}
          />
        </div>

        <!-- Knuckle-Base Finger Labels Toggle (Default ON) -->
        <div class="flex items-center justify-between gap-2">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.fingerLabelsLabel')}
          </span>
          <AppToggle
            checked={learningSettings.handGuideFingerLabels}
            aria-label={t('learning.arena.quickSettings.fingerLabelsLabel')}
            onchange={(e) => {
              const target = e.currentTarget as HTMLInputElement;
              void learningSettings.updateLearningSetting(
                'learning.pref.hand_guide_finger_labels',
                String(target.checked),
              );
            }}
          />
        </div>

        <!-- Keyboard Geometry -->
        <div class="flex flex-col gap-1.5">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.geometryLabel')}
          </span>
          <div class="flex flex-wrap gap-1.5">
            {#each keymapStyles as kStyle (kStyle.id)}
              <button
                type="button"
                class={[
                  'min-h-[34px] px-2.5 rounded-lg text-[0.8125rem] font-mono cursor-pointer transition-colors border',
                  learningSettings.keymapStyle === kStyle.id
                    ? 'bg-tt-primary border-tt-primary text-white font-semibold'
                    : 'bg-tt-surface-2 border-tt-separator/50 text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3',
                ].join(' ')}
                onclick={() => void learningSettings.updateLearningSetting('learning.pref.keymap_style', kStyle.id)}
              >
                {kStyle.label}
              </button>
            {/each}
          </div>
        </div>

        <!-- Key Scope -->
        <div class="flex flex-col gap-1.5">
          <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('learning.arena.quickSettings.scopeLabel')}
          </span>
          <div class="grid grid-cols-3 gap-1.5">
            {#each keyScopes as scope (scope.id)}
              <button
                type="button"
                class={[
                  'min-h-[36px] px-2 rounded-lg text-[0.8125rem] font-medium cursor-pointer transition-colors border',
                  learningSettings.keymapShowKeys === scope.id
                    ? 'bg-tt-primary border-tt-primary text-white font-semibold'
                    : 'bg-tt-surface-2 border-tt-separator/50 text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3',
                ].join(' ')}
                onclick={() => void learningSettings.updateLearningSetting('learning.pref.keymap_show_keys', scope.id)}
              >
                {t(scope.labelKey)}
              </button>
            {/each}
          </div>
        </div>

        <!-- Synchronized Keyboard & Hand Scale (Always 1:1 Locked) -->
        <div class="flex flex-col gap-1.5 pt-2 border-t border-tt-separator/40">
          <div class="flex items-center justify-between text-[0.8125rem] font-medium text-tt-text-secondary">
            <span>{t('learning.arena.quickSettings.unifiedScaleLabel')}</span>
            <span class="font-mono text-tt-primary font-bold tabular-nums shrink-0">{learningSettings.keymapSize.toFixed(1)}x</span>
          </div>
          <AppRange
            value={learningSettings.keymapSize}
            min={LEARNING_SCALE_MIN}
            max={LEARNING_SCALE_MAX}
            step={LEARNING_SCALE_STEP}
            aria-label={t('learning.arena.quickSettings.unifiedScaleLabel')}
            oninput={(val) => void learningSettings.updateLearningSetting('learning.pref.keymap_size', String(val))}
          />
        </div>

        {#if onopenfullsettings}
          <button
            type="button"
            class="min-h-[44px] w-full rounded-xl bg-tt-surface-2 hover:bg-tt-surface-3 border border-tt-separator/50 text-[0.8125rem] font-medium text-tt-text inline-flex items-center justify-center gap-1.5 cursor-pointer"
            onclick={() => {
              setOpen(false);
              onopenfullsettings();
            }}
          >
            <Gear class="w-3.5 h-3.5" />
            <span>{t('learning.arena.quickSettings.openFullSettings')}</span>
          </button>
        {/if}
      </div>
    </div>
  {/if}
</div>
