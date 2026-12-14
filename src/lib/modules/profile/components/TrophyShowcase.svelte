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
   * Trophy Showcase (Stage 5 UNIX Pipeline)
   * Centered 7-slot 1:1 display grid (Row 1: 3 slots, Row 2: 4 slots).
   * Consumes `buildShowcaseSlotCards()` for strict 1..7 normalization and
   * Grandmaster-safe title resolution. Zero ALL CAPS kickers, zero hex alpha borders.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type { ShowcaseSlotCardViewModel } from '../types/profile-ui.types';
  import {
    buildShowcaseSlotCards,
    SHOWCASE_SLOT_COUNT,
  } from '../logic/showcase-slot.logic';
  import TrophyIcon from './TrophyIcon.svelte';
  import ShowcasePickerDialog from './ShowcasePickerDialog.svelte';
  import { Plus } from 'phosphor-svelte';

  const { t } = useI18n();
  const achievementStore = useAchievementStore();

  let activePickerSlot = $state<number | null>(null);

  const slotCards = $derived(
    buildShowcaseSlotCards(achievementStore.showcaseSlots, achievementStore.items, t),
  );
  const occupiedCount = $derived(
    slotCards.filter((entry) => entry.occupant !== null).length,
  );

  function openPicker(slot: number) {
    activePickerSlot = slot;
  }

  function closePicker() {
    activePickerSlot = null;
  }
</script>

{#snippet slotCard(entry: ShowcaseSlotCardViewModel)}
  <div class="showcase-slot-item">
    {#if entry.occupant}
      {@const occ = entry.occupant}
      <button
        type="button"
        onclick={() => openPicker(entry.slot)}
        aria-label="{t('achievements.slotLabel', { slot: entry.slot })}: {occ.title} ({occ.badgeText})"
        class="showcase-card group relative rounded-2xl bg-tt-surface border border-tt-separator/50 hover:border-tt-primary motion-safe:transition-[border-color,background-color] duration-150 flex flex-col items-center justify-center p-2 sm:p-3.5 text-center cursor-pointer w-full h-full overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary"
      >
        <TrophyIcon
          uniqueId={`showcase-${entry.slot}-${occ.id}`}
          icon={occ.icon}
          tier={occ.activeTier}
          shape={occ.trophyShape}
          advancementShape={occ.advancementShape}
          category={occ.category}
          unlocked={true}
          size="md"
          class="w-9 h-9 sm:w-14 sm:h-14"
        />
        <span class="block text-[0.8125rem] font-semibold text-tt-text line-clamp-2 leading-tight group-hover:text-tt-primary motion-safe:transition-colors duration-150 max-w-full px-0.5">
          {occ.title}
        </span>
      </button>
    {:else}
      <button
        type="button"
        onclick={() => openPicker(entry.slot)}
        aria-label="{t('achievements.slotLabel', { slot: entry.slot })} · {t('achievements.showcaseEmpty')}"
        class="showcase-card rounded-2xl border border-dashed border-tt-separator/55 hover:border-tt-primary hover:bg-tt-surface-2/40 bg-tt-surface/60 motion-safe:transition-[border-color,background-color] duration-150 flex flex-col items-center justify-center gap-1 sm:gap-2 p-2 sm:p-3.5 text-tt-text-secondary hover:text-tt-text cursor-pointer w-full h-full overflow-hidden text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary"
      >
        <Plus class="w-5 h-5 shrink-0" aria-hidden="true" />
        <div class="flex flex-col items-center gap-0.5">
          <span class="text-[0.8125rem] font-semibold text-tt-text tabular-nums leading-tight">
            {t('achievements.slotLabel', { slot: entry.slot })}
          </span>
          <span class="hidden sm:block text-[0.8125rem] font-medium text-tt-text-secondary leading-tight">
            {t('achievements.showcaseEmpty')}
          </span>
        </div>
      </button>
    {/if}
  </div>
{/snippet}

<div class="flex flex-col gap-3">
  <div class="flex items-baseline justify-between gap-3 flex-wrap">
    <h2 class="text-base font-bold text-tt-text">{t('achievements.showcase')}</h2>
    <span class="text-[0.8125rem] text-tt-text-secondary font-medium tabular-nums">
      {t('achievements.showcaseHint')} · {occupiedCount} / {SHOWCASE_SLOT_COUNT}
    </span>
  </div>

  <!-- 7 Showcase Slots Grid (Row 1: 3 Centered Slots | Row 2: 4 Centered Slots — 1:1 Square) -->
  <div class="showcase-slots-container">
    <div class="showcase-row">
      {#each slotCards.slice(0, 3) as slotData (slotData.slot)}
        {@render slotCard(slotData)}
      {/each}
    </div>

    <div class="showcase-row">
      {#each slotCards.slice(3, 7) as slotData (slotData.slot)}
        {@render slotCard(slotData)}
      {/each}
    </div>
  </div>

  {#if activePickerSlot !== null}
    <ShowcasePickerDialog
      opened={true}
      slot={activePickerSlot}
      onclose={closePicker}
    />
  {/if}
</div>

<style>
  .showcase-slots-container {
    --showcase-gap: clamp(0.5rem, 1.5vw, 1rem);
    --showcase-card-size: min(10.25rem, calc((100% - 3 * var(--showcase-gap)) / 4));

    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--showcase-gap);
    width: 100%;
    margin-inline: auto;
    contain: layout style;
  }

  .showcase-row {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: var(--showcase-gap);
    width: 100%;
    max-width: 100%;
  }

  .showcase-slot-item {
    width: var(--showcase-card-size);
    height: var(--showcase-card-size);
    flex: 0 0 var(--showcase-card-size);
    aspect-ratio: 1 / 1;
    display: flex;
    box-sizing: border-box;
  }

  .showcase-card {
    aspect-ratio: 1 / 1;
    box-sizing: border-box;
    gap: 0.375rem;
  }
</style>
