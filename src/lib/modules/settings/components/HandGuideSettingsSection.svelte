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
  /**
   * Hand Guide Settings Configuration Section (Stage 6 of Classic Hand Guide UNIX Pipeline)
   * - Hand Guide Mode (static, react, next) — visibility toggled via arena customize bar
   * - Hand Guide Style (robot, minimal, cyber)
   * - Finger Labels / Legend (home keys, finger name, blank, dynamic target)
   * - Visible Hands (both hands, left hand, right hand)
   * - Hand Guide Size (0.5x – 2.0x slider + quick preset chips)
   * - Hand Guide Layout (QWERTY US, extensible)
   * - Live Interactive Sandbox Preview (responds to size slider + real keystrokes)
   */

  import { onDestroy } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '../stores/settings.store.svelte';
  import {
    AppCard,
    AppSectionHeader,
    AppSegmented,
    AppSegmentedButton,
    AppRange,
    AppSelect,
  } from '#lib/shared/ui/index.js';
  import { Hand } from 'phosphor-svelte';
  import HandGuide from '#lib/modules/typing-shared/components/HandGuide.svelte';
  import { useHandGuideController } from '#lib/modules/modes/classic/controllers/hand-guide.controller.svelte.js';
  import type {
    HandGuideStyle,
    HandGuideLegendStyle,
    HandGuideHands,
    HandVisualState,
  } from '@/core/hand-guide';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
  }

  let { isItemVisible = () => true }: Props = $props();

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const previewController = useHandGuideController();

  let hasLivePreviewActivity = $state(false);
  let liveShiftHeld = $state(false);
  let liveIdleResetTimer: ReturnType<typeof setTimeout> | undefined;

  function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function handlePreviewKeyDown(e: KeyboardEvent) {
    if (isEditableTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      liveShiftHeld = true;
    }
    if (e.key.length === 1 || e.code === 'Space' || e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Shift') {
      hasLivePreviewActivity = true;
      previewController.registerKeyPress(e.code, false, performance.now(), e.key);
      if (liveIdleResetTimer !== undefined) clearTimeout(liveIdleResetTimer);
      liveIdleResetTimer = setTimeout(() => {
        hasLivePreviewActivity = false;
      }, 650);
    }
  }

  function handlePreviewKeyUp(e: KeyboardEvent) {
    if (e.key === 'Shift' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      liveShiftHeld = false;
    }
  }

  function handlePreviewBlur() {
    liveShiftHeld = false;
  }

  $effect(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', handlePreviewKeyDown);
    window.addEventListener('keyup', handlePreviewKeyUp);
    window.addEventListener('blur', handlePreviewBlur);
    return () => {
      window.removeEventListener('keydown', handlePreviewKeyDown);
      window.removeEventListener('keyup', handlePreviewKeyUp);
      window.removeEventListener('blur', handlePreviewBlur);
    };
  });

  onDestroy(() => {
    if (liveIdleResetTimer !== undefined) clearTimeout(liveIdleResetTimer);
    previewController.destroy();
  });

  const modeOptions: { id: 'static' | 'react' | 'next'; label: string }[] = $derived([
    { id: 'static', label: t('settings.handGuideModeStatic') },
    { id: 'react', label: t('settings.handGuideModeReact') },
    { id: 'next', label: t('settings.handGuideModeNext') },
  ]);

  const styleOptions: { id: HandGuideStyle; label: string }[] = $derived([
    { id: 'robot', label: t('settings.handGuideStyleRobot') },
    { id: 'minimal', label: t('settings.handGuideStyleMinimal') },
    { id: 'cyber', label: t('settings.handGuideStyleCyber') },
  ]);

  const legendOptions: { id: HandGuideLegendStyle; label: string }[] = $derived([
    { id: 'keys', label: t('settings.handGuideLegendKeys') },
    { id: 'finger_name', label: t('settings.handGuideLegendFingerName') },
    { id: 'blank', label: t('settings.handGuideLegendBlank') },
    { id: 'dynamic', label: t('settings.handGuideLegendDynamic') },
  ]);

  const handsOptions: { id: HandGuideHands; label: string }[] = $derived([
    { id: 'both', label: t('settings.handGuideHandsBoth') },
    { id: 'left', label: t('settings.handGuideHandsLeft') },
    { id: 'right', label: t('settings.handGuideHandsRight') },
  ]);

  const layoutOptions = $derived([
    { value: 'qwerty-us', label: t('settings.layoutQwertyUs') },
  ]);

  function setMode(mode: 'static' | 'react' | 'next') {
    settingsStore.handGuideMode = mode;
  }

  function setStyle(style: HandGuideStyle) {
    settingsStore.handGuideStyle = style;
  }

  function setLegend(legend: HandGuideLegendStyle) {
    settingsStore.handGuideLegendStyle = legend;
  }

  function setHands(hands: HandGuideHands) {
    settingsStore.handGuideHands = hands;
  }

  function setSize(size: number) {
    settingsStore.handGuideSize = size;
  }

  function setLayout(layoutId: string | number) {
    settingsStore.handGuideLayout = String(layoutId);
  }

  const previewVisualState = $derived.by<HandVisualState>(() => {
    const mode = settingsStore.handGuideMode;
    const sampleTarget = liveShiftHeld ? 'F' : 'f';

    if (hasLivePreviewActivity) {
      return previewController.getVisualState(sampleTarget, 'Running', mode);
    }

    const isReact = mode === 'react';
    const isNext = mode === 'next';

    return {
      fingerStates: {
        l_pinky: 'idle',
        l_ring: 'idle',
        l_middle: 'idle',
        l_index: isNext ? 'target' : 'idle',
        l_thumb: 'idle',
        r_thumb: isReact || isNext ? 'pressed' : 'idle',
        r_index: 'idle',
        r_middle: 'idle',
        r_ring: 'idle',
        r_pinky: isNext && liveShiftHeld ? 'shift_target' : 'idle',
      },
      targetChar: isNext ? sampleTarget : null,
      isSuspended: false,
      ...(isReact || isNext ? { pressedLabels: { r_thumb: '␣' } } : {}),
    };
  });
