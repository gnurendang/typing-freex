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
   * Stage 2 — Pure $props() Classic-Parity Learning Browse Toolbar.
   * Mirrors `src/lib/shell/Navigation.svelte` 3-zone structure (Brand | Center Pills | Utility Actions)
   * with zero store imports and locked single-row `h-11` geometry.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { fullscreenStore } from '#lib/shared/utils/fullscreen.svelte.js';
  import { AppBrandMark } from '#lib/shared/ui/index.js';
  import type {
    LearningNavLayoutMode,
    LearningSubTab,
  } from '../../logic/learning-nav-presenter.js';
  import {
    BookOpen,
    Certificate,
    Gauge,
    Gear,
    GraduationCap,
    Keyboard,
    SignOut,
    Star,
    Target,
  } from 'phosphor-svelte';

  interface Props {
    displayedTab: LearningSubTab | null;
    layoutMode: LearningNavLayoutMode;
    freeExploreEnabled: boolean;
    earnedStars: number;
    maxStars: number;
    completionPct: number;
    certificateCount: number;
    ontabchange: (tab: LearningSubTab) => void;
    onback: () => void;
    onopenshortcuts?: () => void;
  }

  let {
    displayedTab,
    layoutMode,
    freeExploreEnabled,
    earnedStars,
    maxStars,
    completionPct,
    certificateCount,
    ontabchange,
    onback,
    onopenshortcuts,
  }: Props = $props();

  const { t } = useI18n();
  const hasCustomWindowChrome = $derived(
    typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window && !fullscreenStore.isFullscreen,
  );

  const primaryTabs: readonly {
    readonly id: Exclude<LearningSubTab, 'settings'>;
    readonly i18nKey: string;
    readonly icon: typeof BookOpen;
  }[] = [
    { id: 'curriculum', i18nKey: 'learning.tabs.curriculum', icon: BookOpen },
    { id: 'mastery', i18nKey: 'learning.tabs.mastery', icon: Gauge },
    { id: 'certificates', i18nKey: 'learning.tabs.certificates', icon: Certificate },
  ];
</script>

