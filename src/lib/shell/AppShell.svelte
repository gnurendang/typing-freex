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
  import { onMount, onDestroy } from 'svelte';
  import Navigation from './Navigation.svelte';
  import { page } from '$app/state';
  import { beforeNavigate, afterNavigate } from '$app/navigation';
  import type { Component, Snippet } from 'svelte';
  import {
    isShellHiddenRoute,
    isSelfContainedViewportRoute,
  } from './logic/shell-viewport-policy.js';
  import {
    resetScrollContainers,
    schedulePostNavigationScrollGuard,
  } from './logic/scroll-reset.js';

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();

  let mainEl = $state<HTMLElement | null>(null);
  let ToastComponent = $state<Component | null>(null);
  let ShortcutsProviderComponent = $state<Component | null>(null);
  let windowWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1024);
  let resizeTimer: ReturnType<typeof setTimeout> | null = null;
  let cancelNavScrollGuard: (() => void) | null = null;
  let routerHooksAttached = false;

  try {
    beforeNavigate(() => {
      resetScrollContainers(mainEl);
    });
    afterNavigate(() => {
      cancelNavScrollGuard?.();
      cancelNavScrollGuard = schedulePostNavigationScrollGuard(mainEl);
    });
    routerHooksAttached = true;
  } catch {
    // Ignore when mounted in isolated unit tests outside SvelteKit runtime
  }

  function updateWidth() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      windowWidth = window.innerWidth;
      resizeTimer = null;
    }, 100);
  }

  onMount(() => {
    window.addEventListener('resize', updateWidth);
    import('#lib/modules/profile/components/AchievementToast.svelte')
      .then((m) => {
        ToastComponent = m.default;
      })
      .catch(() => {
        ToastComponent = null;
      });
    import('#lib/modules/modes/classic/keyboard-shortcuts/ClassicShortcutsProvider.svelte')
      .then((m) => {
        ShortcutsProviderComponent = m.default;
      })
      .catch(() => {
        ShortcutsProviderComponent = null;
      });
  });

  onDestroy(() => {
    cancelNavScrollGuard?.();
    cancelNavScrollGuard = null;
    if (resizeTimer) {
      clearTimeout(resizeTimer);
      resizeTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', updateWidth);
    }
  });

  let currentPath = $derived<string>(page?.url?.pathname ?? (typeof window !== 'undefined' ? window.location.pathname : '/'));

  let isShellHidden = $derived(isShellHiddenRoute(currentPath));
  let isFixedArena = $derived(isSelfContainedViewportRoute(currentPath));

  let lastResetPath = '';
  $effect(() => {
    const path = currentPath;
    if (!mainEl) return;
    if (routerHooksAttached && lastResetPath !== '') return;
    if (path === lastResetPath) return;
    lastResetPath = path;
    return schedulePostNavigationScrollGuard(mainEl);
  });

  let layoutMode = $derived.by<'toolbar' | 'tabbar-icons' | 'tabbar-full'>(() => {
    if (windowWidth >= 1024) return 'toolbar';
    if (windowWidth >= 560) return 'tabbar-full';
    return 'tabbar-icons';
  });
</script>

<div class="flex-1 min-h-0 flex flex-col h-full w-full overflow-hidden bg-tt-bg text-tt-text">
  <!-- Desktop Top Toolbar (>=1024px) -->
  {#if !isShellHidden && layoutMode === 'toolbar'}
    <Navigation mode="toolbar" />
  {/if}

  <!-- Main Content Container (fixed overflow-hidden on `/` Arena, deterministic scroll reset across routes) -->
  <main
    bind:this={mainEl}
    class={[
      'flex-1 min-h-0 overflow-x-hidden relative w-full flex flex-col items-center',
      isFixedArena ? 'overflow-y-hidden' : 'overflow-y-auto',
    ].join(' ')}
    style="overscroll-behavior-y: contain; contain: layout style;"
  >
    {@render children?.()}
  </main>

  <!-- Mobile/Tablet Bottom Tabbar (<1024px) -->
  {#if !isShellHidden && layoutMode !== 'toolbar'}
    <Navigation mode={layoutMode} />
  {/if}

  <!-- Realtime Achievement / Advancement Notification Toast -->
  {#if ToastComponent}
    <ToastComponent />
  {/if}

  <!-- Classic Mode Keyboard-Driven Shortcuts Provider -->
  {#if !isShellHidden && ShortcutsProviderComponent}
    <ShortcutsProviderComponent />
  {/if}
</div>

