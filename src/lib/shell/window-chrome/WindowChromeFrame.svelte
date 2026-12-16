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
   * Thin Window Chrome Orchestrator Frame.
   * Lazily imported in `src/routes/+layout.svelte` to keep Initial JS <= 150 KB while wrapping
   * the entire desktop shell with `WindowTitlebar`, `WindowResizeHandles`, and `--tt-titlebar-offset`.
   */
  import { onMount, onDestroy } from 'svelte';
  import type { Component, Snippet } from 'svelte';
  import { page } from '$app/state';
  import {
    resolveTitlebarContext,
    resolveWindowChromeLayout,
  } from '@/core/window';
  import { updateController } from '#lib/modules/update/controllers/update.controller.svelte.js';
  import { playMenuClick } from '#lib/shared/audio/menu-sfx.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
  import { fullscreenStore } from '#lib/shared/utils/fullscreen.svelte.js';
  import {
    buildWindowHeaderMenuItems,
    type WindowHeaderMenuActionId,
  } from './logic/window-menu-presenter.js';
  import { windowChromeController } from './window-chrome.controller.svelte.js';
  import WindowHeaderMenu from './WindowHeaderMenu.svelte';
  import WindowTitlebar from './WindowTitlebar.svelte';
  import WindowResizeHandles from './WindowResizeHandles.svelte';

  interface Props {
    ontitlebaroffsetchange?: (offsetPx: number) => void;
    children?: Snippet;
  }

  let { ontitlebaroffsetchange, children }: Props = $props();

  const { t } = useI18n();
  let cleanupChrome: (() => void) | null = null;
  let cleanupUpdate: (() => void) | null = null;
  let isDonateOpen = $state(false);
  let isLoadingDonate = false;
  let DonateDialogComponent = $state<Component<{ opened: boolean; onclose: () => void }> | null>(null);
  let isMenuOpen = $state(false);
  let menuButtonEl = $state<HTMLButtonElement | null>(null);
  let isUpdateOpen = $state(false);
  let isLoadingUpdate = false;
  let UpdateDialogComponent = $state<Component<{ opened: boolean; onclose: () => void }> | null>(null);
  let isAboutOpen = $state(false);
  let isLoadingAbout = false;
  let AboutDialogComponent = $state<Component<{ opened: boolean; onclose: () => void }> | null>(null);

  async function openDonateDialog() {
    if (!DonateDialogComponent) {
      if (isLoadingDonate) return;
      isLoadingDonate = true;
      try {
        const mod = await import('#lib/modules/donate/components/DonateDialog.svelte');
        DonateDialogComponent = mod.default;
      } finally {
        isLoadingDonate = false;
      }
    }
    isDonateOpen = true;
  }

  function closeDonateDialog() {
    isDonateOpen = false;
  }

  async function openUpdateDialog() {
    if (!UpdateDialogComponent) {
      if (isLoadingUpdate) return;
      isLoadingUpdate = true;
      try {
        const mod = await import('#lib/modules/update/components/UpdateCheckDialog.svelte');
        UpdateDialogComponent = mod.default;
      } finally {
        isLoadingUpdate = false;
      }
    }
    isUpdateOpen = true;
  }

  function closeUpdateDialog() {
    isUpdateOpen = false;
  }

  async function openAboutDialog() {
    if (!AboutDialogComponent) {
      if (isLoadingAbout) return;
      isLoadingAbout = true;
      try {
        const mod = await import('#lib/modules/about/components/AboutDialog.svelte');
        AboutDialogComponent = mod.default;
      } finally {
        isLoadingAbout = false;
      }
    }
    isAboutOpen = true;
  }

  function closeAboutDialog() {
    isAboutOpen = false;
  }

  function toggleHeaderMenu() {
    playMenuClick();
    isMenuOpen = !isMenuOpen;
  }

  function closeHeaderMenu() {
    isMenuOpen = false;
  }

  function handleMenuAction(id: WindowHeaderMenuActionId) {
    isMenuOpen = false;
    switch (id) {
      case 'check-updates':
        void openUpdateDialog();
        break;
      case 'about':
        void openAboutDialog();
        break;
    }
  }

  onMount(() => {
    cleanupChrome = windowChromeController.init();
    cleanupUpdate = updateController.init();
  });

  onDestroy(() => {
    cleanupChrome?.();
    cleanupChrome = null;
    cleanupUpdate?.();
    cleanupUpdate = null;
    if (typeof document !== 'undefined') {
      document.documentElement.style.removeProperty('--tt-titlebar-offset');
    }
  });

  const currentPath = $derived<string>(
    page?.url?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/'),
  );

  const layoutSpec = $derived(
    resolveWindowChromeLayout({
      isTauri: windowChromeController.isTauri,
      isFullscreen: fullscreenStore.isFullscreen,
      isMaximized: windowChromeController.isMaximized,
      isFocused: windowChromeController.isFocused,
      isTyping: Boolean(typingActivity.isTyping),
      platform: windowChromeController.chromeInfo.platform,
      supportsEdgeResize: windowChromeController.chromeInfo.supports_edge_resize,
    }),
  );

  const contextSpec = $derived(resolveTitlebarContext(currentPath));
  const contextLabel = $derived(
    contextSpec.contextKey === 'app.name' ? '' : t(contextSpec.contextKey),
  );

  const menuItems = $derived(
    buildWindowHeaderMenuItems({
      hasAvailableUpdate: updateController.hasAvailableUpdate,
      latestVersionTag: updateController.latestTag,
    }),
  );

  $effect(() => {
    if (!typingActivity.isTyping) {
      updateController.flushDeferredCheckIfIdle();
    }
  });

  $effect(() => {
    if (typingActivity.isTyping && isMenuOpen) {
      isMenuOpen = false;
    }
  });

  let lastAppliedOffsetPx = -1;
  $effect(() => {
    const offset = layoutSpec.titlebarOffsetPx;
    if (offset === lastAppliedOffsetPx) return;
    lastAppliedOffsetPx = offset;
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty('--tt-titlebar-offset', `${offset}px`);
    }
    ontitlebaroffsetchange?.(offset);
  });
