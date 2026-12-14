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
   * Pure $props() Cross-OS Window Control Buttons.
   * Renders flush-edge Fitts's Law controls (`alignment="right"`) on Linux & Windows
   * and macOS-style traffic light controls (`alignment="left"`) on macOS.
   */
  import type { WindowControlAlignment } from '@/core/ipc/contracts';
  import { shouldPreserveTypingFocusOnPointerDown } from '@/core/window';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { CornersOut } from 'phosphor-svelte';
  import WindowSupportButton from './WindowSupportButton.svelte';
  import WindowMenuButton from './WindowMenuButton.svelte';

  interface Props {
    alignment: WindowControlAlignment;
    isMaximized: boolean;
    isFocused: boolean;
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
    isMaximized,
    isFocused,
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

  function handlePointerDown(
    e: MouseEvent,
    kind: 'minimize' | 'maximize' | 'fullscreen' | 'close',
  ) {
    if (shouldPreserveTypingFocusOnPointerDown(kind)) {
      e.preventDefault();
    }
  }
</script>

{#if alignment === 'left'}
  <!-- macOS Traffic-Light Window Controls (Left-Aligned) -->
  <div
    class="group/traffic flex items-center gap-2 pl-3.5 pr-2 h-full shrink-0 select-none"
    role="group"
    aria-label={t('window.controlsAria')}
  >
    <button
      type="button"
      disabled={!isClosable}
      title={t('window.close')}
      aria-label={t('window.close')}
      data-window-control="close"
      class="w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
      style="background-color: {isFocused ? 'var(--tt-traffic-close)' : 'var(--tt-traffic-inactive)'};"
      onclick={onclose}
    >
      <svg
        viewBox="0 0 8 8"
        class="w-2 h-2 opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M1.75 1.75 L6.25 6.25 M6.25 1.75 L1.75 6.25"
          stroke="var(--tt-traffic-glyph)"
          stroke-width="1.35"
          stroke-linecap="round"
        />
      </svg>
    </button>

    <button
      type="button"
      disabled={!isMinimizable}
      title={t('window.minimize')}
      aria-label={t('window.minimize')}
      data-window-control="minimize"
      class="w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
      style="background-color: {isFocused ? 'var(--tt-traffic-minimize)' : 'var(--tt-traffic-inactive)'};"
      onmousedown={(e) => handlePointerDown(e, 'minimize')}
      onclick={onminimize}
    >
      <svg
        viewBox="0 0 8 8"
        class="w-2 h-2 opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M1.5 4 H6.5"
          stroke="var(--tt-traffic-glyph)"
          stroke-width="1.35"
          stroke-linecap="round"
        />
      </svg>
    </button>

    <button
      type="button"
      disabled={!isMaximizable}
      title={isMaximized ? t('window.restore') : t('window.maximize')}
      aria-label={isMaximized ? t('window.restore') : t('window.maximize')}
      data-window-control="maximize"
      class="w-3 h-3 rounded-full flex items-center justify-center transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
      style="background-color: {isFocused ? 'var(--tt-traffic-maximize)' : 'var(--tt-traffic-inactive)'};"
      onmousedown={(e) => handlePointerDown(e, 'maximize')}
      onclick={ontogglemaximize}
    >
      <svg
        viewBox="0 0 8 8"
        class="w-2 h-2 opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M1.75 4.75 V1.75 H4.75 M6.25 3.25 V6.25 H3.25"
          stroke="var(--tt-traffic-glyph)"
          stroke-width="1.25"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
{:else}
  <!-- Windows & Cross-DE Linux Controls (Right-Aligned, Fitts's Law Flush Close) -->
  <div
    class="flex items-stretch h-full shrink-0 select-none"
    role="group"
    aria-label={t('window.controlsAria')}
  >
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

    <button
      type="button"
      title={t('window.fullscreen')}
      aria-label={t('window.fullscreen')}
      data-window-control="fullscreen"
      class="hidden sm:inline-flex items-center justify-center w-9 h-full text-tt-titlebar-text-muted hover:text-tt-titlebar-text hover:bg-[var(--tt-titlebar-btn-hover)] active:bg-[var(--tt-titlebar-btn-active)] motion-safe:transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring"
      onmousedown={(e) => handlePointerDown(e, 'fullscreen')}
      onclick={ontogglefullscreen}
    >
      <CornersOut class="w-3.5 h-3.5 pointer-events-none" weight="bold" aria-hidden="true" />
    </button>

    <div
      class="hidden sm:block self-center w-px h-3.5 bg-[var(--tt-titlebar-border)] mx-0.5 pointer-events-none"
      aria-hidden="true"
    ></div>

    <button
      type="button"
      disabled={!isMinimizable}
      title={t('window.minimize')}
      aria-label={t('window.minimize')}
      data-window-control="minimize"
      class="inline-flex items-center justify-center w-[40px] h-full text-tt-titlebar-text hover:bg-[var(--tt-titlebar-btn-hover)] active:bg-[var(--tt-titlebar-btn-active)] motion-safe:transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
      onmousedown={(e) => handlePointerDown(e, 'minimize')}
      onclick={onminimize}
    >
      <svg
        viewBox="0 0 10 10"
        class="w-2.5 h-2.5 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M1 5.5 H9"
          stroke="currentColor"
          stroke-width="1.2"
          shape-rendering="crispEdges"
        />
      </svg>
    </button>

    <button
      type="button"
      disabled={!isMaximizable}
      title={isMaximized ? t('window.restore') : t('window.maximize')}
      aria-label={isMaximized ? t('window.restore') : t('window.maximize')}
      data-window-control="maximize"
      class="inline-flex items-center justify-center w-[40px] h-full text-tt-titlebar-text hover:bg-[var(--tt-titlebar-btn-hover)] active:bg-[var(--tt-titlebar-btn-active)] motion-safe:transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
      onmousedown={(e) => handlePointerDown(e, 'maximize')}
      onclick={ontogglemaximize}
    >
      {#if isMaximized}
        <!-- Precision Overlapping Restore Squares -->
        <svg
          viewBox="0 0 10 10"
          class="w-2.5 h-2.5 pointer-events-none"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 2.5 V1.25 H8.75 V7 H7.5"
            stroke="currentColor"
            stroke-width="1.15"
            shape-rendering="crispEdges"
          />
          <rect
            x="1.25"
            y="3"
            width="5.75"
            height="5.75"
            stroke="currentColor"
            stroke-width="1.15"
            shape-rendering="crispEdges"
          />
        </svg>
      {:else}
        <!-- Precision Maximize Square -->
        <svg
          viewBox="0 0 10 10"
          class="w-2.5 h-2.5 pointer-events-none"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="1.5"
            y="1.5"
            width="7"
            height="7"
            rx="0.75"
            stroke="currentColor"
            stroke-width="1.2"
          />
        </svg>
      {/if}
    </button>

    <button
      type="button"
      disabled={!isClosable}
      title={t('window.close')}
      aria-label={t('window.close')}
      data-window-control="close"
      class="window-close-btn inline-flex items-center justify-center w-[44px] h-full text-tt-titlebar-text motion-safe:transition-colors duration-100 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed"
      onclick={onclose}
    >
      <svg
        viewBox="0 0 10 10"
        class="w-2.5 h-2.5 pointer-events-none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M1.75 1.75 L8.25 8.25 M8.25 1.75 L1.75 8.25"
          stroke="currentColor"
          stroke-width="1.25"
          stroke-linecap="round"
        />
      </svg>
    </button>
  </div>
{/if}

<style>
  .window-close-btn:hover:not(:disabled) {
    background-color: var(--tt-titlebar-close-hover-bg);
    color: var(--tt-titlebar-close-hover-fg);
  }

  .window-close-btn:active:not(:disabled) {
    background-color: var(--tt-titlebar-close-active-bg);
    color: var(--tt-titlebar-close-hover-fg);
  }
</style>
