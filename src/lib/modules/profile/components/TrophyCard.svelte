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
   * Trophy Mission Card (Stage 4 UNIX Pipeline)
   * Pure presentation component consuming `buildTrophyCardViewModel()`.
   * Flat Layer 2 surface with hairline-divided Difficulty / Modes / Rules rows,
   * >= 44px touch targets, GPU scaleX progress bar, zero nested card cages or micro-pills.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { AppBadge } from '#lib/shared/ui/index.js';
  import { observeViewport } from '#lib/shared/actions/viewport-observer.js';
  import { formatShortCalendarDate } from '#lib/shared/utils/date-format.js';
  import type { AchievementItem } from '../types/profile-ui.types';
  import { buildTrophyCardViewModel } from '../logic/trophy-card-presenter';
  import TrophyIcon from './TrophyIcon.svelte';
  import TrophyPinButton from './TrophyPinButton.svelte';
  import TrophyRequirementsList from './TrophyRequirementsList.svelte';
  import { ListNumbers } from 'phosphor-svelte';

  interface Props {
    item: AchievementItem;
    isPinned?: boolean;
    pinnedSlot?: number | null;
    onPin?: (item: AchievementItem) => void;
    onViewLadder?: (item: AchievementItem) => void;
  }

  let { item, isPinned = false, pinnedSlot = null, onPin, onViewLadder }: Props = $props();

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const speedUnit = $derived(settingsStore.speedUnit);

  const vm = $derived(buildTrophyCardViewModel(item, speedUnit, t));
  const badgeFillColor = $derived(
    vm.isAdvancement && vm.rankMeta ? vm.rankMeta.fillColor : vm.tierMeta.fillColor,
  );
  const badgeAccentColor = $derived(
    vm.isAdvancement && vm.rankMeta ? vm.rankMeta.accentColor : vm.tierMeta.accentColor,
  );

  let cardEl = $state<HTMLElement | null>(null);
  let isIconVisible = $state(false);

  $effect(() => {
    if (!cardEl || isIconVisible) return;
    return observeViewport(cardEl, (visible) => {
      if (visible) {
        isIconVisible = true;
      }
    });
  });
</script>

<article
  bind:this={cardEl}
  class="trophy-card-root relative rounded-2xl p-5 flex flex-col justify-between gap-4 [contain:layout_style_paint] [content-visibility:auto] [contain-intrinsic-size:auto_320px] motion-safe:transition-[border-color,transform] duration-150 border {vm.isUnlocked
    ? 'bg-tt-surface border-tt-separator/55 hover:border-tt-primary/60 motion-safe:hover:-translate-y-0.5'
    : 'bg-tt-surface/65 border-tt-separator/35 hover:border-tt-separator/65'}"
>
  <!-- Header: Viewport-Lazy Vector Emblem + Status Badge + Fixed Ghost Actions -->
  <div class="flex items-start justify-between gap-2 min-h-[64px]">
    <div class="flex items-center gap-3 min-w-0 flex-1">
      {#if isIconVisible}
        <TrophyIcon
          uniqueId={item.definition.id}
          icon={item.definition.icon}
          tier={vm.isAdvancement ? (item.definition.tiers[0]?.tier ?? 1) : vm.currentTier}
          shape={item.definition.trophyShape}
          advancementShape={item.definition.advancementShape}
          category={item.definition.category}
          unlocked={vm.isUnlocked}
          size="lg"
        />
      {:else}
        <div
          class="w-16 h-16 rounded-2xl bg-tt-surface-2/60 shrink-0"
          aria-hidden="true"
        ></div>
      {/if}

      <div class="min-w-0 flex items-center">
        {#if vm.isUnlocked}
          <AppBadge
            variant="custom"
            size="md"
            accentColor={badgeAccentColor}
            fillColor={badgeFillColor}
          >
            {vm.badgeText}
          </AppBadge>
        {:else}
          <AppBadge variant="muted" size="md">
            {vm.isAdvancement ? vm.badgeText : t('achievements.tier.locked')}
          </AppBadge>
        {/if}
      </div>
    </div>

    <div class="flex items-center justify-end gap-0.5 shrink-0 -mr-2 -mt-2 self-start {!vm.isAdvancement ? 'min-w-[90px]' : 'min-w-[44px]'} min-h-[44px]">
      {#if !vm.isAdvancement && onViewLadder}
        <button
          type="button"
          title={t('achievements.viewLadder')}
          aria-label={t('achievements.viewLadder')}
          onclick={() => onViewLadder(item)}
          class="min-h-[44px] min-w-[44px] w-11 h-11 rounded-full bg-transparent hover:bg-tt-surface-2/75 text-tt-text-secondary hover:text-tt-text flex items-center justify-center motion-safe:transition-[color,background-color] duration-150 cursor-pointer"
        >
          <ListNumbers class="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      {/if}

      {#if vm.isUnlocked && onPin}
        <TrophyPinButton
          {isPinned}
          {pinnedSlot}
          onclick={() => onPin(item)}
        />
      {/if}
    </div>
  </div>

  <!-- Body: Title, Description & Flat Hairline Specification Rows -->
  <div class="flex flex-col gap-3 flex-1">
    <div class="flex flex-col gap-1">
      <h3 class="font-bold text-sm sm:text-[0.9375rem] text-tt-text leading-snug">
        {vm.title}
      </h3>
      {#if !vm.isAdvancement}
        <span class="min-h-[1.25rem] text-[0.8125rem] font-semibold tabular-nums text-tt-text-secondary">
          {#if vm.nextTierLabel}
            {t('achievements.nextTier')}: {vm.nextTierLabel}
          {/if}
        </span>
      {/if}
      <p class="text-[0.8125rem] text-tt-text-secondary leading-relaxed">
        {vm.description}
      </p>
    </div>

    <!-- Flat 1px Hairline-Divided Mission Requirements (Consistent Height Across Siblings) -->
    <div class="mt-auto">
      <TrophyRequirementsList
        difficultyItems={vm.difficultyItems}
        eligibleModesText={vm.eligibleModesText}
        constraintsText={vm.constraintsText}
        hasConstraints={vm.constraintBadges.length > 0}
        alwaysShowRulesRow={true}
      />
    </div>
  </div>

  <!-- Footer: Tabular Progress & GPU-Only scaleX Track -->
  <div class="flex flex-col gap-2 pt-3 border-t border-tt-separator/30">
    <div class="flex items-center justify-between gap-2 text-[0.8125rem] tabular-nums text-tt-text-secondary">
      {#if vm.progress.isMaxTier}
        <span class="text-tt-success font-semibold">
          {vm.isAdvancement ? t('achievements.unlocked') : t('achievements.maxTierReached')}
        </span>
        <span>{formatShortCalendarDate(vm.unlockedAt)}</span>
      {:else}
        <span class="font-medium">
          {t('achievements.progress', {
            current: `${vm.progress.currentFormatted}${vm.progress.unitSuffix}`,
            target: `${vm.progress.targetFormatted}${vm.progress.unitSuffix}`,
          })}
        </span>
        <span class="font-semibold">{vm.progress.percent}%</span>
      {/if}
    </div>

    <div class="w-full h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
      <div
        class="w-full h-full rounded-full origin-left motion-safe:transition-transform duration-200 {vm.progress.isMaxTier
          ? 'bg-tt-success'
          : vm.isUnlocked
            ? 'bg-tt-primary'
            : vm.progress.ratio > 0
              ? 'bg-tt-primary'
              : 'bg-tt-surface-3'}"
        style="transform: scaleX({vm.progress.ratio});"
      ></div>
    </div>
  </div>
</article>
