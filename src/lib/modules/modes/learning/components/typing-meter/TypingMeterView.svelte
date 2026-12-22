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
  import type { LearningKeyMasteryDto } from '@/core/ipc/contracts';
  import type { SpeedUnit } from '@/core/typing-engine';
  import {
    buildCurriculumKeyBridgeMap,
    buildTypingMeterSnapshot,
    type FingerGroupId,
    type KeyboardRowZone,
    type LearningChapterDef,
    type LearningLevelDef,
    type TypingMeterLens,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import TypingMeterOverviewBar from './TypingMeterOverviewBar.svelte';
  import TypingMeterFingerChart from './TypingMeterFingerChart.svelte';
  import TypingMeterRowZones from './TypingMeterRowZones.svelte';
  import TypingMeterKeyboard from './TypingMeterKeyboard.svelte';

  interface Props {
    keyMasteryByChar: Readonly<Record<string, LearningKeyMasteryDto>>;
    chapters: readonly LearningChapterDef[];
    levelUnlockMap: Readonly<Record<string, boolean>>;
    freeExploreEnabled: boolean;
    speedUnit: SpeedUnit;
    onopenlesson: (level: LearningLevelDef) => void;
    oninspectchapter: (chapterId: string) => void;
  }

  let {
    keyMasteryByChar,
    chapters,
    levelUnlockMap,
    freeExploreEnabled,
    speedUnit,
    onopenlesson,
    oninspectchapter,
  }: Props = $props();

  const { t } = useI18n();

  let activeLens = $state<TypingMeterLens>('mastery');
  let selectedFingerGroup = $state<FingerGroupId | null>(null);
  let selectedRowZone = $state<KeyboardRowZone | null>(null);

  const snapshot = $derived.by(() => buildTypingMeterSnapshot(keyMasteryByChar));

  const bridgeMap = $derived.by(() =>
    buildCurriculumKeyBridgeMap(chapters, levelUnlockMap, freeExploreEnabled),
  );

  function handleSelectFinger(fingerGroup: FingerGroupId) {
    selectedRowZone = null;
    selectedFingerGroup = selectedFingerGroup === fingerGroup ? null : fingerGroup;
  }

  function handleSelectRow(zone: KeyboardRowZone) {
    selectedFingerGroup = null;
    selectedRowZone = selectedRowZone === zone ? null : zone;
  }

  function handleClearFilter() {
    selectedFingerGroup = null;
    selectedRowZone = null;
  }
</script>

<div class="flex flex-col gap-5 [contain:layout_style]">
  <header class="flex flex-col gap-1">
    <h1 class="text-xl sm:text-2xl font-bold text-tt-text tracking-tight">
      {t('learning.typingMeter.pageTitle')}
    </h1>
    <p class="text-sm text-tt-text-secondary leading-relaxed max-w-[65ch]">
      {t('learning.typingMeter.pageSubtitle')}
    </p>
  </header>

  {#if snapshot.overview.testedCount === 0}
    <div
      role="status"
      class="rounded-xl bg-tt-surface border border-tt-separator/45 border-l-[3px] border-l-tt-primary px-4 py-3.5 flex flex-col gap-1"
    >
      <span class="text-sm font-bold text-tt-text">
        {t('learning.typingMeter.emptyStateTitle')}
      </span>
      <p class="text-[0.8125rem] text-tt-text-secondary leading-relaxed max-w-[65ch]">
        {t('learning.typingMeter.emptyStateDesc')}
      </p>
    </div>
  {/if}

  <TypingMeterOverviewBar overview={snapshot.overview} {speedUnit} />

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
    <div class="lg:col-span-7">
      <TypingMeterFingerChart
        fingers={snapshot.fingers}
        handBalance={snapshot.overview.handBalance}
        {selectedFingerGroup}
        onselectfinger={handleSelectFinger}
      />
    </div>
    <div class="lg:col-span-5">
      <TypingMeterRowZones
        rowZones={snapshot.rowZones}
        {selectedRowZone}
        {speedUnit}
        onselectrow={handleSelectRow}
      />
    </div>
  </div>

  <TypingMeterKeyboard
    recordsByChar={snapshot.recordsByChar}
    {bridgeMap}
    {activeLens}
    {selectedFingerGroup}
    {selectedRowZone}
    {speedUnit}
    onchangelens={(lens) => (activeLens = lens)}
    onclearfilter={handleClearFilter}
    {onopenlesson}
    {oninspectchapter}
  />
</div>
