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
    AppBadge,
    AppButton,
    AppCard,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../../logic/learning-speed-format.js';
  import { resolveTierBadgeVariant } from './typing-meter-ui-utils.js';
  import { ArrowRight, Play, X } from 'phosphor-svelte';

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

  function isCellMatchingFilter(cell: TypingMeterKeyCell): boolean {
    if (!hasActiveFilter) return true;
    if (cell.isShift || cell.isModifier || cell.isDecorative) return false;
    if (selectedFingerGroup !== null) {
      return cell.fingerGroup === selectedFingerGroup;
    }
    if (selectedRowZone !== null) {
      return cell.rowZone === selectedRowZone;
    }
    return true;
  }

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

  const selectedRecord = $derived(
    selectedCell ? (recordsByChar[selectedCell.activeChar] ?? null) : null,
  );

  const selectedBridge = $derived(
    selectedCell
      ? resolveCurriculumBridgeForChar(bridgeMap, selectedCell.activeChar)
      : null,
  );

  const legendItems = $derived.by(() => {
    switch (activeLens) {
      case 'mastery':
        return [
          { id: 'good', dotClass: 'bg-status-green', label: t('learning.typingMeter.legends.masteryGood') },
          { id: 'warn', dotClass: 'bg-status-orange', label: t('learning.typingMeter.legends.masteryWarn') },
          { id: 'bad', dotClass: 'bg-status-red', label: t('learning.typingMeter.legends.masteryBad') },
        ];
      case 'error_rate':
        return [
          { id: 'good', dotClass: 'bg-status-green', label: t('learning.typingMeter.legends.errorGood') },
          { id: 'warn', dotClass: 'bg-status-orange', label: t('learning.typingMeter.legends.errorWarn') },
          { id: 'bad', dotClass: 'bg-status-red', label: t('learning.typingMeter.legends.errorBad') },
        ];
      case 'latency':
        return [
          { id: 'good', dotClass: 'bg-status-green', label: t('learning.typingMeter.legends.latencyGood') },
          { id: 'warn', dotClass: 'bg-status-orange', label: t('learning.typingMeter.legends.latencyWarn') },
          { id: 'bad', dotClass: 'bg-status-red', label: t('learning.typingMeter.legends.latencyBad') },
        ];
    }
  });
</script>

<AppCard
  padding="p-5 sm:p-6"
  class="[contain:layout_style]"
  style="content-visibility: auto; contain-intrinsic-size: auto 440px;"
