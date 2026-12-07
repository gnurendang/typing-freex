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
   * Gallery Exhibition Card (Stage 4 UNIX Pipeline)
   * Pure presentation card using standardized `<AppBadge>`, WCAG 2.2 AA difficulty tokens,
   * viewport-lazy vector emblem mounting, and zero ad-hoc translucent pills.
   */
  import { observeViewport } from '#lib/shared/actions/viewport-observer.js';
  import { AppBadge } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    getDifficultyScopeKind,
    getMissionEligibleDifficulties,
  } from '@/core/achievements';
  import type { AchievementItem } from '../types/profile-ui.types';
  import TrophyIcon from './TrophyIcon.svelte';
  import { getDifficultyBadgeClasses } from '../logic/trophy-card-presenter';
  import { Crown, Flame, PushPin, ShieldCheck } from 'phosphor-svelte';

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
  class="trophy-card-root group relative p-4 rounded-2xl border motion-safe:transition-[border-color,transform,opacity] duration-150 flex flex-col items-center justify-between text-center min-h-[208px] cursor-default [contain:layout_style_paint] [content-visibility:auto] [contain-intrinsic-size:auto_208px] {item.isUnlocked
    ? 'bg-tt-surface border-tt-separator/55 hover:border-tt-primary/60 motion-safe:hover:-translate-y-0.5'
    : 'bg-tt-surface/65 border-tt-separator/35 opacity-80 hover:opacity-100 hover:border-tt-separator/70'}"
>
  <!-- Top Bar: Optional Exclusive Difficulty Tag + Accessible Pin Action -->
  <div class="w-full flex items-center justify-between gap-1.5 min-h-[40px]">
    <div class="min-w-0 flex items-center">
      {#if diffScope === 'normal_only' || diffScope === 'expert_only' || diffScope === 'master_only' || diffScope === 'hardcore'}
        <span
          class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md leading-tight {diffScope === 'master_only'
            ? getDifficultyBadgeClasses('master')
            : diffScope === 'normal_only'
              ? getDifficultyBadgeClasses('normal')
              : getDifficultyBadgeClasses('expert')}"
        >
          {#if diffScope === 'master_only'}
            <Crown class="w-3 h-3 shrink-0" aria-hidden="true" />
            {t('arena.diffMaster')}
          {:else if diffScope === 'expert_only'}
            <Flame class="w-3 h-3 shrink-0" aria-hidden="true" />
            {t('arena.diffExpert')}
          {:else if diffScope === 'normal_only'}
            <ShieldCheck class="w-3 h-3 shrink-0" aria-hidden="true" />
            {t('arena.diffNormal')}
          {:else}
            <Flame class="w-3 h-3 shrink-0" aria-hidden="true" />
            {t('achievements.difficultyHardcore')}
          {/if}
        </span>
      {/if}
    </div>

    {#if item.isUnlocked}
      <button
        type="button"
        onclick={(e) => {
          e.stopPropagation();
          onPin(item);
        }}
        aria-pressed={isPinned}
        class="shrink-0 min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center motion-safe:transition-colors duration-150 cursor-pointer {isPinned
          ? 'bg-tt-primary text-white'
          : 'bg-tt-surface-2 text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3'}"
        title={isPinned
          ? t('achievements.unpinFromShowcase')
          : t('achievements.pinToShowcase')}
        aria-label={isPinned
          ? t('achievements.unpinFromShowcase')
          : t('achievements.pinToShowcase')}
      >
        <PushPin class="w-4 h-4 {isPinned ? 'fill-current' : ''}" aria-hidden="true" />
      </button>
    {/if}
  </div>

  <!-- Trophy Icon: Rendered strictly when in/near viewport -->
  <div class="flex items-center justify-center py-2 min-h-[72px]">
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
        class="w-16 h-16 rounded-2xl bg-tt-surface-2/60 shrink-0"
        aria-hidden="true"
      ></div>
    {/if}
  </div>

  <!-- Trophy Info (Balanced 2-line title slot so badges align cleanly across row) -->
  <div class="w-full mt-1 flex flex-col items-center gap-2">
    <div class="min-h-[2.625rem] flex items-center justify-center w-full px-1">
      <span
        class="block text-[0.8125rem] sm:text-sm font-bold text-tt-text line-clamp-2 group-hover:text-tt-primary motion-safe:transition-colors duration-150 leading-snug"
        {title}
      >
        {title}
      </span>
    </div>

    {#if item.isUnlocked}
      <AppBadge
        variant="custom"
        size="md"
        accentColor={tierMeta.accentColor}
        fillColor={tierMeta.fillColor}
      >
        {tierDisplay.badge}
      </AppBadge>
    {:else}
      <AppBadge variant="muted" size="md">
        {t('achievements.locked')}
      </AppBadge>
    {/if}
  </div>
</div>
