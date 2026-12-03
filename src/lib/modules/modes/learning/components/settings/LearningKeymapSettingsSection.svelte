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
  import {
    DEFAULT_KEYBOARD_LAYOUT,
    hasPhysicalShiftKeycaps,
    type KeymapStyle,
  } from '@/core/keymap';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppCard,
    AppRange,
    AppSectionHeader,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import LearningKeyboardDeck from '../LearningKeyboardDeck.svelte';
  import KeymapShiftPreviewPill from '#lib/modules/typing-shared/components/KeymapShiftPreviewPill.svelte';
  import { usePreviewShift } from '#lib/modules/typing-shared/logic/use-preview-shift.svelte.js';
  import { Keyboard } from 'phosphor-svelte';
  import { useLearningSettingsStore } from '../../stores/learning-settings.store.svelte.js';
  import {
    LEARNING_SCALE_MAX,
    LEARNING_SCALE_MIN,
    LEARNING_SCALE_PRESETS,
    LEARNING_SCALE_STEP,
    VALID_LEARNING_KEYMAP_LEGENDS,
    VALID_LEARNING_KEYMAP_MODES,
    VALID_LEARNING_KEYMAP_SHOW_KEYS,
  } from '../../logic/learning-settings-defaults.js';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
    onupdate: (key: string, value: string) => void;
  }

  let { isItemVisible = () => true, onupdate }: Props = $props();

  const { t } = useI18n();
  const learningSettings = useLearningSettingsStore();
  const previewShift = usePreviewShift();

  const styleRow1: readonly KeymapStyle[] = ['staggered', 'alice', 'matrix', 'split'];
  const styleRow2: readonly KeymapStyle[] = ['split_matrix', 'steno', 'steno_matrix'];

  const previewHandState = $derived.by<HandVisualState>(() => ({
    fingerStates: {
      l_pinky: 'idle',
      l_ring: 'idle',
      l_middle: 'idle',
      l_index: learningSettings.keymapMode === 'next' ? 'target' : 'idle',
      l_thumb: 'idle',
      r_thumb: 'idle',
      r_index: learningSettings.keymapMode === 'react' ? 'pressed' : 'idle',
      r_middle: 'idle',
      r_ring: 'idle',
      r_pinky: 'idle',
    },
    targetChar: learningSettings.keymapMode === 'next' ? 'f' : null,
    isSuspended: false,
  }));
</script>

