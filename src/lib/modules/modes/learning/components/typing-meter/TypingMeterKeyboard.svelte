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
  import {
    buildTypingMeterKeyboardRows,
    resolveCurriculumBridgeForChar,
    type CurriculumKeyBridge,
    type FingerGroupId,
    type KeyboardRowZone,
    type KeyTelemetryRecord,
    type LearningLevelDef,
    type TypingMeterKeyCell,
    type TypingMeterLens,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppButton,
    AppCard,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import { resolveSpeedUnitLabelKey } from '../../logic/learning-speed-format.js';
  import {
    buildKeyInspectorViewModel,
    buildTypingMeterKeyAriaLabel,
    buildTypingMeterLegendItems,
    doesCellMatchMeterFilter,
  } from '../../logic/typing-meter-presenter.js';
  import TypingMeterKeyInspector from './TypingMeterKeyInspector.svelte';
  import { CheckCircle, WarningCircle, X, XCircle } from 'phosphor-svelte';

  interface Props {
    recordsByChar: Readonly<Record<string, KeyTelemetryRecord>>;
    bridgeMap: Readonly<Record<string, CurriculumKeyBridge>>;
    activeLens: TypingMeterLens;
    selectedFingerGroup: FingerGroupId | null;
    selectedRowZone: KeyboardRowZone | null;
    speedUnit: SpeedUnit;
    onchangelens: (lens: TypingMeterLens) => void;
    onclearfilter: () => void;
    onopenlesson: (level: LearningLevelDef) => void;
    oninspectchapter: (chapterId: string) => void;
  }

  let {
    recordsByChar,
    bridgeMap,
    activeLens,
    selectedFingerGroup,
    selectedRowZone,
    speedUnit,
    onchangelens,
    onclearfilter,
    onopenlesson,
    oninspectchapter,
  }: Props = $props();

  const { t } = useI18n();

  let shiftActive = $state(false);
  let selectedCellId = $state<string | null>(null);

  const unitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));

  const keyRows = $derived(
    buildTypingMeterKeyboardRows(recordsByChar, activeLens, shiftActive),
  );

  const cellById = $derived.by(() => {
    const map: Record<string, TypingMeterKeyCell> = {};
    for (const row of keyRows) {
      for (const cell of row) {
        map[cell.id] = cell;
      }
    }
    return map;
  });

  const hasActiveFilter = $derived(
    selectedFingerGroup !== null || selectedRowZone !== null,
  );

  function handleKeyboardGridClick(e: MouseEvent) {
    const target = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>(
      'button[data-cell-id]',
    );
    if (!target) return;
    const cellId = target.dataset.cellId;
    if (!cellId) return;
    const cell = cellById[cellId];
    if (!cell || cell.isDecorative) return;

    if (cell.isShift) {
      shiftActive = !shiftActive;
      return;
    }
    selectedCellId = selectedCellId === cell.id ? null : cell.id;
  }

  const selectedCell = $derived(
    selectedCellId ? (cellById[selectedCellId] ?? null) : null,
  );

  const inspectorVm = $derived.by(() => {
    if (!selectedCell) return null;
    const record = recordsByChar[selectedCell.activeChar] ?? null;
    const bridge = resolveCurriculumBridgeForChar(bridgeMap, selectedCell.activeChar);
    return buildKeyInspectorViewModel(selectedCell, record, bridge, speedUnit, unitLabel);
  });

  const legendItems = $derived(buildTypingMeterLegendItems(activeLens));
</script>

<AppCard
  padding="p-5 sm:p-6"
  class="[contain:layout_style]"
  style="content-visibility: auto; contain-intrinsic-size: auto 440px;"
