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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { AppBadge } from '#lib/shared/ui/index.js';
  import { observeViewport } from '#lib/shared/actions/viewport-observer.js';
  import { formatShortCalendarDate } from '#lib/shared/utils/date-format.js';
  import type { AchievementItem } from '../stores/achievement.store.svelte';
  import { buildTrophyCardViewModel } from '../logic/trophy-card-presenter';
  import TrophyIcon from './TrophyIcon.svelte';
  import {
    PushPin,
    ListNumbers,
    Flame,
    Crown,
    ShieldCheck,
  } from 'phosphor-svelte';

  interface Props {
    item: AchievementItem;
    isPinned?: boolean;
    onPin?: (item: AchievementItem) => void;
    onViewLadder?: (item: AchievementItem) => void;
  }

  let { item, isPinned = false, onPin, onViewLadder }: Props = $props();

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
  class="trophy-card-root relative rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 [contain:layout_style_paint] [content-visibility:auto] [contain-intrinsic-size:auto_228px] transition-[border-color,background-color,transform] duration-150 border {vm.isUnlocked
    ? 'bg-tt-surface-elevated hover:border-tt-primary/60 hover:-translate-y-0.5 shadow-xs'
    : 'bg-tt-surface-2/45 border-tt-separator/35 hover:border-tt-separator/70'}"
  style={vm.isUnlocked
    ? `border-color: ${badgeAccentColor}3d;`
    : undefined}
