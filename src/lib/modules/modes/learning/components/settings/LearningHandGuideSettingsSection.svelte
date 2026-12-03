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
  import type { HandVisualState } from '@/core/hand-guide';
  import { DEFAULT_KEYBOARD_LAYOUT } from '@/core/keymap';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppCard,
    AppRange,
    AppSectionHeader,
    AppSegmented,
    AppSegmentedButton,
    AppToggle,
  } from '#lib/shared/ui/index.js';
  import LearningKeyboardDeck from '../LearningKeyboardDeck.svelte';
  import { Hand } from 'phosphor-svelte';
  import { useLearningSettingsStore } from '../../stores/learning-settings.store.svelte.js';
  import {
    LEARNING_SCALE_MAX,
    LEARNING_SCALE_MIN,
    LEARNING_SCALE_PRESETS,
    LEARNING_SCALE_STEP,
    VALID_LEARNING_HAND_MODES,
    VALID_LEARNING_HAND_VISIBILITY,
  } from '../../logic/learning-settings-defaults.js';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
    onupdate: (key: string, value: string) => void;
  }

  let { isItemVisible = () => true, onupdate }: Props = $props();

  const { t } = useI18n();
  const learningSettings = useLearningSettingsStore();

  const previewVisualState = $derived.by<HandVisualState>(() => {
    const isReact = learningSettings.handGuideMode === 'react';
    const isNext = learningSettings.handGuideMode === 'next';
    const focusRightHand = learningSettings.handGuideHands === 'right';
    const focusLeftHand = learningSettings.handGuideHands === 'left';

    const leftIndexState = isNext
      ? !focusRightHand
        ? 'target'
        : 'idle'
      : isReact && focusLeftHand
        ? 'pressed'
        : 'idle';

    const rightIndexState = isNext
      ? focusRightHand
        ? 'target'
        : 'idle'
      : isReact && !focusLeftHand
        ? 'pressed'
        : 'idle';

    const targetChar = isNext
      ? focusRightHand
        ? 'j'
        : 'f'
      : isReact
        ? focusLeftHand
          ? 'f'
          : 'j'
        : null;

    return {
      fingerStates: {
        l_pinky: 'idle',
        l_ring: 'idle',
        l_middle: 'idle',
        l_index: leftIndexState,
        l_thumb: 'idle',
        r_thumb: 'idle',
        r_index: rightIndexState,
        r_middle: 'idle',
        r_ring: 'idle',
        r_pinky: 'idle',
      },
      targetChar,
      isSuspended: false,
      ...(isReact
        ? {
            pressedLabels: {
              [focusLeftHand ? 'l_index' : 'r_index']: focusLeftHand ? 'f' : 'j',
            },
          }
        : {}),
    };
  });
</script>