>
  <div class="flex flex-col gap-4 sm:gap-5">
    <!-- Header + 3-Lens Switcher -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 border-b border-tt-separator/35">
      <div class="min-w-0 flex-1">
        <h2 class="text-lg font-bold text-tt-text">
          {t('learning.mastery.matrixTitle')}
        </h2>
        <p class="text-[0.8125rem] text-tt-text-secondary mt-0.5 leading-relaxed">
          {t('learning.mastery.matrixSubtitle')}
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3 shrink-0">
        <AppSegmented aria-label={t('learning.typingMeter.lensGroupAria')}>
          <AppSegmentedButton
            active={activeLens === 'mastery'}
            class="min-h-[44px]"
            onclick={() => onchangelens('mastery')}
          >
            {t('learning.typingMeter.lenses.mastery')}
          </AppSegmentedButton>
          <AppSegmentedButton
            active={activeLens === 'error_rate'}
            class="min-h-[44px]"
            onclick={() => onchangelens('error_rate')}
          >
            {t('learning.typingMeter.lenses.error_rate')}
          </AppSegmentedButton>
          <AppSegmentedButton
            active={activeLens === 'latency'}
            class="min-h-[44px]"
            onclick={() => onchangelens('latency')}
          >
            {t('learning.typingMeter.lenses.latency')}
          </AppSegmentedButton>
        </AppSegmented>
      </div>
    </div>

    <!-- WCAG 1.4.1 Icon + Text Legend, Shift Status & Active Cross-Filter -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        {#each legendItems as item (item.id)}
          <div class="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-tt-text">
            <span
              class={['inline-flex items-center justify-center w-5 h-5 rounded', item.chipClass].join(' ')}
              aria-hidden="true"
            >
              {#if item.markerKind === 'check'}
                <CheckCircle class="w-3.5 h-3.5" weight="fill" />
              {:else if item.markerKind === 'warning'}
                <WarningCircle class="w-3.5 h-3.5" weight="fill" />
              {:else}
                <XCircle class="w-3.5 h-3.5" weight="fill" />
              {/if}
            </span>
            <span>{t(item.labelKey)}</span>
          </div>
        {/each}
      </div>

      <div class="flex flex-wrap items-center gap-3">
        {#if shiftActive}
          <span
            role="status"
            aria-live="polite"
            class="text-[0.8125rem] font-semibold text-tt-text-accent"
          >
            {t('learning.typingMeter.shiftPreviewActive')}
          </span>
        {/if}

        {#if hasActiveFilter}
          <div class="flex flex-wrap items-center gap-2.5">
            <span class="text-[0.8125rem] font-semibold text-tt-text-accent">
              {#if selectedFingerGroup}
                {t('learning.typingMeter.activeFingerFilter', {
                  finger: t(`learning.typingMeter.fingerFull.${selectedFingerGroup}`),
                })}
              {:else if selectedRowZone}
                {t('learning.typingMeter.activeRowFilter', {
                  row: t(`learning.typingMeter.rowZones.${selectedRowZone}`),
                })}
              {/if}
            </span>
            <AppButton
              variant="tonal"
              size="small"
              inline={true}
              class="min-h-[44px]"
              onclick={onclearfilter}
            >
              <X class="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('learning.typingMeter.clearFilter')}</span>
            </AppButton>
          </div>
        {/if}
      </div>
    </div>

    <p class="md:hidden text-[0.8125rem] text-tt-text-secondary">
      {t('learning.typingMeter.mobileScrollHint')}
    </p>

    <!-- Flat Mechanical 60-Column Interactive Keyboard Matrix (Zero Nested Cage) -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="p-3 sm:p-4 bg-tt-surface-2 rounded-2xl flex flex-col gap-2 overflow-x-auto min-w-0"
      onclick={handleKeyboardGridClick}
    >
      <div class="min-w-[680px] sm:min-w-[740px] flex flex-col gap-2 w-full">
        {#each keyRows as row, rIdx (rIdx)}
          <div
            class="w-full gap-1.5 items-stretch"
            style="display: grid; grid-template-columns: repeat(60, minmax(0, 1fr));"
          >
            {#each row as cell (cell.id)}
              {@const isSelected = !cell.isDecorative && !cell.isShift && selectedCellId === cell.id}
              {@const matchesFilter = doesCellMatchMeterFilter(cell, selectedFingerGroup, selectedRowZone)}
              {@const record = !cell.isDecorative && !cell.isShift ? recordsByChar[cell.activeChar] : undefined}
              {@const ariaLabel = buildTypingMeterKeyAriaLabel(cell, record, shiftActive, t)}
              <button
                type="button"
                data-cell-id={cell.id}
                style="contain: layout style; grid-column: span {cell.span};"
                disabled={cell.isDecorative}
                tabindex={cell.isDecorative ? -1 : 0}
                aria-label={ariaLabel}
                aria-pressed={cell.isShift ? shiftActive : isSelected}
                class={[
                  'relative h-[56px] py-1 px-1 rounded-lg flex flex-col items-center justify-center motion-safe:transition-[background-color,border-color,color] duration-100 select-none overflow-hidden',
                  cell.isDecorative
                    ? 'cursor-default pointer-events-none bg-tt-bg/70 text-tt-text-secondary border border-tt-separator/45'
                    : cell.isShift && shiftActive
                      ? 'cursor-pointer bg-tt-primary-btn-bg text-tt-primary-btn-fg border border-tt-primary-btn-bg font-bold'
                      : hasActiveFilter && !cell.isShift && !matchesFilter
                        ? 'cursor-pointer bg-tt-bg text-tt-text-secondary border border-dashed border-tt-separator/60 opacity-75'
                        : isSelected
                          ? `cursor-pointer ring-2 ring-tt-primary z-10 ${cell.style.bg} ${cell.style.text}`
                          : hasActiveFilter && matchesFilter
                            ? `cursor-pointer ring-2 ring-tt-primary ${cell.style.bg} ${cell.style.text}`
                            : `cursor-pointer hover:brightness-97 ${cell.style.bg} ${cell.style.text}`,
                ].filter(Boolean).join(' ')}
              >
                {#if cell.sub && !shiftActive}
                  <span class="pointer-events-none absolute top-0.5 left-1 text-[0.8125rem] font-mono leading-none">
                    {cell.sub}
                  </span>
                {/if}

                <span
                  class={[
                    'pointer-events-none leading-none',
                    cell.isModifier || cell.isDecorative
                      ? 'text-[0.8125rem] font-semibold tracking-tight'
                      : cell.isSpace
                        ? 'text-[0.8125rem] font-medium tracking-wide'
                        : 'text-sm font-bold font-mono',
                  ].join(' ')}
                >
                  {cell.isSpace ? t('learning.typingMeter.spaceKey') : cell.displayLabel}
                </span>

                {#if !cell.isDecorative && !cell.isModifier && !cell.isSpace}
                  <span class="pointer-events-none text-[0.8125rem] font-mono tabular-nums leading-none mt-1">
                    {cell.badgeText}
                  </span>
                {:else if cell.isSpace && cell.hasData}
                  <span class="pointer-events-none text-[0.8125rem] font-mono tabular-nums leading-none mt-1">
                    {cell.badgeText}
                  </span>
                {/if}
              </button>
            {/each}
          </div>
        {/each}
      </div>
    </div>

    {#if inspectorVm}
      <TypingMeterKeyInspector
        inspector={inspectorVm}
        {onopenlesson}
        {oninspectchapter}
        onclose={() => (selectedCellId = null)}
      />
    {/if}
  </div>
</AppCard>
