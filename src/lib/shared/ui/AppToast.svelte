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
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLDivElement> {
    opened?: boolean;
    position?: 'left' | 'center' | 'right';
    class?: string;
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    opened = false,
    position = 'center',
    class: className = '',
    children,
    ...rest
  }: Props = $props();

  const positionClasses = $derived(
    position === 'left'
      ? 'left-6 bottom-6'
      : position === 'right'
        ? 'right-6 bottom-6'
        : 'left-1/2 -translate-x-1/2 bottom-6'
  );
</script>

{#if opened}
  <div
    role="status"
    aria-live="polite"
    class={[
      'fixed z-50 px-4 py-2.5 rounded-xl bg-black/85 dark:bg-white/90 text-white dark:text-black text-xs font-semibold shadow-xl border border-white/10 dark:border-black/10 animate-fade-in select-none flex items-center gap-2',
      positionClasses,
      className,
    ].filter(Boolean).join(' ')}
    {...rest}
  >
    {@render children?.()}
  </div>
{/if}