<section class="flex flex-col gap-3">
  <AppSectionHeader title={t('learning.settings.sections.handGuide')} icon={Hand} />
  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/40">
      {#if isItemVisible('learning_hand_guide_mode')}
      <!-- 1. Hand Guide Mode -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.handGuideMode')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.handGuideModeDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[300px] sm:shrink-0">
          {#each VALID_LEARNING_HAND_MODES as hm (hm)}
            <AppSegmentedButton
              active={learningSettings.handGuideMode === hm}
              onclick={() => onupdate('learning.pref.hand_guide_mode', hm)}
            >
              {t(`learning.settings.handGuideModes.${hm}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_hand_guide_hands')}
      <!-- 4. Visible Hands -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.handGuideHands')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.handGuideHandsDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[300px] sm:shrink-0">
          {#each VALID_LEARNING_HAND_VISIBILITY as hh (hh)}
            <AppSegmentedButton
              active={learningSettings.handGuideHands === hh}
              onclick={() => onupdate('learning.pref.hand_guide_hands', hh)}
            >
              {t(`learning.settings.handHands.${hh}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_hand_guide_tip_glow')}
      <!-- Interactive Per-Fingertip Glow Toggle (Default ON) -->
      <div class="py-5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.handGuideTipGlow')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.handGuideTipGlowDesc')}</div>
        </div>
        <AppToggle
          checked={learningSettings.handGuideTipGlow}
          aria-label={t('learning.settings.handGuideTipGlow')}
          onchange={(e) => {
            const target = e.currentTarget as HTMLInputElement;
            onupdate('learning.pref.hand_guide_tip_glow', String(target.checked));
          }}
        />
      </div>
      {/if}

      {#if isItemVisible('learning_hand_guide_finger_labels')}
      <!-- Knuckle-Base Keycap Character Labels Toggle (Default ON) -->
      <div class="py-5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.handGuideFingerLabels')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.handGuideFingerLabelsDesc')}</div>
        </div>
        <AppToggle
          checked={learningSettings.handGuideFingerLabels}
          aria-label={t('learning.settings.handGuideFingerLabels')}
          onchange={(e) => {
            const target = e.currentTarget as HTMLInputElement;
            onupdate('learning.pref.hand_guide_finger_labels', String(target.checked));
          }}
        />
      </div>
      {/if}

      {#if isItemVisible('learning_hand_guide_size')}
      <!-- 5. Hand Guide Scale (0.5x – 2.0x) + Quick Presets -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-sm text-tt-text">{t('learning.settings.handGuideSize')}</span>
            <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-tt-surface-2 text-tt-primary font-bold">
              {learningSettings.handGuideSize.toFixed(1)}x
            </span>
          </div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.handGuideSizeDesc')}</div>
        </div>
        <div class="w-full sm:w-80 sm:shrink-0 flex flex-col gap-2">
          <div class="flex items-center gap-3">
            <span class="text-xs font-mono text-tt-text-secondary">{LEARNING_SCALE_MIN.toFixed(1)}</span>
            <AppRange
              value={learningSettings.handGuideSize}
              min={LEARNING_SCALE_MIN}
              max={LEARNING_SCALE_MAX}
              step={LEARNING_SCALE_STEP}
              aria-label={t('learning.settings.handGuideSize')}
              oninput={(val) => onupdate('learning.pref.hand_guide_size', String(val))}
            />
            <span class="text-xs font-mono text-tt-text-secondary">{LEARNING_SCALE_MAX.toFixed(1)}</span>
          </div>
          <div class="flex items-center justify-between gap-1.5 pt-0.5">
            {#each LEARNING_SCALE_PRESETS as preset (preset)}
              <button
                type="button"
                class={[
                  'flex-1 min-h-[44px] py-1.5 rounded-md text-xs font-mono font-medium motion-safe:transition-colors text-center cursor-pointer select-none',
                  Math.abs(learningSettings.handGuideSize - preset) < 0.05
                    ? 'bg-tt-primary text-white font-bold shadow-xs'
                    : 'bg-tt-surface-2 hover:bg-tt-surface-elevated text-tt-text-secondary hover:text-tt-text',
                ].join(' ')}
                onclick={() => onupdate('learning.pref.hand_guide_size', String(preset))}
              >
                {preset.toFixed(1)}x
              </button>
            {/each}
          </div>
        </div>
      </div>
      {/if}

      <!-- 6. Live Hand Guide Preview Sandbox -->
      <div class="pt-5 first:pt-0">
        <div class="rounded-2xl bg-tt-surface-2/60 p-4 sm:p-5 flex flex-col gap-3 overflow-hidden">
        <div class="w-full flex items-center justify-between border-b border-tt-separator/40 pb-2.5">
          <span class="text-xs font-semibold text-tt-text-secondary uppercase tracking-wider font-mono">
            {t('learning.settings.handGuidePreview')}
          </span>
          <span class="text-xs text-tt-text-secondary font-mono">
            {t(`learning.settings.handGuidePreviewStates.${learningSettings.handGuideMode}`)}
          </span>
        </div>

        <div class="w-full flex items-center justify-center py-1">
          <LearningKeyboardDeck
            layout={DEFAULT_KEYBOARD_LAYOUT}
            keymapEnabled={false}
            handGuideEnabled={true}
            keymapMode={learningSettings.keymapMode}
            keymapStyle={learningSettings.keymapStyle}
            keymapLegendStyle={learningSettings.keymapLegendStyle}
            keymapShowKeys={learningSettings.keymapShowKeys}
            keymapSize={learningSettings.keymapSize}
            handVisualState={previewVisualState}
            handGuideStyle={learningSettings.handGuideStyle}
            handGuideLegendStyle={learningSettings.handGuideLegendStyle}
            handGuideHands={learningSettings.handGuideHands}
            handGuideSize={learningSettings.handGuideSize}
            handGuideTipGlow={learningSettings.handGuideTipGlow}
            handGuideFingerLabels={learningSettings.handGuideFingerLabels}
            nextExpectedChar={previewVisualState.targetChar ?? 'f'}
            nextKeyCode={previewVisualState.targetChar === 'j' ? 'KeyJ' : 'KeyF'}
            activeKeyCode={previewVisualState.targetChar === 'j' ? 'KeyJ' : 'KeyF'}
            activeKeyCorrect={true}
            isShiftActive={false}
            wpm={0}
            accuracy={100}
            hasStarted={false}
            showLiveTargets={false}
            previewMode={true}
          />
        </div>
      </div>
      </div>
    </div>
  </AppCard>
</section>

