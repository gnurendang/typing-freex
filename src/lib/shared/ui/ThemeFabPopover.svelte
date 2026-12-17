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
  import {
    Sun,
    Moon,
    Translate,
    CornersOut,
    CornersIn,
    House,
  } from "phosphor-svelte";

  interface Props {
    isOpen: boolean;
    isClosing: boolean;
    capsuleDirection: "up" | "down";
    isFullscreen: boolean;
    locale: string;
    theme: string;
    hubTooltip: string;
    quickMainMenuLabel: string;
    toggleFullscreenLabel: string;
    toggleLanguageLabel: string;
    themeTooltipText: string;
    onGoHome: () => void;
    onToggleFullscreen: () => void;
    onToggleLanguage: () => void;
    onToggleTheme: () => void;
  }

  let {
    isOpen,
    isClosing,
    capsuleDirection,
    isFullscreen,
    locale,
    theme,
    hubTooltip,
    quickMainMenuLabel,
    toggleFullscreenLabel,
    toggleLanguageLabel,
    themeTooltipText,
    onGoHome,
    onToggleFullscreen,
    onToggleLanguage,
    onToggleTheme,
  }: Props = $props();
</script>

{#if isOpen}
  <div
    id="fab-capsule-menu"
    class={[
      "fab-capsule absolute left-0 w-12 rounded-full py-2 px-1",
      capsuleDirection === "down"
        ? "top-14 fab-capsule-origin-top"
        : "bottom-14 fab-capsule-origin-bottom",
      "bg-tt-surface-elevated border-2 border-tt-text shadow-2xl",
      "flex flex-col items-center gap-2 z-10",
      isClosing
        ? capsuleDirection === "down"
          ? "fab-capsule-closing-down"
          : "fab-capsule-closing"
        : capsuleDirection === "down"
          ? "fab-capsule-opening-down"
          : "fab-capsule-opening",
    ].join(" ")}
    role="menu"
    aria-label={hubTooltip}
  >
    <button
      type="button"
      id="fab-action-home"
      role="menuitem"
      class="fab-sub-btn w-10 h-10 rounded-full flex items-center justify-center bg-tt-surface-2 hover:bg-tt-primary hover:text-white text-tt-text transition-colors cursor-pointer"
      title={quickMainMenuLabel}
      aria-label={quickMainMenuLabel}
      onclick={onGoHome}
    >
      <House class="w-4 h-4 pointer-events-none" weight="bold" />
    </button>

    <button
      type="button"
      id="fab-action-fullscreen"
      role="menuitem"
      class="fab-sub-btn w-10 h-10 rounded-full flex items-center justify-center bg-tt-surface-2 hover:bg-tt-primary hover:text-white text-tt-text transition-colors cursor-pointer"
      title={toggleFullscreenLabel}
      aria-label={toggleFullscreenLabel}
      onclick={onToggleFullscreen}
    >
      {#if isFullscreen}
        <CornersIn class="w-4 h-4 pointer-events-none" weight="bold" />
      {:else}
        <CornersOut class="w-4 h-4 pointer-events-none" weight="bold" />
      {/if}
    </button>

    <button
      type="button"
      id="fab-action-locale"
      role="menuitem"
      class="fab-sub-btn w-10 h-10 rounded-full flex flex-col items-center justify-center bg-tt-surface-2 hover:bg-tt-primary hover:text-white text-tt-text transition-colors cursor-pointer"
      title={toggleLanguageLabel}
      aria-label={toggleLanguageLabel}
      onclick={onToggleLanguage}
    >
      <Translate class="w-3.5 h-3.5 pointer-events-none" weight="bold" />
      <span
        class="text-[11px] font-mono font-black uppercase leading-none mt-0.5 pointer-events-none"
      >
        {locale}
      </span>
    </button>

    <button
      type="button"
      id="fab-action-theme"
      role="menuitem"
      class="fab-sub-btn w-10 h-10 rounded-full flex items-center justify-center bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text transition-colors cursor-pointer"
      title={themeTooltipText}
      aria-label={themeTooltipText}
      onclick={onToggleTheme}
    >
      {#if theme === "dark"}
        <Moon
          class="w-4 h-4 text-tt-primary pointer-events-none"
          weight="fill"
        />
      {:else}
        <Sun
          class="w-4 h-4 text-status-orange pointer-events-none"
          weight="fill"
        />
      {/if}
    </button>
  </div>
{/if}

<style>
  .fab-capsule-origin-bottom {
    transform-origin: bottom center;
  }

  .fab-capsule-origin-top {
    transform-origin: top center;
  }

  @media (prefers-reduced-motion: no-preference) {
    .fab-capsule-opening {
      animation: fab-capsule-up 200ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    .fab-capsule-closing {
      animation: fab-capsule-down 150ms ease-in forwards;
    }

    .fab-capsule-opening-down {
      animation: fab-capsule-open-down 200ms cubic-bezier(0.16, 1, 0.3, 1)
        forwards;
    }

    .fab-capsule-closing-down {
      animation: fab-capsule-close-down 150ms ease-in forwards;
    }

    .fab-sub-btn {
      animation: fab-item-pop 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
    }
  }

  @keyframes fab-capsule-up {
    from {
      opacity: 0;
      transform: translate3d(0, 18px, 0) scaleY(0.35);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0) scaleY(1);
    }
  }

  @keyframes fab-capsule-down {
    from {
      opacity: 1;
      transform: translate3d(0, 0, 0) scaleY(1);
    }
    to {
      opacity: 0;
      transform: translate3d(0, 20px, 0) scaleY(0.3);
    }
  }

  @keyframes fab-capsule-open-down {
    from {
      opacity: 0;
      transform: translate3d(0, -18px, 0) scaleY(0.35);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0) scaleY(1);
    }
  }

  @keyframes fab-capsule-close-down {
    from {
      opacity: 1;
      transform: translate3d(0, 0, 0) scaleY(1);
    }
    to {
      opacity: 0;
      transform: translate3d(0, -20px, 0) scaleY(0.3);
    }
  }

  @keyframes fab-item-pop {
    from {
      opacity: 0;
      transform: translate3d(0, 8px, 0) scale(0.8);
    }
    to {
      opacity: 1;
      transform: translate3d(0, 0, 0) scale(1);
    }
  }
</style>