<section class="flex flex-col gap-3">
  <AppSectionHeader title={t('learning.settings.sections.keymap')} icon={Keyboard} />
  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/40">
      {#if isItemVisible('learning_keymap_mode')}
      <!-- 1. Keymap Mode -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.keymapMode')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.keymapModeDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[300px] sm:shrink-0">
          {#each VALID_LEARNING_KEYMAP_MODES as m (m)}
            <AppSegmentedButton
              active={learningSettings.keymapMode === m}
              onclick={() => onupdate('learning.pref.keymap_mode', m)}
            >
              {t(`learning.settings.keymapModes.${m}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_keymap_style')}
      <!-- 2. Keymap Physical Geometry (7 Styles) -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col gap-3">
        <div>
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.keymapStyle')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.keymapStyleDesc')}</div>
        </div>
        <div class="flex flex-col gap-2">
          <AppSegmented rounded strong class="w-full">
            {#each styleRow1 as s (s)}
              <AppSegmentedButton
                active={learningSettings.keymapStyle === s}
                onclick={() => onupdate('learning.pref.keymap_style', s)}
              >
                {t(`learning.settings.keymapStyles.${s}`)}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
          <AppSegmented rounded strong class="w-full">
            {#each styleRow2 as s (s)}
              <AppSegmentedButton
                active={learningSettings.keymapStyle === s}
                onclick={() => onupdate('learning.pref.keymap_style', s)}
              >
                {t(`learning.settings.keymapStyles.${s}`)}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      </div>
      {/if}

      {#if isItemVisible('learning_keymap_legend')}
      <!-- 3. Keymap Legend Style -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.keymapLegend')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.keymapLegendDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[340px] sm:shrink-0">
          {#each VALID_LEARNING_KEYMAP_LEGENDS as l (l)}
            <AppSegmentedButton
              active={learningSettings.keymapLegendStyle === l}
              onclick={() => onupdate('learning.pref.keymap_legend', l)}
            >
              {t(`learning.settings.keymapLegends.${l}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_keymap_show_keys')}
      <!-- 4. Keymap Visible Scope -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.keymapShowKeys')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.keymapShowKeysDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[340px] sm:shrink-0">
          {#each VALID_LEARNING_KEYMAP_SHOW_KEYS as sk (sk)}
            <AppSegmentedButton
              active={learningSettings.keymapShowKeys === sk}
              onclick={() => onupdate('learning.pref.keymap_show_keys', sk)}
            >
              {t(`learning.settings.keymapScopes.${sk}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_keymap_size')}
      <!-- 5. Keymap Scale (0.5x – 2.0x) + Quick Presets -->
      <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-sm text-tt-text">{t('learning.settings.keymapSize')}</span>
            <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-tt-surface-2 text-tt-primary font-bold">
              {learningSettings.keymapSize.toFixed(1)}x
            </span>
          </div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.keymapSizeDesc')}</div>
        </div>
        <div class="w-full sm:w-80 sm:shrink-0 flex flex-col gap-2">
          <div class="flex items-center gap-3">
            <span class="text-xs font-mono text-tt-text-secondary">{LEARNING_SCALE_MIN.toFixed(1)}</span>
            <AppRange
              value={learningSettings.keymapSize}
              min={LEARNING_SCALE_MIN}
              max={LEARNING_SCALE_MAX}
              step={LEARNING_SCALE_STEP}
              aria-label={t('learning.settings.keymapSize')}
              oninput={(val) => onupdate('learning.pref.keymap_size', String(val))}
            />
            <span class="text-xs font-mono text-tt-text-secondary">{LEARNING_SCALE_MAX.toFixed(1)}</span>
          </div>
          <div class="flex items-center justify-between gap-1.5 pt-0.5">
            {#each LEARNING_SCALE_PRESETS as preset (preset)}
              <button
                type="button"
                class={[
                  'flex-1 min-h-[44px] py-1.5 rounded-md text-xs font-mono font-medium motion-safe:transition-colors text-center cursor-pointer select-none',
                  Math.abs(learningSettings.keymapSize - preset) < 0.05
                    ? 'bg-tt-primary text-white font-bold shadow-xs'
                    : 'bg-tt-surface-2 hover:bg-tt-surface-elevated text-tt-text-secondary hover:text-tt-text',
                ].join(' ')}
                onclick={() => onupdate('learning.pref.keymap_size', String(preset))}
              >
                {preset.toFixed(1)}x
              </button>
            {/each}
          </div>
        </div>
      </div>
      {/if}

      <!-- 6. Live Keymap Preview Sandbox -->
      <div class="pt-5 first:pt-0">
        <div
          class="rounded-2xl bg-tt-surface-2/60 p-4 sm:p-5 flex flex-col gap-3 overflow-hidden"
          data-keymap-preview-shift={previewShift.active ? 'active' : 'idle'}
        >
        <div class="w-full flex flex-wrap items-center justify-between gap-2 border-b border-tt-separator/40 pb-2.5">
          <div class="flex items-center gap-2.5">
            <span class="text-xs font-semibold text-tt-text-secondary uppercase tracking-wider font-mono">
              {t('learning.settings.keymapPreview')}
            </span>
            {#if learningSettings.keymapLegendStyle === 'dynamic'}
              <KeymapShiftPreviewPill
                active={previewShift.active}
                hasPhysicalShiftKeys={hasPhysicalShiftKeycaps(learningSettings.keymapStyle, learningSettings.keymapShowKeys)}
                holdHintLabel={t('learning.settings.keymapShiftPreview.holdHint')}
                activeLabel={t('learning.settings.keymapShiftPreview.active')}
                ariaLabel={t('learning.settings.keymapShiftPreview.ariaLabel')}
                onpointerholdchange={(held) => previewShift.setPointerActive(held)}
              />
            {/if}
          </div>
          <span class="text-xs text-tt-text-secondary font-mono">
            {t(`learning.settings.keymapPreviewStates.${learningSettings.keymapMode}`)}
          </span>
        </div>

        <div class="w-full flex items-center justify-center py-1">
          <LearningKeyboardDeck
            layout={DEFAULT_KEYBOARD_LAYOUT}
            keymapEnabled={true}
            handGuideEnabled={false}
            keymapMode={learningSettings.keymapMode}
            keymapStyle={learningSettings.keymapStyle}
            keymapLegendStyle={learningSettings.keymapLegendStyle}
            keymapShowKeys={learningSettings.keymapShowKeys}
            keymapSize={learningSettings.keymapSize}
            handVisualState={previewHandState}
            handGuideStyle={learningSettings.handGuideStyle}
            handGuideLegendStyle={learningSettings.handGuideLegendStyle}
            handGuideHands={learningSettings.handGuideHands}
            handGuideSize={learningSettings.handGuideSize}
            handGuideTipGlow={learningSettings.handGuideTipGlow}
            handGuideFingerLabels={learningSettings.handGuideFingerLabels}
            nextExpectedChar={previewShift.active && learningSettings.keymapLegendStyle === 'dynamic' ? 'F' : 'f'}
            nextKeyCode="KeyF"
            activeKeyCode="KeyJ"
            activeKeyCorrect={true}
            isShiftActive={previewShift.active}
            onshiftpointerchange={(active) => previewShift.setPointerActive(active)}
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

