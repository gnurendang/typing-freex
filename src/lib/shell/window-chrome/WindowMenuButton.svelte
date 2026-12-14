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
   * Pure $props() Window Titlebar Hamburger Menu Button.
   * Matches Bottles headerbar aesthetics: clean list icon with optional update indicator.
   */
  import { List } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    active?: boolean;
    hasUpdate?: boolean;
    buttonEl?: HTMLButtonElement | null;
    onclick: () => void;
  }

  let {
    active = false,
    hasUpdate = false,
    buttonEl = $bindable<HTMLButtonElement | null>(null),
    onclick,
  }: Props = $props();

  const { t } = useI18n();
</script>

<button
  bind:this={buttonEl}
  type="button"
  title={hasUpdate ? t('windowMenu.buttonTitleUpdate') : t('windowMenu.buttonTitle')}
  aria-label={hasUpdate ? t('windowMenu.buttonTitleUpdate') : t('windowMenu.buttonTitle')}
  aria-expanded={active}
  aria-haspopup="menu"
  aria-controls="window-header-menu"
  data-window-control="menu"
  class="group/menu relative inline-flex items-center justify-center w-9 h-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring"
  {onclick}
>
  <span
    class={[
      'relative w-7 h-7 rounded-md inline-flex items-center justify-center motion-safe:transition-colors duration-100 pointer-events-none',
      active
        ? 'bg-[var(--tt-titlebar-btn-active)] text-tt-titlebar-text'
        : 'text-tt-titlebar-text-muted group-hover/menu:bg-[var(--tt-titlebar-btn-hover)] group-hover/menu:text-tt-titlebar-text group-active/menu:bg-[var(--tt-titlebar-btn-active)]',
    ].join(' ')}
  >
    <List class="w-4 h-4 pointer-events-none" weight="bold" aria-hidden="true" />
    {#if hasUpdate}
      <span
        class="absolute top-1 right-1 w-2 h-2 rounded-full bg-tt-primary ring-2 ring-[var(--tt-titlebar-bg)] pointer-events-none"
        aria-hidden="true"
      ></span>
    {/if}
  </span>
</button>
