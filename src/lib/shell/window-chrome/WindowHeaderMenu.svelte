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
   * Bottles-Inspired Window Header Hamburger Popover Menu.
   * - Portal-mounted (`use:portal`) outside `.tf-window-frame` overflow bounds
   * - Pure Layer 3 elevated surface (`--tt-menu-*` tokens), zero blur, zero transition-all, >= 0.8125rem text
   * - Full keyboard accessibility (ArrowUp, ArrowDown, Home, End, Escape, Tab)
   */
  import { tick } from 'svelte';
  import { ArrowCircleUp, Info } from 'phosphor-svelte';
  import { portal } from '#lib/shared/actions/portal.svelte.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type {
    WindowHeaderMenuActionId,
    WindowHeaderMenuItem,
  } from './logic/window-menu-presenter.js';

  interface Props {
    opened: boolean;
    items: readonly WindowHeaderMenuItem[];
    anchorEl: HTMLButtonElement | null;
    onselect: (id: WindowHeaderMenuActionId) => void;
    onclose: () => void;
  }

  let { opened, items, anchorEl, onselect, onclose }: Props = $props();

  const { t } = useI18n();
  let menuEl = $state<HTMLDivElement | null>(null);
  let posRightPx = $state(12);
  let posTopPx = $state(42);

  function syncMenuPosition() {
    if (typeof window === 'undefined' || !anchorEl) return;
    const rect = anchorEl.getBoundingClientRect();
    posTopPx = Math.round(rect.bottom + 6);
    const fromRight = Math.max(8, Math.round(window.innerWidth - rect.right));
    posRightPx = fromRight;
  }

  function getFocusableButtons(): HTMLButtonElement[] {
    if (!menuEl) return [];
    return Array.from(
      menuEl.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)'),
    );
  }

  $effect(() => {
    if (!opened) return;
    syncMenuPosition();
    void tick().then(() => {
      const buttons = getFocusableButtons();
      buttons[0]?.focus();
    });
  });

  function handleWindowPointerDown(e: PointerEvent) {
    if (!opened) return;
    const target = e.target as Node | null;
    if (!target) return;
    if (menuEl?.contains(target) || anchorEl?.contains(target)) return;
    onclose();
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (!opened) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onclose();
      anchorEl?.focus();
      return;
    }
    if (e.key === 'Tab') {
      onclose();
    }
  }

  function handleMenuKeydown(e: KeyboardEvent) {
    const buttons = getFocusableButtons();
    if (buttons.length === 0) return;
    const currentIndex = buttons.findIndex((b) => b === document.activeElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = currentIndex < 0 ? 0 : (currentIndex + 1) % buttons.length;
      buttons[next]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = currentIndex <= 0 ? buttons.length - 1 : currentIndex - 1;
      buttons[prev]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      buttons[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      buttons[buttons.length - 1]?.focus();
    }
  }

  function shouldRenderDividerBefore(index: number): boolean {
    if (index === 0) return false;
    return items[index - 1]?.group !== items[index]?.group;
  }
</script>

<svelte:window
  onpointerdown={handleWindowPointerDown}
  onkeydown={handleWindowKeydown}
  onresize={syncMenuPosition}
/>

{#if opened}
  <div use:portal={true} style="display: contents;">
    <div
      bind:this={menuEl}
      id="window-header-menu"
      role="menu"
      aria-label={t('windowMenu.menuAria')}
      tabindex="-1"
      class="fixed z-[75] w-[268px] max-w-[calc(100vw-16px)] rounded-xl bg-[var(--tt-menu-bg)] border border-[var(--tt-menu-border)] shadow-lg p-1.5 select-none [contain:layout_style] animate-fade-in"
      style="top: {posTopPx}px; right: {posRightPx}px;"
      onkeydown={handleMenuKeydown}
    >
      {#each items as item, idx (item.id)}
        {#if shouldRenderDividerBefore(idx)}
          <div
            role="separator"
            class="my-1.5 border-t border-[var(--tt-menu-divider)]"
          ></div>
        {/if}

        <button
          type="button"
          role="menuitem"
          disabled={item.disabled}
          data-window-menu-item={item.id}
          class="w-full min-h-[40px] px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-left text-[0.8125rem] font-medium text-tt-text hover:bg-[var(--tt-menu-hover)] focus-visible:bg-[var(--tt-menu-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring disabled:opacity-40 disabled:cursor-not-allowed motion-safe:transition-colors duration-100 cursor-pointer"
          onclick={() => {
            if (!item.disabled) onselect(item.id);
          }}
        >
          <span class="min-w-0 flex items-center gap-2.5">
            {#if item.id === 'check-updates'}
              <ArrowCircleUp
                class={[
                  'w-4 h-4 shrink-0',
                  item.hasUpdateDot ? 'text-tt-primary' : 'text-tt-text-secondary',
                ].join(' ')}
                weight={item.hasUpdateDot ? 'fill' : 'bold'}
                aria-hidden="true"
              />
            {:else}
              <Info class="w-4 h-4 shrink-0 text-tt-text-secondary" weight="bold" aria-hidden="true" />
            {/if}
            <span class="leading-snug">{t(item.labelKey)}</span>
          </span>

          {#if item.statusText}
            <span class="shrink-0 text-[0.8125rem] font-semibold tabular-nums text-tt-primary">
              {item.statusText}
            </span>
          {/if}
        </button>
      {/each}
    </div>
  </div>
{/if}