>
  <!-- Header: Viewport-Lazy Vector Emblem + Status Pill + Actions -->
  <div class="flex items-start justify-between gap-3">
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
        class="w-16 h-16 rounded-2xl bg-tt-surface-2/40 border border-tt-separator/20 shrink-0"
        aria-hidden="true"
      ></div>
    {/if}

    <div class="flex items-center gap-1.5 flex-wrap justify-end">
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

      {#if !vm.isAdvancement && onViewLadder}
        <button
          type="button"
          title={t('achievements.viewLadder')}
          aria-label={t('achievements.viewLadder')}
          onclick={() => onViewLadder(item)}
          class="p-1.5 rounded-lg border bg-tt-surface-2 text-tt-text-secondary hover:text-tt-text border-tt-separator/50 transition-colors cursor-pointer"
        >
          <ListNumbers class="w-3.5 h-3.5" />
        </button>
      {/if}

      {#if vm.isUnlocked && onPin}
        <button
          type="button"
          title={isPinned ? t('achievements.unpinFromShowcase') : t('achievements.pinToShowcase')}
          aria-label={isPinned ? t('achievements.unpinFromShowcase') : t('achievements.pinToShowcase')}
          onclick={() => onPin(item)}
          class="p-1.5 rounded-lg border transition-colors cursor-pointer {isPinned
            ? 'bg-tt-primary text-white border-tt-primary shadow-xs'
            : 'bg-tt-surface-2 text-tt-text-secondary hover:text-tt-text border-tt-separator/50'}"
        >
          <PushPin class="w-3.5 h-3.5 {isPinned ? 'fill-current' : ''}" />
        </button>
      {/if}
    </div>
  </div>

  <!-- Body: Title, Clear Description & Explicit Rules Metadata -->
  <div class="space-y-2.5 flex-1">
    <div class="space-y-1">
      <div class="flex items-center justify-between gap-2">
        <h3 class="font-bold text-sm text-tt-text leading-snug">
          {vm.title}
        </h3>
        {#if !vm.isAdvancement && vm.nextTierLabel}
          <span class="shrink-0 text-3xs font-mono font-semibold text-tt-text-secondary">
            → {vm.nextTierLabel}
          </span>
        {/if}
      </div>
      <p class="text-xs text-tt-text-secondary leading-relaxed">
        {vm.description}
      </p>
    </div>

    <!-- Explicit Mission Requirements Matrix: Difficulty + Modes + Constraints -->
    <div class="rounded-xl bg-tt-surface-2/40 dark:bg-tt-surface/65 border border-tt-separator/35 p-2.5 space-y-2">
      <!-- Difficulty Requirement Section -->
      <div class="space-y-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-3xs font-bold text-tt-text-secondary uppercase tracking-wider leading-none">
            {t('achievements.eligibleDifficulties')}
          </span>
          <span
            class="text-3xs font-semibold leading-none {vm.difficultyScopeKind === 'master_only'
              ? 'text-tt-diff-master-fg'
              : vm.difficultyScopeKind === 'expert_only' || vm.difficultyScopeKind === 'hardcore'
                ? 'text-tt-diff-expert-fg'
                : 'text-tt-text-secondary'}"
          >
            {vm.difficultyScopeLabel}
          </span>
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          {#each vm.difficultyItems as diff (diff.key)}
            <span
              class="inline-flex items-center gap-1 h-[22px] text-3xs font-bold px-2 rounded-md border leading-none {diff.badgeClasses}"
            >
              {#if diff.key === 'normal'}
                <ShieldCheck class="w-3 h-3 shrink-0" />
              {:else if diff.key === 'expert'}
                <Flame class="w-3 h-3 shrink-0" />
              {:else}
                <Crown class="w-3 h-3 shrink-0" />
              {/if}
              {diff.label}
            </span>
          {/each}
        </div>
      </div>

      <!-- Eligible Modes Section -->
      <div class="space-y-1 pt-1.5 border-t border-tt-separator/25">
        <span class="block text-3xs font-bold text-tt-text-secondary uppercase tracking-wider leading-none">
          {t('achievements.eligibleModes')}
        </span>
        <div class="flex items-center gap-1 flex-wrap">
          {#each vm.modeItems as mode (mode.key)}
            <span
              class="inline-flex items-center h-[21px] text-3xs font-medium px-2 rounded-md bg-tt-surface-elevated/90 dark:bg-tt-surface-2/80 text-tt-text/90 border border-tt-separator/40 leading-none"
            >
              {mode.label}
            </span>
          {/each}
        </div>
      </div>

      <!-- Session Constraints Section (Duration, Accuracy, Punctuation, Numbers, Zero Backspace) -->
      {#if vm.constraintBadges.length > 0}
        <div class="space-y-1 pt-1.5 border-t border-tt-separator/25">
          <span class="block text-3xs font-bold text-tt-text-secondary uppercase tracking-wider leading-none">
            {t('achievements.requirementsLabel')}
          </span>
          <div class="flex items-center gap-1 flex-wrap">
            {#each vm.constraintBadges as badge (badge.key)}
              <span
                class="inline-flex items-center h-[21px] text-3xs font-mono font-semibold px-2 rounded-md bg-tt-surface-elevated/90 dark:bg-tt-surface-2/80 text-tt-text border border-tt-separator/45 leading-none"
              >
                {badge.label}
              </span>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  </div>

  <!-- Footer: Accurate Progress Bar or Unlock Timestamp -->
  <div class="space-y-1.5 pt-2 border-t border-tt-separator/30">
    <div class="flex items-center justify-between text-2xs font-mono text-tt-text-secondary">
      {#if vm.progress.isMaxTier}
        <span class="text-tt-success font-semibold">
          {vm.isAdvancement ? t('achievements.unlocked') : t('achievements.maxTierReached')}
        </span>
        <span>{formatShortCalendarDate(item.progress.unlocked_at)}</span>
      {:else}
        <span>
          {t('achievements.progress', {
            current: `${vm.progress.currentFormatted}${vm.progress.unitSuffix}`,
            target: `${vm.progress.targetFormatted}${vm.progress.unitSuffix}`,
          })}
        </span>
        <span>{vm.progress.percent}%</span>
      {/if}
    </div>

    <!-- GPU-only scaleX Progress Track -->
    <div class="w-full h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
      <div
        class="w-full h-full rounded-full origin-left transition-transform duration-300 {vm.progress.isMaxTier
          ? 'bg-tt-success'
          : vm.isUnlocked
            ? 'bg-tt-primary'
            : vm.progress.ratio > 0
              ? 'bg-tt-primary/75'
              : 'bg-tt-text-secondary/35'}"
        style="transform: scaleX({vm.progress.ratio});"
      ></div>
    </div>
  </div>
</article>
