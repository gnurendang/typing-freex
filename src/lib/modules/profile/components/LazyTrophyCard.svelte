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
  import { observeViewport } from '#lib/shared/actions/viewport-observer.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    getDifficultyScopeKind,
    getMissionEligibleDifficulties,
  } from '@/core/achievements';
  import type { AchievementItem } from '../stores/achievement.store.svelte';
  import TrophyIcon from './TrophyIcon.svelte';
  import { getDifficultyBadgeClasses } from '../logic/trophy-card-presenter';
  import { PushPin, Flame, Crown, ShieldCheck } from 'phosphor-svelte';

  interface Props {
    item: AchievementItem;
    isPinned: boolean;
    tierMeta: {
      accentColor: string;
      fillColor: string;
      name: string;
    };
    tierDisplay: {
      title: string;
      badge: string;
    };
    title: string;
    onPin: (item: AchievementItem) => void;
  }

  let { item, isPinned, tierMeta, tierDisplay, title, onPin }: Props = $props();

  const { t } = useI18n();

  const diffScope = $derived(
    getDifficultyScopeKind(getMissionEligibleDifficulties(item.definition)),
  );

  let cardEl = $state<HTMLDivElement | null>(null);
  let isVisible = $state(false);

  $effect(() => {
    if (!cardEl || isVisible) return;
    const cleanup = observeViewport(cardEl, (visible) => {
      if (visible) {
        isVisible = true;
      }
    });
    return cleanup;
  });
</script>

<div
  bind:this={cardEl}
  class="trophy-card-root group relative p-4 rounded-2xl bg-tt-surface-elevated border transition-[border-color,transform,opacity] duration-200 flex flex-col items-center justify-between text-center min-h-[168px] cursor-default [contain:layout_style_paint] [content-visibility:auto] [contain-intrinsic-size:auto_176px] {item.isUnlocked
    ? 'hover:border-tt-primary/60 hover:-translate-y-0.5 shadow-xs'
    : 'opacity-75 hover:opacity-100 hover:border-tt-separator/80'}"
  style="border-color: {item.isUnlocked
    ? tierMeta.accentColor + '38'
    : 'var(--color-tt-separator)'};"
>
  <!-- Exclusive Difficulty Pill (Top-Left) -->
  {#if diffScope === 'normal_only' || diffScope === 'expert_only' || diffScope === 'master_only' || diffScope === 'hardcore'}
    <span
      class="absolute top-2.5 left-2.5 inline-flex items-center gap-1 text-3xs font-bold px-2 py-0.5 rounded-md border leading-tight {diffScope === 'master_only'
        ? getDifficultyBadgeClasses('master')
        : diffScope === 'normal_only'
          ? getDifficultyBadgeClasses('normal')
          : getDifficultyBadgeClasses('expert')}"
    >
      {#if diffScope === 'master_only'}
        <Crown class="w-2.5 h-2.5 shrink-0" />
        {t('arena.diffMaster')}
      {:else if diffScope === 'expert_only'}
        <Flame class="w-2.5 h-2.5 shrink-0" />
        {t('arena.diffExpert')}
      {:else if diffScope === 'normal_only'}
        <ShieldCheck class="w-2.5 h-2.5 shrink-0" />
        {t('arena.diffNormal')}
      {:else}
        <Flame class="w-2.5 h-2.5 shrink-0" />
        {t('achievements.difficultyHardcore')}
      {/if}
    </span>
  {/if}

  <!-- Pin Button (Top-Right, only if unlocked) -->
  {#if item.isUnlocked}
    <button
      type="button"
      onclick={(e) => {
        e.stopPropagation();
        onPin(item);
      }}
      class="absolute top-2.5 right-2.5 p-1.5 rounded-lg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer z-10 {isPinned
        ? 'bg-tt-primary/20 text-tt-primary !opacity-100'
        : 'bg-tt-surface-2 text-tt-text-secondary hover:text-tt-text'}"
      title={isPinned
        ? t('achievements.unpinFromShowcase')
        : t('achievements.pinToShowcase')}
      aria-label={isPinned
        ? t('achievements.unpinFromShowcase')
        : t('achievements.pinToShowcase')}
    >
      <PushPin class="w-3.5 h-3.5 {isPinned ? 'fill-current' : ''}" />
    </button>
  {/if}

  <!-- Trophy Icon: Rendered strictly when in/near viewport -->
  <div class="flex-1 flex items-center justify-center pt-4 min-h-[68px]">
    {#if isVisible}
      <TrophyIcon
        uniqueId={item.definition.id}
        icon={item.definition.icon}
        tier={item.definition.category === 'advancement'
          ? (item.definition.tiers[0]?.tier ?? 1)
          : item.currentTier}
        shape={item.definition.trophyShape}
        advancementShape={item.definition.advancementShape}
        category={item.definition.category}
        unlocked={item.isUnlocked}
        size="lg"
      />
    {:else}
      <div
        class="w-16 h-16 rounded-2xl bg-tt-surface-2/30 border border-tt-separator/20 shrink-0"
        aria-hidden="true"
      ></div>
    {/if}
  </div>

  <!-- Trophy Info -->
  <div class="w-full mt-2 space-y-1">
    <span
      class="block text-xs sm:text-sm font-bold text-tt-text line-clamp-2 group-hover:text-tt-primary transition-colors leading-tight px-1"
      {title}
    >
      {title}
    </span>

    <div class="flex items-center justify-center">
      {#if item.isUnlocked}
        <span
          class="text-3xs uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full"
          style="background-color: {tierMeta.accentColor}1c; color: {tierMeta.accentColor};"
        >
          {tierDisplay.badge}
        </span>
      {:else}
        <span class="text-3xs uppercase tracking-wider font-semibold text-tt-text-secondary/75">
          {t('achievements.locked')}
        </span>
      {/if}
    </div>
  </div>
</div>
