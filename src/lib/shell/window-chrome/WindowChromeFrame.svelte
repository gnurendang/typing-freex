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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
  import { fullscreenStore } from '#lib/shared/utils/fullscreen.svelte.js';
  import { windowChromeController } from './window-chrome.controller.svelte.js';
  import WindowTitlebar from './WindowTitlebar.svelte';
  import WindowResizeHandles from './WindowResizeHandles.svelte';

  interface Props {
    ontitlebaroffsetchange?: (offsetPx: number) => void;
    children?: Snippet;
  }

  let { ontitlebaroffsetchange, children }: Props = $props();

  const { t } = useI18n();
  let cleanupChrome: (() => void) | null = null;
  let isDonateOpen = $state(false);
  let DonateDialogComponent = $state<Component<{ opened: boolean; onclose: () => void }> | null>(null);

  async function openDonateDialog() {
    if (!DonateDialogComponent) {
      const mod = await import('#lib/modules/donate/components/DonateDialog.svelte');
      DonateDialogComponent = mod.default;
    }
    isDonateOpen = true;
  }

  function closeDonateDialog() {
    isDonateOpen = false;
  }

  onMount(() => {
    cleanupChrome = windowChromeController.init();
  });

  onDestroy(() => {
    cleanupChrome?.();
    cleanupChrome = null;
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

  $effect(() => {
    const offset = layoutSpec.titlebarOffsetPx;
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
      onminimize={() => void windowChromeController.minimize()}
      ontogglemaximize={() => void windowChromeController.toggleMaximize()}
      ontogglefullscreen={() => void windowChromeController.toggleFullscreen()}
      onsupport={() => void openDonateDialog()}
      onclose={() => void windowChromeController.close()}
    />
  {/if}

  <div class="tf-window-content relative flex-1 min-h-0 w-full flex flex-col overflow-hidden">
    {@render children?.()}
  </div>

  {#if DonateDialogComponent}
    <DonateDialogComponent opened={isDonateOpen} onclose={closeDonateDialog} />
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