</script>

<div class="flex flex-col gap-3">
  <AppSectionHeader
    title={t('settings.handGuide')}
    icon={Hand}
  />

  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/40">
      {#if isItemVisible('hand_guide_mode')}
        <!-- 1. Hand Guide Mode -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div class="max-w-md">
            <div class="font-semibold text-sm text-tt-text">{t('settings.handGuideMode')}</div>
            <div class="text-xs text-tt-text-secondary mt-0.5">{t('settings.handGuideModeDesc')}</div>
          </div>
          <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[320px] sm:shrink-0">
            {#each modeOptions as opt (opt.id)}
              <AppSegmentedButton
                active={settingsStore.handGuideMode === opt.id}
                onclick={() => setMode(opt.id)}
              >
                {opt.label}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      {/if}

      {#if isItemVisible('hand_guide_style')}
        <!-- 2. Hand Guide Style -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div class="max-w-md">
            <div class="font-semibold text-sm text-tt-text">{t('settings.handGuideStyle')}</div>
            <div class="text-xs text-tt-text-secondary mt-0.5">{t('settings.handGuideStyleDesc')}</div>
          </div>
          <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[320px] sm:shrink-0">
            {#each styleOptions as opt (opt.id)}
              <AppSegmentedButton
                active={settingsStore.handGuideStyle === opt.id}
                onclick={() => setStyle(opt.id)}
              >
                {opt.label}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      {/if}

      {#if isItemVisible('hand_guide_legend')}
        <!-- 3. Finger Labels / Legend -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div class="max-w-md">
            <div class="font-semibold text-sm text-tt-text">{t('settings.handGuideLegend')}</div>
            <div class="text-xs text-tt-text-secondary mt-0.5">{t('settings.handGuideLegendDesc')}</div>
          </div>
          <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[360px] sm:shrink-0">
            {#each legendOptions as opt (opt.id)}
              <AppSegmentedButton
                active={settingsStore.handGuideLegendStyle === opt.id}
                onclick={() => setLegend(opt.id)}
              >
                {opt.label}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      {/if}

      {#if isItemVisible('hand_guide_hands')}
        <!-- 4. Visible Hands -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div class="max-w-md">
            <div class="font-semibold text-sm text-tt-text">{t('settings.handGuideHands')}</div>
            <div class="text-xs text-tt-text-secondary mt-0.5">{t('settings.handGuideHandsDesc')}</div>
          </div>
          <AppSegmented rounded strong class="w-full sm:w-auto sm:min-w-[320px] sm:shrink-0">
            {#each handsOptions as opt (opt.id)}
              <AppSegmentedButton
                active={settingsStore.handGuideHands === opt.id}
                onclick={() => setHands(opt.id)}
              >
                {opt.label}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      {/if}

      {#if isItemVisible('hand_guide_size')}
        <!-- 5. Hand Guide Size Slider & Quick Presets -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-5 first:pt-0 last:pb-0">
          <div class="max-w-md">
            <div class="flex items-center gap-2">
              <span class="font-semibold text-sm text-tt-text">{t('settings.handGuideSize')}</span>
              <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-tt-surface-2 text-tt-primary font-bold">
                {settingsStore.handGuideSize.toFixed(1)}x
              </span>
            </div>
            <div class="text-xs text-tt-text-secondary mt-0.5">{t('settings.handGuideSizeDesc')}</div>
          </div>
          <div class="w-full sm:w-80 sm:shrink-0 flex flex-col gap-2">
            <div class="flex items-center gap-3">
              <span class="text-[11px] font-mono text-tt-text-secondary">0.5</span>
              <AppRange
                value={settingsStore.handGuideSize}
                min={0.5}
                max={2.0}
                step={0.1}
                oninput={(val) => setSize(val)}
              />
              <span class="text-[11px] font-mono text-tt-text-secondary">2.0</span>
            </div>
            <!-- Quick Preset Chips -->
            <div class="flex items-center justify-between gap-1.5 pt-0.5">
              {#each [0.8, 1.0, 1.2, 1.5, 2.0] as preset (preset)}
                <button
                  type="button"
                  class={[
                    'flex-1 py-1 rounded-md text-[11px] font-mono font-medium transition-[background-color,color] duration-150 border-0 text-center cursor-pointer select-none',
                    Math.abs(settingsStore.handGuideSize - preset) < 0.05
                      ? 'bg-tt-primary text-tt-bg font-bold shadow-sm'
                      : 'bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text',
                  ].join(' ')}
                  onclick={() => setSize(preset)}
                >
                  {preset.toFixed(1)}x
                </button>
              {/each}
            </div>
          </div>
        </div>
      {/if}

      {#if isItemVisible('hand_guide_layout')}
        <!-- 6. Hand Guide Layout Dropdown -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div class="max-w-md">
            <div class="font-semibold text-sm text-tt-text">{t('settings.handGuideLayout')}</div>
            <div class="text-xs text-tt-text-secondary mt-0.5">{t('settings.handGuideLayoutDesc')}</div>
          </div>
          <div class="w-full sm:w-72 sm:shrink-0">
            <AppSelect
              block
              options={layoutOptions}
              value={settingsStore.handGuideLayout}
              onchange={setLayout}
            />
          </div>
        </div>
      {/if}

      <!-- 7. Live Interactive Preview Sandbox -->
      <div class="pt-5">
        <div class="rounded-2xl bg-tt-surface-2 p-4 sm:p-5 flex flex-col items-center justify-center min-h-[190px] overflow-hidden">
          <div class="w-full flex flex-wrap items-center justify-between gap-2 border-b border-tt-separator/40 pb-2.5 mb-4">
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-semibold text-tt-text-secondary uppercase tracking-wider font-mono">
                {t('settings.handGuidePreview')}
              </span>
              <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-tt-surface text-tt-text-secondary">
                {t('settings.handGuidePreviewInteractiveHint')}
              </span>
            </div>
            <span class="text-[10px] text-tt-text-secondary font-mono">
              {#if settingsStore.handGuideMode === 'next'}
                {t('settings.handGuidePreviewNext')}
              {:else if settingsStore.handGuideMode === 'react'}
                {t('settings.handGuidePreviewReact')}
              {:else}
                {t('settings.handGuidePreviewStatic')}
              {/if}
            </span>
          </div>

          <div class="w-full flex items-center justify-center py-2 overflow-x-auto">
            <HandGuide
              visualState={previewVisualState}
              mode={settingsStore.handGuideMode}
              style={settingsStore.handGuideStyle}
              legendStyle={settingsStore.handGuideLegendStyle}
              showHands={settingsStore.handGuideHands}
              size={settingsStore.handGuideSize}
            />
          </div>
        </div>
      </div>
    </div>
  </AppCard>
</div>
