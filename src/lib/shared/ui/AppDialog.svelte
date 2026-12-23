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
  import { portal } from '#lib/shared/actions/portal.svelte.js';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';
  import { X as PhX } from 'phosphor-svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    opened?: boolean;
    isOpen?: boolean;
    title?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    maxWidth?: string;
    panelClass?: string;
    showCloseButton?: boolean;
    onbackdropClick?: () => void;
    onclose?: () => void;
    portalTarget?: boolean | string | HTMLElement;
    children?: Snippet;
    titleSlot?: Snippet;
    buttonsSlot?: Snippet;
    [key: string]: unknown;
  }

  let {
    opened = false,
    isOpen,
    title = '',
    size = 'md',
    maxWidth = '',
    panelClass = '',
    showCloseButton = false,
    onbackdropClick,
    onclose,
    portalTarget = true,
    children,
    titleSlot,
    buttonsSlot,
  }: Props = $props();

  const t = i18n.t;
  const isOpened = $derived(Boolean(opened || isOpen));
  const handleBackdropClick = () => {
    if (onbackdropClick) onbackdropClick();
    else if (onclose) onclose();
  };

  const sizeClass = $derived(
    maxWidth
      ? `w-[96vw] ${maxWidth}`
      : size === 'sm'
        ? 'w-[92vw] sm:w-[24rem] max-w-md'
        : size === 'lg'
          ? 'w-[94vw] sm:w-[38rem] max-w-2xl'
          : size === 'xl'
            ? 'w-[96vw] sm:w-[46rem] max-w-3xl'
            : 'w-[92vw] sm:w-[28rem] max-w-lg'
  );

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && isOpened) {
      e.stopPropagation();
      handleBackdropClick();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpened}
  <div
    class="app-dialog-portal-root"
    use:portal={portalTarget}
    style="display: contents;"
  >
    <!-- Backdrop overlay -->
    <div
      class="fixed inset-x-0 bottom-0 top-[var(--tt-titlebar-offset,0px)] z-50 bg-black/60 dark:bg-black/75 flex items-center justify-center p-4 transition-opacity duration-200"
      onclick={(e) => {
        if (e.target === e.currentTarget) handleBackdropClick();
      }}
      role="presentation"
    >
      <!-- Dialog Surface Card -->
      <div
        role="dialog"
        aria-modal="true"
        class={[
          'card bg-tt-surface-elevated text-tt-text rounded-2xl shadow-2xl border border-tt-separator/50 flex flex-col overflow-hidden max-h-[calc(100dvh-var(--tt-titlebar-offset,0px)-2rem)] transition-transform duration-200 animate-fade-in',
          sizeClass,
          panelClass,
        ].filter(Boolean).join(' ')}
      >
        {#if title || titleSlot}
          <div class="px-5 pt-4 pb-3 border-b border-tt-separator/30 flex items-center justify-between gap-3 shrink-0">
            <h3 class="font-bold text-base sm:text-lg text-tt-text leading-tight min-w-0 break-words">
              {#if titleSlot}
                {@render titleSlot()}
              {:else}
                {title}
              {/if}
            </h3>
            {#if showCloseButton}
              <button
                type="button"
                class="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer shrink-0"
                aria-label={t('common.close')}
                onclick={handleBackdropClick}
              >
                <PhX class="w-4 h-4" weight="bold" aria-hidden="true" />
              </button>
            {/if}
          </div>
        {/if}

        <div class="px-5 py-4 overflow-y-auto overflow-x-hidden min-w-0 flex-1">
          {@render children?.()}
        </div>

        {#if buttonsSlot}
          <div class="px-5 py-3.5 border-t border-tt-separator/30 flex items-center justify-end gap-2.5 bg-black/5 dark:bg-white/5 shrink-0">
            {@render buttonsSlot()}
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
