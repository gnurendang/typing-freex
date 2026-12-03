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
   * Stage 4 — Pure $props() Compact Bottom Tabbar (<1024px) matching Classic `Navigation.svelte`.
   * Prevents the Learning top header from ever wrapping into multi-row clutter on tablets/narrow screens.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { LearningSubTab } from '../../logic/learning-nav-presenter.js';
  import { BookOpen, Certificate, Gauge, Gear } from 'phosphor-svelte';

  interface Props {
    mode: 'tabbar-full' | 'tabbar-icons';
    displayedTab: LearningSubTab | null;
    certificateCount: number;
    ontabchange: (tab: LearningSubTab) => void;
  }

  let {
    mode,
    displayedTab,
    certificateCount,
    ontabchange,
  }: Props = $props();

  const { t } = useI18n();

  const items: readonly {
    readonly id: LearningSubTab;
    readonly i18nKey: string;
    readonly icon: typeof BookOpen;
  }[] = [
    { id: 'curriculum', i18nKey: 'learning.tabs.curriculum', icon: BookOpen },
    { id: 'mastery', i18nKey: 'learning.tabs.mastery', icon: Gauge },
    { id: 'certificates', i18nKey: 'learning.tabs.certificates', icon: Certificate },
    { id: 'settings', i18nKey: 'learning.tabs.settings', icon: Gear },
  ];
</script>

<nav
  class="shrink-0 h-14 border-t border-[var(--tt-glass-border)] bg-[var(--tt-glass-bg)] shadow-glass flex items-center justify-around px-1 z-20 [contain:layout_style]"
  aria-label={t('learning.header.mobileNavAriaLabel')}
>
  {#each items as item (item.id)}
    {@const active = displayedTab === item.id}
    {@const IconComponent = item.icon}
    <button
      type="button"
      title={t(item.i18nKey)}
      aria-label={t(item.i18nKey)}
      aria-current={active ? 'page' : undefined}
      class={[
        'relative flex flex-col items-center justify-center flex-1 h-full py-1 text-center motion-safe:transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-tt-primary',
        active ? 'text-black dark:text-white font-semibold' : 'text-tt-text-secondary hover:text-tt-text',
      ].join(' ')}
      onclick={() => ontabchange(item.id)}
    >
      <div class="relative inline-flex items-center justify-center">
        <IconComponent class="w-5 h-5 shrink-0" weight={active ? 'fill' : 'regular'} aria-hidden="true" />
        {#if item.id === 'certificates' && certificateCount > 0}
          <span
            class="absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full bg-status-green text-white font-mono text-[9px] font-bold flex items-center justify-center leading-none tabular-nums"
          >
            {certificateCount}
          </span>
        {/if}
      </div>
      {#if mode === 'tabbar-full'}
        <span class="text-[10px] mt-0.5 truncate max-w-[76px] font-medium leading-tight">
          {t(item.i18nKey)}
        </span>
      {/if}
    </button>
  {/each}
</nav>
