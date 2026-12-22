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
   * Achievement & Advancement Toast Notification (Stage 4 UNIX Pipeline)
   * Solid Layer 3 surface (zero backdrop-blur, zero neon glow, zero hardcoded hex),
   * >= 13px sentence-case typography, >= 44px dismiss control, and GPU scaleX timer.
   */
  import { onDestroy } from 'svelte';
  import { fly } from 'svelte/transition';
  import { flip } from 'svelte/animate';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { formatMissionDescription } from '@/core/achievements/tier-system';
  import { ensureGamificationLocalesRegistered } from '../logic/gamification-locales';
  import TrophyIcon from './TrophyIcon.svelte';
  import { X } from 'phosphor-svelte';
  import type { UnlockedAchievement } from '@/core/achievements';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const speedUnit = $derived(settingsStore.speedUnit);
  const achievementStore = useAchievementStore();

  const MAX_VISIBLE = 3;
  const TOAST_DURATION_MS = 4500;
  let toastIdSeed = 0;

  interface ActiveToastEntry {
    id: string;
    item: UnlockedAchievement;
    timer: ReturnType<typeof setTimeout>;
    startTimer?: ReturnType<typeof setTimeout>;
    isStarted: boolean;
  }

  let activeToasts = $state<ActiveToastEntry[]>([]);

  function dismissToast(id: string) {
    const entry = activeToasts.find((entryItem) => entryItem.id === id);
    if (entry?.timer) {
      clearTimeout(entry.timer);
    }
    if (entry?.startTimer) {
      clearTimeout(entry.startTimer);
    }
    activeToasts = activeToasts.filter((entryItem) => entryItem.id !== id);
  }

  $effect(() => {
    if (activeToasts.length < MAX_VISIBLE && achievementStore.toastQueue.length > 0) {
      void ensureGamificationLocalesRegistered();
      const next = achievementStore.dequeueToast();
      if (next) {
        const id = `${next.achievementId}_${++toastIdSeed}`;
        const timer = setTimeout(() => {
          dismissToast(id);
        }, TOAST_DURATION_MS);

        const startTimer = setTimeout(() => {
          activeToasts = activeToasts.map((entryItem) =>
            entryItem.id === id ? { ...entryItem, isStarted: true } : entryItem,
          );
        }, 30);

        const newEntry: ActiveToastEntry = {
          id,
          item: next,
          timer,
          startTimer,
          isStarted: false,
        };

        activeToasts = [...activeToasts, newEntry];
      }
    }
  });

  onDestroy(() => {
    for (const toast of activeToasts) {
      if (toast.timer) clearTimeout(toast.timer);
      if (toast.startTimer) clearTimeout(toast.startTimer);
    }
  });
</script>

<div
  role="region"
  aria-label={t('achievements.notificationsAriaLabel')}
  class="fixed top-16 sm:top-20 inset-x-4 sm:inset-x-auto sm:right-6 z-50 pointer-events-none flex flex-col gap-2.5 sm:max-w-sm sm:w-full select-none"
>
  {#each activeToasts as toast (toast.id)}
    <div
      role="status"
      aria-live="polite"
      transition:fly={{ x: 100, duration: 220 }}
      animate:flip={{ duration: 220 }}
      class="pointer-events-auto w-full"
    >
      <div
        class="relative overflow-hidden rounded-2xl bg-tt-surface-elevated border border-tt-separator/60 shadow-lg p-4 flex items-center gap-3.5"
      >
        <TrophyIcon
          uniqueId={`toast-${toast.id}`}
          icon={toast.item.icon}
          tier={toast.item.tier}
          shape={toast.item.trophyShape}
          advancementShape={toast.item.advancementShape}
          category={toast.item.category}
          unlocked={true}
          size="md"
        />

        <div class="flex-1 min-w-0">
          <span class="block text-[0.8125rem] font-semibold text-tt-text-accent leading-tight">
            {toast.item.category === 'advancement'
              ? t('achievements.toastAdvancement')
              : t('achievements.toastTitle')}
          </span>
          <h4 class="font-bold text-sm text-tt-text break-words leading-tight mt-0.5">
            {t(toast.item.labelKey)}
          </h4>
          <p class="text-[0.8125rem] text-tt-text-secondary break-words leading-snug mt-0.5">
            {formatMissionDescription(t(toast.item.descKey), speedUnit)}
          </p>
        </div>

        <button
          type="button"
          aria-label={t('common.close')}
          onclick={() => dismissToast(toast.id)}
          class="shrink-0 min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer"
        >
          <X class="w-4 h-4" aria-hidden="true" />
        </button>

        <div
          class="toast-countdown-bar absolute bottom-0 left-0 w-full h-1 origin-left bg-tt-primary"
          style="transform: scaleX({toast.isStarted ? 0 : 1});"
        ></div>
      </div>
    </div>
  {/each}
</div>

<style>
  .toast-countdown-bar {
    transition: transform 4.5s linear;
  }

  @media (prefers-reduced-motion: reduce) {
    .toast-countdown-bar {
      transition: none !important;
    }
  }
</style>
