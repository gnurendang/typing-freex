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
   * History Save Filter Configuration Dialog (Stage 2 of History Save Filter UNIX Pipeline).
   * Pure `$props()` presentation component: flat `1px`-divided layout inside `<AppDialog>`,
   * zero nested bordered cards, zero decorative pills, `<AppSegmented>` quick presets,
   * and minimum 13px (`0.8125rem`) typography.
   */

  import { Gauge, Target } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppButton,
    AppDialog,
    AppRange,
    AppSegmented,
    AppSegmentedButton,
    AppToggle,
  } from '#lib/shared/ui/index.js';
  import {
    displaySpeedToWpm,
    type SaveFilterViewModel,
  } from '../logic/save-filter.logic.js';

  interface Props {
    opened: boolean;
    enabled: boolean;
    minSpeedWpm: number;
    minAccuracy: number;
    viewModel: SaveFilterViewModel;
    onclose: () => void;
    ontoggle: (enabled: boolean) => void;
    onspeedchange: (wpm: number) => void;
    onaccuracychange: (accuracy: number) => void;
  }

  let {
    opened,
    enabled,
    minSpeedWpm,
    minAccuracy,
    viewModel,
    onclose,
    ontoggle,
    onspeedchange,
    onaccuracychange,
  }: Props = $props();

  const { t } = useI18n();
  const activeSpeedUnit = $derived(viewModel.speedUnitLabel === 'CPM' ? 'cpm' : 'wpm');

  function handleToggleChange(e: Event) {
    const target = e.target as HTMLInputElement;
    ontoggle(target.checked);
  }
</script>

<AppDialog
  {opened}
  title={t('history.filterTitle')}
  showCloseButton={true}
  {onclose}
  maxWidth="max-w-lg"
  panelClass="[contain:layout_style]"
>
  <div class="divide-y divide-tt-separator/40 text-left select-none">
    <!-- Master Filter Toggle -->
    <div class="pb-4 flex items-center justify-between gap-4">
      <div class="min-w-0">
        <label
          for="history-save-filter-toggle"
          class="text-sm font-semibold text-tt-text cursor-pointer"
        >
          {t('history.filterEnabled')}
        </label>
        <p class="text-sm text-tt-text-secondary mt-1 leading-relaxed max-w-[65ch]">
          {t('history.filterDescription')}
        </p>
      </div>
      <div class="shrink-0">
        <AppToggle
          id="history-save-filter-toggle"
          checked={enabled}
          onchange={handleToggleChange}
          aria-label={t('history.filterEnabled')}
        />
      </div>
    </div>

    <!-- Minimum Speed Threshold -->
    <div
      class={[
        'py-4 flex flex-col gap-3 motion-safe:transition-opacity duration-150',
        enabled ? 'opacity-100' : 'opacity-50 pointer-events-none',
      ].join(' ')}
    >
      <div class="flex items-center justify-between gap-4">
        <label
          for="history-save-filter-speed"
          class="text-sm font-semibold text-tt-text flex items-center gap-2"
        >
          <Gauge class="w-4 h-4 text-tt-primary shrink-0" aria-hidden="true" />
          <span>{t('history.minSpeed')}</span>
        </label>
        <span class="text-sm font-semibold text-tt-text tabular-nums shrink-0">
          {viewModel.displaySpeed} {viewModel.speedUnitLabel}
        </span>
      </div>

      <AppRange
        id="history-save-filter-speed"
        value={viewModel.displaySpeed}
        min={0}
        max={viewModel.maxSpeedSlider}
        step={viewModel.speedStep}
        disabled={!enabled}
        aria-label={t('history.minSpeed')}
        oninput={(val) => onspeedchange(displaySpeedToWpm(val, activeSpeedUnit))}
      />

      <AppSegmented rounded={false} strong class="w-full">
        {#each viewModel.speedPresets as preset (preset.value)}
          <AppSegmentedButton
            active={Math.round(minSpeedWpm) === preset.value}
            disabled={!enabled}
            class="text-[0.8125rem] min-h-[38px] px-2"
            onclick={() => onspeedchange(preset.value)}
          >
            {preset.label}
          </AppSegmentedButton>
        {/each}
      </AppSegmented>
    </div>

    <!-- Minimum Accuracy Threshold -->
    <div
      class={[
        'py-4 flex flex-col gap-3 motion-safe:transition-opacity duration-150',
        enabled ? 'opacity-100' : 'opacity-50 pointer-events-none',
      ].join(' ')}
    >
      <div class="flex items-center justify-between gap-4">
        <label
          for="history-save-filter-accuracy"
          class="text-sm font-semibold text-tt-text flex items-center gap-2"
        >
          <Target class="w-4 h-4 text-tt-primary shrink-0" aria-hidden="true" />
          <span>{t('history.minAccuracy')}</span>
        </label>
        <span class="text-sm font-semibold text-tt-text tabular-nums shrink-0">
          {viewModel.roundedAccuracy}%
        </span>
      </div>

      <AppRange
        id="history-save-filter-accuracy"
        value={minAccuracy}
        min={0}
        max={100}
        step={1}
        disabled={!enabled}
        aria-label={t('history.minAccuracy')}
        oninput={(val) => onaccuracychange(Math.round(val))}
      />

      <AppSegmented rounded={false} strong class="w-full">
        {#each viewModel.accuracyPresets as preset (preset.value)}
          <AppSegmentedButton
            active={Math.round(minAccuracy) === preset.value}
            disabled={!enabled}
            class="text-[0.8125rem] min-h-[38px] px-2"
            onclick={() => onaccuracychange(preset.value)}
          >
            {preset.label}
          </AppSegmentedButton>
        {/each}
      </AppSegmented>
    </div>

    <!-- Explanatory Note -->
    <p class="pt-4 text-[0.8125rem] text-tt-text-secondary leading-relaxed max-w-[65ch]">
      {t('history.filterExplanation')}
    </p>
  </div>

  {#snippet buttonsSlot()}
    <div class="flex items-center justify-end p-1">
      <AppButton
        variant="primary"
        class="min-h-[44px] px-5 text-sm font-semibold"
        onclick={onclose}
      >
        {t('history.done')}
      </AppButton>
    </div>
  {/snippet}
</AppDialog>
