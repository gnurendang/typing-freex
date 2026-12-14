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
   * Pure presentation card consuming projected props, standardized `<AppBadge>`,
   * zero-layout-shift corner `<TrophyPinButton>`, and viewport-lazy emblem mounting.
   */
  import { observeViewport } from '#lib/shared/actions/viewport-observer.js';
  import { AppBadge } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { AchievementItem, GalleryDifficultyTag } from '../types/profile-ui.types';
  import TrophyIcon from './TrophyIcon.svelte';
  import TrophyPinButton from './TrophyPinButton.svelte';
  import { Crown, Flame, ShieldCheck } from 'phosphor-svelte';

  interface Props {
    item: AchievementItem;
    isPinned: boolean;
    pinnedSlot?: number | null;
    difficultyTag?: GalleryDifficultyTag | null;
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

  let {
    item,
    isPinned,
    pinnedSlot = null,
    difficultyTag = null,
    tierMeta,
    tierDisplay,
    title,
    onPin,
  }: Props = $props();

  const { t } = useI18n();

  let cardEl = $state<HTMLDivElement | null>(null);
  let isVisible = $state(false);

  $effect(() => {
    if (!cardEl || isVisible) return;
    return observeViewport(cardEl, (visible) => {
      if (visible) {
        isVisible = true;
      }
    });
  });
</script>

<div
  bind:this={cardEl}
  class="trophy-card-root group relative p-4 rounded-2xl border motion-safe:transition-[border-color,transform,opacity] duration-150 flex flex-col items-center justify-between text-center min-h-[208px] cursor-default [contain:layout_style_paint] [content-visibility:auto] [contain-intrinsic-size:auto_208px] {item.isUnlocked
    ? 'bg-tt-surface border-tt-separator/55 hover:border-tt-primary/60 motion-safe:hover:-translate-y-0.5'
    : 'bg-tt-surface/65 border-tt-separator/35 opacity-80 hover:opacity-100 hover:border-tt-separator/70'}"
>
  <!-- Corner-Anchored Clean Pin Toggle (Zero Layout/Size Impact) -->
  {#if item.isUnlocked}
    <TrophyPinButton
      {isPinned}
      {pinnedSlot}
      class="absolute top-1.5 right-1.5 z-10"
      onclick={(e) => {
        e.stopPropagation();
        onPin(item);
      }}
    />
  {/if}

  <!-- Top Left Difficulty Tag (Fixed Height Row with Right Clearance) -->
  <div class="w-full flex items-center justify-start min-h-[24px] pr-9">
    {#if difficultyTag}
      <span
        class="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-md leading-tight {difficultyTag.badgeClasses}"
      >
        {#if difficultyTag.key === 'master'}
          <Crown class="w-3 h-3 shrink-0" aria-hidden="true" />
        {:else if difficultyTag.key === 'normal'}
          <ShieldCheck class="w-3 h-3 shrink-0" aria-hidden="true" />
        {:else}
          <Flame class="w-3 h-3 shrink-0" aria-hidden="true" />
        {/if}
        {t(difficultyTag.labelKey)}
      </span>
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