</script>

<div
  class={[
    'tf-window-frame flex-1 min-h-0 flex flex-col h-full w-full overflow-hidden bg-tt-bg text-tt-text relative',
    layoutSpec.showPerimeterBorder ? 'tf-window-frame--bordered' : '',
  ]
    .filter(Boolean)
    .join(' ')}
  data-window-maximized={windowChromeController.isMaximized ? 'true' : 'false'}
  data-window-fullscreen={fullscreenStore.isFullscreen ? 'true' : 'false'}
  data-window-focused={windowChromeController.isFocused ? 'true' : 'false'}
>
  {#if layoutSpec.showCustomTitlebar}
    <WindowTitlebar
      alignment={layoutSpec.controlAlignment}
      {contextLabel}
      isMaximized={windowChromeController.isMaximized}
      isFocused={windowChromeController.isFocused}
      isDimmed={layoutSpec.shouldSubtleDim}
      isMinimizable={windowChromeController.isMinimizable}
      isMaximizable={windowChromeController.isMaximizable}
      isClosable={windowChromeController.isClosable}
      isSupportOpen={isDonateOpen}
      isMenuOpen={isMenuOpen}
      hasAvailableUpdate={updateController.hasAvailableUpdate}
      bind:menuButtonEl
      onminimize={() => void windowChromeController.minimize()}
      ontogglemaximize={() => void windowChromeController.toggleMaximize()}
      ontogglefullscreen={() => void windowChromeController.toggleFullscreen()}
      onsupport={() => void openDonateDialog()}
      onmenu={toggleHeaderMenu}
      onclose={() => void windowChromeController.close()}
    />
  {/if}

  <div class="tf-window-content relative flex-1 min-h-0 w-full flex flex-col overflow-hidden">
    {@render children?.()}
  </div>

  <WindowHeaderMenu
    opened={isMenuOpen && layoutSpec.showCustomTitlebar}
    items={menuItems}
    anchorEl={menuButtonEl}
    onselect={handleMenuAction}
    onclose={closeHeaderMenu}
  />

  {#if DonateDialogComponent}
    <DonateDialogComponent opened={isDonateOpen} onclose={closeDonateDialog} />
  {/if}

  {#if UpdateDialogComponent}
    <UpdateDialogComponent opened={isUpdateOpen} onclose={closeUpdateDialog} />
  {/if}

  {#if AboutDialogComponent}
    <AboutDialogComponent opened={isAboutOpen} onclose={closeAboutDialog} />
  {/if}

  <WindowResizeHandles
    visible={layoutSpec.showResizeHandles}
    onstartresize={(dir) => void windowChromeController.startResizeDragging(dir)}
  />
</div>

<style>
  .tf-window-frame {
    contain: style;
  }

  .tf-window-frame--bordered::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 80;
    box-shadow: inset 0 0 0 1px var(--tt-window-frame-border);
  }
</style>