>
  <div class="flex flex-col gap-4 sm:gap-5">
    <!-- Header + 3-Lens Switcher -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 border-b border-tt-separator/30">
      <div class="min-w-0 flex-1">
        <h2 class="text-lg font-bold text-tt-text">
          {t('learning.mastery.matrixTitle')}
        </h2>
        <p class="text-xs text-tt-text-secondary mt-0.5 leading-relaxed">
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

    <!-- Legend & Active Cross-Filter Banner -->
    <div class="flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex flex-wrap items-center gap-2">
        {#each legendItems as item (item.id)}
          <div class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-tt-surface-2 border-0">
            <span class={['w-2.5 h-2.5 rounded-full shrink-0', item.dotClass].join(' ')} aria-hidden="true"></span>
            <span class="font-medium text-tt-text text-2xs leading-none">{item.label}</span>
          </div>
        {/each}
      </div>

      {#if hasActiveFilter}
        <div class="flex items-center gap-2">
          <AppBadge variant="primary" size="md">
            {#if selectedFingerGroup}
              {t('learning.typingMeter.activeFingerFilter', {
                finger: t(`learning.typingMeter.fingerFull.${selectedFingerGroup}`),
              })}
            {:else if selectedRowZone}
              {t('learning.typingMeter.activeRowFilter', {
                row: t(`learning.typingMeter.rowZones.${selectedRowZone}`),
              })}
            {/if}
          </AppBadge>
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

    <!-- Mechanical 60-Column Interactive Keyboard Matrix (Delegated Click Handler) -->
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="p-3.5 sm:p-4 md:p-5 bg-tt-surface-2 rounded-2xl border border-tt-separator/60 flex flex-col gap-2 overflow-x-auto min-w-0"
      onclick={handleKeyboardGridClick}
    >
      <div class="min-w-[640px] sm:min-w-[700px] flex flex-col gap-2 w-full">
        {#each keyRows as row, rIdx (rIdx)}
          <div
            class="w-full gap-1.5 items-stretch"
            style="display: grid; grid-template-columns: repeat(60, minmax(0, 1fr));"
          >
            {#each row as cell (cell.id)}
              {@const isSelected = !cell.isDecorative && !cell.isShift && selectedCellId === cell.id}
              {@const matchesFilter = isCellMatchingFilter(cell)}
              <button
                type="button"
                data-cell-id={cell.id}
                style="contain: layout style; grid-column: span {cell.span};"
                disabled={cell.isDecorative}
                tabindex={cell.isDecorative ? -1 : 0}
                aria-pressed={cell.isShift ? shiftActive : isSelected}
                class={[
                  'relative h-12 sm:h-[52px] py-1 px-1 rounded-lg flex flex-col items-center justify-center motion-safe:transition-[transform,opacity,background-color] duration-100 select-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tt-primary',
                  cell.isDecorative
                    ? 'cursor-default opacity-60 pointer-events-none bg-tt-surface dark:bg-tt-surface-3 text-tt-text-secondary shadow-[0_2.5px_0_0_var(--tt-meter-idle-shadow)]'
                    : cell.isShift && shiftActive
                      ? 'cursor-pointer translate-y-[1px] ring-2 ring-tt-primary bg-tt-primary text-white font-bold z-10'
                      : isSelected
                        ? `cursor-pointer translate-y-[1px] ring-2 ring-tt-primary z-10 ${cell.style.bg} ${cell.style.text}`
                        : `cursor-pointer hover:-translate-y-0.5 active:translate-y-[2px] ${cell.style.bg} ${cell.style.text} ${cell.style.shadow}`,
                  hasActiveFilter && !cell.isDecorative && !cell.isShift
                    ? matchesFilter
                      ? 'ring-2 ring-tt-primary/80 opacity-100'
                      : 'opacity-35'
                    : '',
                ].filter(Boolean).join(' ')}
              >
                {#if cell.sub && !shiftActive}
                  <span class="pointer-events-none absolute top-1 left-1.5 text-3xs font-mono leading-none opacity-75">
                    {cell.sub}
                  </span>
                {/if}

                <span
                  class={[
                    'pointer-events-none leading-none',
                    cell.isModifier || cell.isDecorative
                      ? 'text-xs font-semibold tracking-tight'
                      : cell.isSpace
                        ? 'text-xs font-medium tracking-widest uppercase'
                        : 'text-sm font-bold font-mono',
                  ].join(' ')}
                >
                  {cell.isSpace ? t('analytics.spaceKey') : cell.displayLabel}
                </span>

                {#if !cell.isDecorative && !cell.isModifier && !cell.isSpace}
                  <span class="pointer-events-none text-3xs font-mono tabular-nums leading-none mt-1.5 opacity-90">
                    {cell.badgeText}
                  </span>
                {:else if cell.isSpace && cell.hasData}
                  <span class="pointer-events-none text-3xs font-mono tabular-nums leading-none mt-1 opacity-90">
                    {cell.badgeText}
                  </span>
                {/if}
              </button>
            {/each}
          </div>
        {/each}
      </div>
    </div>

    <!-- On-Demand Rich Key Telemetry Inspector + Curriculum Bridge -->
    {#if selectedCell}
      {@const keyName = selectedCell.activeChar === ' ' ? t('analytics.spaceKey') : selectedCell.activeChar}
      <div class="p-4 sm:p-5 rounded-2xl bg-tt-surface-2 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="w-12 h-12 shrink-0 rounded-xl bg-tt-surface dark:bg-tt-surface-3 shadow-[0_3px_0_0_var(--tt-meter-idle-shadow)] flex items-center justify-center text-lg sm:text-xl font-bold font-mono text-tt-primary select-none ring-1 ring-tt-primary/35">
            {selectedCell.activeChar === ' ' ? t('analytics.spaceShort') : selectedCell.activeChar}
          </div>

          <div class="flex flex-col gap-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-bold text-sm text-tt-text">
                {t('analytics.keyPerformance', { key: keyName })}
              </span>
              <AppBadge variant={resolveTierBadgeVariant(selectedRecord?.tier)} size="sm">
                {t(`learning.mastery.tiers.${selectedRecord?.tier ?? 'untested'}`)}
              </AppBadge>
            </div>
            <div class="text-xs text-tt-text-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {#if selectedCell.fingerGroup}
                <span>{t(`learning.typingMeter.fingerFull.${selectedCell.fingerGroup}`)}</span>
              {/if}
              {#if selectedCell.rowZone && selectedCell.rowZone !== 'space'}
                <span aria-hidden="true">·</span>
                <span>{t(`learning.typingMeter.rowZones.${selectedCell.rowZone}`)}</span>
              {/if}
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-5 sm:gap-6">
          <div class="text-left sm:text-right">
            <div class="text-2xs text-tt-text-secondary uppercase tracking-wider font-semibold">
              {t('learning.typingMeter.inspector.masteryScore')}
            </div>
            <div class="text-base font-bold font-mono tabular-nums text-tt-text">
              {selectedRecord ? Math.round(selectedRecord.masteryScore) : '—'}
            </div>
          </div>

          <div class="text-left sm:text-right">
            <div class="text-2xs text-tt-text-secondary uppercase tracking-wider font-semibold">
              {t('learning.arena.accuracyLabel')}
            </div>
            <div class="text-base font-bold font-mono tabular-nums text-tt-text">
              {selectedRecord ? `${selectedRecord.accuracyPct}%` : '—'}
              {#if selectedRecord}
                <span class="text-xs font-normal text-tt-text-secondary">
                  ({selectedRecord.correctAttempts}/{selectedRecord.totalAttempts})
                </span>
              {/if}
            </div>
          </div>

          <div class="text-left sm:text-right">
            <div class="text-2xs text-tt-text-secondary uppercase tracking-wider font-semibold">
              {t('learning.typingMeter.inspector.latency')}
            </div>
            <div class="text-base font-bold font-mono tabular-nums text-tt-text">
              {selectedRecord ? `${selectedRecord.avgLatencyMs}ms` : '—'}
              {#if selectedRecord?.effectiveWpm !== null && selectedRecord?.effectiveWpm !== undefined}
                <span class="text-xs font-normal text-tt-text-secondary">
                  ({convertLearningSpeed(selectedRecord.effectiveWpm, speedUnit)} {unitLabel})
                </span>
              {/if}
            </div>
          </div>

          {#if selectedBridge}
            <AppButton
              variant={selectedBridge.isUnlocked ? 'primary' : 'tonal'}
              size="medium"
              inline={true}
              class="min-h-[44px] whitespace-nowrap"
              onclick={() => {
                if (selectedBridge.isUnlocked) {
                  onopenlesson(selectedBridge.level);
                } else {
                  oninspectchapter(selectedBridge.chapterId);
                }
              }}
            >
              {#if selectedBridge.isUnlocked}
                <Play class="w-3.5 h-3.5" weight="fill" aria-hidden="true" />
                <span>
                  {t('learning.typingMeter.practiceLesson', {
                    lesson: t(selectedBridge.level.titleKey),
                  })}
                </span>
              {:else}
                <span>
                  {t('learning.typingMeter.viewInChapter', {
                    chapter: selectedBridge.chapterOrder,
                  })}
                </span>
                <ArrowRight class="w-3.5 h-3.5" aria-hidden="true" />
              {/if}
            </AppButton>
          {/if}

          <button
            type="button"
            class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tt-primary"
            onclick={() => (selectedCellId = null)}
            aria-label={t('common.close')}
          >
            <X class="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    {/if}
  </div>
</AppCard>
