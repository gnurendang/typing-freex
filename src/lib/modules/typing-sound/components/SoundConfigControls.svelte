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
   * Pure Reusable Sound Configuration Controls (UNIX Presentation Layer).
   * Zero store or controller dependencies — receives state via `$props()` and emits callbacks.
   * Shared identically between Classic Mode (`SoundSettingsSection`) and Learning Mode (`LearningSoundSettingsSection`).
   */

  import type { Snippet } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppRange } from '#lib/shared/ui/index.js';
  import {
    SpeakerHigh,
    SpeakerLow,
    SpeakerX,
    Warning,
  } from 'phosphor-svelte';
  import {
    CLICK_PACKS,
    ERROR_PACKS,
    TIME_WARNING_OPTIONS,
  } from '../logic/sound-pack-registry.js';
  import type { TimeWarningSeconds } from '../types/sound-types.js';

  interface SoundVisibleItems {
    readonly volume?: boolean;
    readonly clickPack?: boolean;
    readonly errorPack?: boolean;
    readonly timeWarning?: boolean;
  }

  interface Props {
    volume: number;
    clickPack: string;
    errorPack: string;
    warningSeconds?: number;
    showTimeWarning?: boolean;
    visibleItems?: SoundVisibleItems;
    onvolumechange: (vol: number) => void;
    onclickpackchange: (packId: string) => void;
    onerrorpackchange: (packId: string) => void;
    onwarningsecondschange?: (sec: TimeWarningSeconds) => void;
    topSlot?: Snippet;
  }

  let {
    volume,
    clickPack,
    errorPack,
    warningSeconds = 3,
    showTimeWarning = false,
    visibleItems,
    onvolumechange,
    onclickpackchange,
    onerrorpackchange,
    onwarningsecondschange,
    topSlot,
  }: Props = $props();

  const { t } = useI18n();

  const showVolume = $derived(visibleItems?.volume ?? true);
  const showClickPack = $derived(visibleItems?.clickPack ?? true);
  const showErrorPack = $derived(visibleItems?.errorPack ?? true);
  const showWarningSection = $derived(showTimeWarning && (visibleItems?.timeWarning ?? true));
</script>

<div class="divide-y divide-tt-separator/40">
  {#if topSlot}
    <div class="py-5 first:pt-0 last:pb-0">
      {@render topSlot()}
    </div>
  {/if}

  {#if showVolume}
  <!-- 1. Sound Volume Slider -->
  <div class="py-5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div class="max-w-md">
      <div class="flex items-center gap-2">
        <SpeakerLow class="w-4 h-4 text-tt-text-secondary shrink-0" />
        <span class="font-semibold text-sm text-tt-text">{t('settings.sound.volume')}</span>
        <span class="text-xs font-mono px-2 py-0.5 rounded-md bg-tt-surface-2 text-tt-primary border border-tt-separator/50 font-bold tabular-nums">
          {volume.toFixed(2)}
        </span>
      </div>
      <div class="text-xs text-tt-text-secondary mt-0.5 leading-relaxed">
        {t('settings.sound.volumeDesc')}
      </div>
    </div>

    <div class="w-full sm:w-80 sm:shrink-0 flex flex-col gap-2">
      <div class="flex items-center gap-3">
        <span class="text-[11px] font-mono text-tt-text-secondary">0.0</span>
        <AppRange
          value={volume}
          min={0}
          max={2}
          step={0.05}
          oninput={(val) => onvolumechange(val)}
        />
        <span class="text-[11px] font-mono text-tt-text-secondary">2.0</span>
      </div>

      <div class="flex items-center justify-between gap-1.5 pt-0.5">
        {#each [0.5, 1.0, 1.5, 2.0] as preset (preset)}
          <button
            type="button"
            class={[
              'flex-1 py-0.5 rounded-md text-[11px] font-mono font-medium transition-all duration-150 border text-center cursor-pointer select-none',
              Math.abs(volume - preset) < 0.01
                ? 'bg-tt-primary text-tt-bg border-tt-primary font-bold shadow-sm'
                : 'bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text border-tt-separator/40',
            ].join(' ')}
            onclick={() => onvolumechange(preset)}
          >
            {preset.toFixed(2)}
          </button>
        {/each}
      </div>
    </div>
  </div>
  {/if}

  {#if showClickPack}
  <!-- 2. Play Sound on Click (Mechanical Switch & Synth Grid) -->
  <div class="py-5 first:pt-0 last:pb-0 space-y-3">
    <div>
      <div class="flex items-center gap-2">
        <SpeakerHigh class="w-4 h-4 text-tt-text-secondary shrink-0" />
        <span class="font-semibold text-sm text-tt-text">{t('settings.sound.clickPack')}</span>
      </div>
      <div class="text-xs text-tt-text-secondary mt-0.5 leading-relaxed">
        {t('settings.sound.clickPackDesc')}
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
      {#each CLICK_PACKS as pack (pack.id)}
        <button
          type="button"
          class={[
            'px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 border text-center truncate cursor-pointer select-none active:scale-98',
            clickPack === pack.id
              ? 'bg-tt-primary text-tt-bg border-tt-primary font-bold shadow-sm'
              : 'bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text border-tt-separator/40',
          ].join(' ')}
          onclick={() => onclickpackchange(pack.id)}
        >
          {t(pack.label)}
        </button>
      {/each}
    </div>
  </div>
  {/if}

  {#if showErrorPack}
  <!-- 3. Play Sound on Error -->
  <div class="py-5 first:pt-0 last:pb-0 space-y-3">
    <div>
      <div class="flex items-center gap-2">
        <SpeakerX class="w-4 h-4 text-tt-text-secondary shrink-0" />
        <span class="font-semibold text-sm text-tt-text">{t('settings.sound.errorPack')}</span>
      </div>
      <div class="text-xs text-tt-text-secondary mt-0.5 leading-relaxed">
        {t('settings.sound.errorPackDesc')}
      </div>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {#each ERROR_PACKS as pack (pack.id)}
        <button
          type="button"
          class={[
            'px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 border text-center truncate cursor-pointer select-none active:scale-98',
            errorPack === pack.id
              ? 'bg-tt-primary text-tt-bg border-tt-primary font-bold shadow-sm'
              : 'bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text border-tt-separator/40',
          ].join(' ')}
          onclick={() => onerrorpackchange(pack.id)}
        >
          {t(pack.label)}
        </button>
      {/each}
    </div>
  </div>
  {/if}

  {#if showWarningSection}
    <!-- 4. Play Time Warning -->
    <div class="py-5 first:pt-0 last:pb-0 space-y-3">
      <div>
        <div class="flex items-center gap-2">
          <Warning class="w-4 h-4 text-tt-text-secondary shrink-0" />
          <span class="font-semibold text-sm text-tt-text">{t('settings.sound.timeWarning')}</span>
        </div>
        <div class="text-xs text-tt-text-secondary mt-0.5 leading-relaxed">
          {t('settings.sound.timeWarningDesc')}
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {#each TIME_WARNING_OPTIONS as opt (opt.seconds)}
          <button
            type="button"
            class={[
              'px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 border text-center truncate cursor-pointer select-none active:scale-98',
              warningSeconds === opt.seconds
                ? 'bg-tt-primary text-tt-bg border-tt-primary font-bold shadow-sm'
                : 'bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text border-tt-separator/40',
            ].join(' ')}
            onclick={() => onwarningsecondschange?.(opt.seconds)}
          >
            {t(opt.labelKey)}
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>
