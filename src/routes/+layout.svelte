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
  import "../app.css";
  import { onMount, onDestroy } from "svelte";
  import SplashScreen from "#lib/shell/SplashScreen.svelte";
  import { settingsStore } from "#lib/modules/settings/stores/settings.store.svelte.js";
  import { profileStore } from "#lib/modules/profile/stores/profile.store.svelte.js";
  import { typingActivity } from "#lib/shared/stores/typing-activity.svelte.js";
  import { fullscreenStore } from "#lib/shared/utils/fullscreen.svelte.js";
  import { page } from "$app/state";
  import { goto } from "$app/navigation";
  import { resolveBootGuardRoute } from "#lib/shell/logic/boot-policy.js";
  import { windowApi } from "@/core/ipc/client";
  import type { Component, Snippet } from "svelte";

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();

  let AppShellComponent = $state<Component | null>(null);
  let ThemeFabComponent = $state<Component<{ dimmed?: boolean; topInsetPx?: number }> | null>(null);
  let WindowChromeFrameComponent = $state<Component<{
    ontitlebaroffsetchange?: (offsetPx: number) => void;
    children?: Snippet;
  }> | null>(null);
  let titlebarOffsetPx = $state(0);
  let isInitialized = $state(false);
  let initProgress = $state(0.15);
  let splashExiting = $state(false);
  let splashDone = $state(false);
  let cleanupFullscreen: (() => void) | null = null;

  function handleGlobalF11Keydown(e: KeyboardEvent) {
    if (e.key === "F11" || e.code === "F11") {
      e.preventDefault();
      e.stopPropagation();
      void fullscreenStore.toggle();
    }
  }

  onDestroy(() => {
    cleanupFullscreen?.();
    if (typeof window !== "undefined") {
      window.removeEventListener("keydown", handleGlobalF11Keydown, true);
    }
  });

  onMount(async () => {
    cleanupFullscreen = fullscreenStore.init();
    window.addEventListener("keydown", handleGlobalF11Keydown, true);
    try {
      const settingsPromise = settingsStore.loadSettings().then(() => {
        initProgress = Math.max(initProgress, 0.55);
      });
      const profilesPromise = profileStore.loadProfiles().then(() => {
        initProgress = Math.max(initProgress, 0.85);
      });
      const appShellPromise = import("#lib/shell/AppShell.svelte").then((m) => {
        AppShellComponent = m.default;
      });
      const windowChromePromise = import(
        "#lib/shell/window-chrome/WindowChromeFrame.svelte"
      ).then((m) => {
        WindowChromeFrameComponent = m.default;
      });
      const themeFabPromise = import("#lib/shared/ui/ThemeFab.svelte").then((m) => {
        ThemeFabComponent = m.default;
      });
      const mainMenuPrefetch = import(
        "#lib/modules/main-menu/components/MainMenuView.svelte"
      ).catch(() => null);

      await Promise.all([
        settingsPromise,
        profilesPromise,
        appShellPromise,
        windowChromePromise,
        themeFabPromise,
        mainMenuPrefetch,
      ]);
    } catch (e) {
      console.error("Failed to initialize app settings/profiles:", e);
    } finally {
      initProgress = 1;
      const currentPath: string = page?.url?.pathname ?? "/";
      const redirectTarget = resolveBootGuardRoute({
        firstRunDone: settingsStore.firstRunDone,
        hasActiveSession: profileStore.hasActiveSession,
        currentPath,
      });
      if (redirectTarget) {
        await goto(redirectTarget);
      }
      isInitialized = true;
      splashExiting = true;
      splashDone = true;

      const revealOnPaint = () => {
        void windowApi.revealMain().catch(() => {});
      };
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(revealOnPaint);
      } else {
        revealOnPaint();
      }
    }
  });

  // Keep html class and data-mode in sync with dark mode
  $effect(() => {
    if (typeof document !== "undefined") {
      if (settingsStore.isDark) {
        document.documentElement.classList.add("dark");
        document.documentElement.setAttribute("data-mode", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        document.documentElement.setAttribute("data-mode", "light");
      }
    }
  });

  // Session and route guards
  $effect(() => {
    if (!isInitialized) return;
    const currentPath: string = page?.url?.pathname ?? "/";
    const redirectTarget = resolveBootGuardRoute({
      firstRunDone: settingsStore.firstRunDone,
      hasActiveSession: profileStore.hasActiveSession,
      currentPath,
    });
    if (redirectTarget) {
      goto(redirectTarget);
    }
  });
</script>

<div class="h-full w-full relative">
  {#if isInitialized && AppShellComponent}
    {#if WindowChromeFrameComponent}
      <WindowChromeFrameComponent
        ontitlebaroffsetchange={(offset) => {
          titlebarOffsetPx = offset;
        }}
      >
        <AppShellComponent>
          {@render children?.()}
        </AppShellComponent>
        {#if ThemeFabComponent}
          <ThemeFabComponent dimmed={typingActivity.isTyping} topInsetPx={titlebarOffsetPx} />
        {/if}
      </WindowChromeFrameComponent>
    {:else}
      <AppShellComponent>
        {@render children?.()}
      </AppShellComponent>
      {#if ThemeFabComponent}
        <ThemeFabComponent dimmed={typingActivity.isTyping} topInsetPx={titlebarOffsetPx} />
      {/if}
    {/if}
  {/if}
  {#if !splashDone}
    <SplashScreen progress={initProgress} exiting={splashExiting} />
  {/if}
</div>