<div class="w-full h-full flex items-center justify-between gap-3">
  <!-- Left: Mode Identity Lockup (Eliminates redundant app title when WindowTitlebar is active) -->
  {#if hasCustomWindowChrome}
    <div class="flex items-center gap-2 shrink-0 min-w-0">
      <div class="h-7 px-2.5 rounded-lg flex items-center gap-1.5 bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 text-xs font-semibold text-tt-text shrink-0">
        <GraduationCap class="w-3.5 h-3.5 text-status-blue shrink-0" weight="bold" aria-hidden="true" />
        <span class="whitespace-nowrap">{t('learning.header.modeLabel')}</span>
      </div>
    </div>
  {:else}
    <div class="flex items-center gap-2.5 shrink-0 min-w-0">
      <AppBrandMark class="w-6 h-6" variant="emblem" />
      <div class="flex items-center gap-1.5 min-w-0">
        <span class="font-bold text-xs tracking-tight text-tt-text whitespace-nowrap">
          {t('app.name')}
        </span>
        <span class="text-[10px] text-tt-text-secondary font-mono hidden sm:inline-block whitespace-nowrap">
          {t('learning.header.modeLabel')}
        </span>
      </div>
    </div>
  {/if}

  <!-- Center: Primary Navigation Pills (>=1024px Desktop Toolbar; <1024px uses Bottom Tabbar) -->
  {#if layoutMode === 'toolbar'}
    <nav
      class="flex items-center gap-1 p-0.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 shrink-0"
      aria-label={t('learning.header.navAriaLabel')}
    >
      {#each primaryTabs as item (item.id)}
        {@const active = displayedTab === item.id}
        {@const IconComponent = item.icon}
        <button
          type="button"
          title={t(item.i18nKey)}
          aria-label={t(item.i18nKey)}
          aria-current={active ? 'page' : undefined}
          class={[
            'h-7 px-3 rounded-lg flex items-center gap-1.5 text-xs font-medium motion-safe:transition-[background-color,color,box-shadow,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary',
            active
              ? 'bg-white text-black shadow-xs font-semibold'
              : 'text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5',
          ].join(' ')}
          onclick={() => ontabchange(item.id)}
        >
          <IconComponent class="w-4 h-4 shrink-0" weight={active ? 'fill' : 'regular'} aria-hidden="true" />
          <span class="truncate">{t(item.i18nKey)}</span>
          {#if item.id === 'certificates' && certificateCount > 0}
            <span
              class={[
                'px-1.5 py-0.2 rounded-md font-mono text-[10px] font-bold leading-4 tabular-nums',
                active
                  ? 'bg-black/10 text-black'
                  : 'bg-status-green/15 text-status-green',
              ].join(' ')}
            >
              {certificateCount}
            </span>
          {/if}
        </button>
      {/each}
    </nav>
  {/if}

  <!-- Right: Progress Status + Settings Utility + Exit to Modes (Classic Parity) -->
  <div class="flex items-center gap-1.5 shrink-0">
    {#if freeExploreEnabled}
      <div
        class="h-7 px-2.5 rounded-lg bg-tt-primary/12 text-tt-primary flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
        role="status"
        aria-label={t('learning.header.freeExploreAria')}
      >
        <Target class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
        <span class="hidden sm:inline">{t('learning.header.freeExploreBadge')}</span>
      </div>
    {:else}
      <div
        class="h-7 px-2.5 rounded-lg bg-black/5 dark:bg-white/5 flex items-center gap-1.5 text-xs font-mono font-semibold text-tt-text tabular-nums whitespace-nowrap"
        role="status"
        aria-label={t('learning.header.starsAriaLabel', { earned: earnedStars, max: maxStars })}
      >
        <Star class="w-3.5 h-3.5 text-status-yellow shrink-0" weight="fill" aria-hidden="true" />
        <span>{earnedStars}/{maxStars}</span>
        <span class="text-tt-text-secondary/60 hidden md:inline" aria-hidden="true">·</span>
        <span class="text-tt-text-secondary hidden md:inline">{completionPct}%</span>
      </div>
    {/if}

    {#if layoutMode === 'toolbar'}
      <div class="w-px h-3.5 bg-[var(--tt-separator)] mx-0.5" aria-hidden="true"></div>

      {#if onopenshortcuts}
        <button
          type="button"
          title={t('learning.shortcuts.openButtonTooltip')}
          aria-label={t('learning.shortcuts.openButtonAria')}
          class="h-7 px-2 rounded-lg flex items-center justify-center text-xs font-medium text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5 motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary"
          onclick={onopenshortcuts}
        >
          <Keyboard class="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      {/if}

      <button
        type="button"
        title={t('learning.tabs.settings')}
        aria-label={t('learning.tabs.settings')}
        aria-current={displayedTab === 'settings' ? 'page' : undefined}
        class={[
          'h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary',
          displayedTab === 'settings'
            ? 'bg-white text-black shadow-xs font-semibold'
            : 'text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5',
        ].join(' ')}
        onclick={() => ontabchange('settings')}
      >
        <Gear class="w-4 h-4 shrink-0" weight={displayedTab === 'settings' ? 'fill' : 'regular'} aria-hidden="true" />
        <span class="hidden xl:inline-block truncate">{t('learning.tabs.settings')}</span>
      </button>
    {/if}

    <div class="w-px h-3.5 bg-[var(--tt-separator)] mx-0.5" aria-hidden="true"></div>

    <button
      type="button"
      title={t('learning.header.backToModes')}
      aria-label={t('learning.header.backToModes')}
      class="h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium text-status-red hover:bg-status-red/10 motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary"
      onclick={onback}
    >
      <SignOut class="w-4 h-4 shrink-0" aria-hidden="true" />
      <span class="hidden xl:inline-block truncate">{t('learning.header.backToModes')}</span>
    </button>
  </div>
</div>
