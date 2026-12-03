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
  import type { HTMLButtonAttributes } from 'svelte/elements';

  interface Props extends HTMLButtonAttributes {
    active?: boolean;
    class?: string;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    active = false,
    class: className = '',
    onclick,
    children,
    type = 'button',
    ...rest
  }: Props = $props();
</script>

<button
  {type}
  aria-pressed={active}
  class={[
    'btn flex-1 text-center justify-center transition-[background-color,color,box-shadow,transform] duration-150 cursor-pointer text-xs sm:text-sm select-none whitespace-nowrap rounded-full px-3 py-1 font-medium inline-flex items-center active:scale-[0.98]',
    active
      ? 'bg-white text-black font-semibold shadow-xs'
      : 'text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5',
    className,
  ].filter(Boolean).join(' ')}
  {onclick}
  {...rest}
>
  {@render children?.()}
</button>
