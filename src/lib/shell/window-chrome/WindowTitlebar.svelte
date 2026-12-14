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
   * Pure $props() Integrated Desktop Window Titlebar (`h-9` / 36px).
   * - Single continuous drag surface (`data-tauri-drag-region`) with `pointer-events-none` on inner text/icons
   * - Supports Windows, macOS, and all Linux X11/Wayland DEs consistently
   * - Zero backdrop-filter blur, zero hardcoded hex colors, zero focus-steal during active typing
   */
  import type { WindowControlAlignment } from '@/core/ipc/contracts';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import AppBrandMark from './AppBrandMark.svelte';
  import WindowControls from './WindowControls.svelte';
  import WindowSupportButton from './WindowSupportButton.svelte';
  import WindowMenuButton from './WindowMenuButton.svelte';

  interface Props {
    alignment: WindowControlAlignment;
    contextLabel?: string;
    isMaximized: boolean;
    isFocused: boolean;
    isDimmed?: boolean;
    isMinimizable?: boolean;
    isMaximizable?: boolean;
    isClosable?: boolean;
    isSupportOpen?: boolean;
    isMenuOpen?: boolean;
    hasAvailableUpdate?: boolean;
    menuButtonEl?: HTMLButtonElement | null;
    onminimize: () => void;
    ontogglemaximize: () => void;
    ontogglefullscreen: () => void;
    onsupport?: () => void;
    onmenu?: () => void;
    onclose: () => void;
  }

  let {
    alignment,
    contextLabel = '',
    isMaximized,
    isFocused,
    isDimmed = false,
    isMinimizable = true,
    isMaximizable = true,
    isClosable = true,
    isSupportOpen = false,
    isMenuOpen = false,
    hasAvailableUpdate = false,
    menuButtonEl = $bindable<HTMLButtonElement | null>(null),
    onminimize,
    ontogglemaximize,
    ontogglefullscreen,
    onsupport,
    onmenu,
    onclose,
  }: Props = $props();

  const { t } = useI18n();
</script>

<header
  data-window-titlebar="true"
  data-window-focused={isFocused ? 'true' : 'false'}
  data-window-maximized={isMaximized ? 'true' : 'false'}
  aria-label={t('window.titlebarAria')}
  class={[
    'relative z-[60] w-full h-9 shrink-0 flex items-center justify-between select-none border-b border-[var(--tt-titlebar-border)] [contain:layout_style] motion-safe:transition-[background-color,opacity] duration-150',
    isFocused
      ? 'bg-[var(--tt-titlebar-bg)] text-tt-titlebar-text'
      : 'bg-[var(--tt-titlebar-bg-unfocused)] text-tt-titlebar-text-muted',
    isDimmed ? 'opacity-55 hover:opacity-100 focus-within:opacity-100' : 'opacity-100',
  ].join(' ')}
>
  {#if alignment === 'left'}
    <WindowControls
      alignment="left"
      {isMaximized}
      {isFocused}
      {isMinimizable}
      {isMaximizable}
      {isClosable}
      {onminimize}
      {ontogglemaximize}
      {ontogglefullscreen}
      {onclose}
    />
  {/if}

  <!-- Continuous Drag Surface (All decorative children use pointer-events-none so drag & dblclick never miss) -->
  <div
    data-tauri-drag-region
    class={[
      'flex-1 min-w-0 h-full flex items-center gap-2',
      alignment === 'left'
        ? onsupport
          ? 'justify-center pr-5'
          : 'justify-center pr-14'
        : 'justify-start pl-3.5 pr-2',
    ].join(' ')}
  >
    <AppBrandMark class="w-[18px] h-[18px]" />
    <span class="font-semibold text-xs tracking-tight whitespace-nowrap pointer-events-none">
      {t('app.name')}
    </span>
    {#if contextLabel}
      <span
        class="hidden min-[420px]:inline text-tt-titlebar-text-muted/60 text-xs pointer-events-none"
        aria-hidden="true"
      >
        ·
      </span>
      <span
        class="hidden min-[420px]:inline text-[11px] font-medium text-tt-titlebar-text-muted truncate pointer-events-none"
      >
        {contextLabel}
      </span>
    {/if}
  </div>

  {#if alignment === 'left' && (onsupport || onmenu)}
    <div class="flex items-stretch h-full shrink-0 pr-1.5 select-none">
      {#if onsupport}
        <WindowSupportButton active={isSupportOpen} onclick={onsupport} />
      {/if}
      {#if onmenu}
        <WindowMenuButton
          bind:buttonEl={menuButtonEl}
          active={isMenuOpen}
          hasUpdate={hasAvailableUpdate}
          onclick={onmenu}
        />
      {/if}
    </div>
  {:else if alignment === 'right'}
    <WindowControls
      alignment="right"
      {isMaximized}
      {isFocused}
      {isMinimizable}
      {isMaximizable}
      {isClosable}
      {isSupportOpen}
      {isMenuOpen}
      {hasAvailableUpdate}
      bind:menuButtonEl
      {onminimize}
      {ontogglemaximize}
      {ontogglefullscreen}
      {onsupport}
      {onmenu}
      {onclose}
    />
  {/if}
</header>
