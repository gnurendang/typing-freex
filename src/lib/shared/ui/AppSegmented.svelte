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
    raised?: boolean;
    rounded?: boolean;
    strong?: boolean;
    outline?: boolean;
    wrap?: boolean;
    class?: string;
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    raised = false,
    rounded = true,
    strong = true,
    outline = false,
    wrap = false,
    class: className = '',
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    wrap ? 'flex flex-wrap items-center p-1 gap-1' : 'inline-flex items-center p-1 gap-1',
    rounded ? 'rounded-full' : 'rounded-xl',
    raised ? 'shadow-md' : 'shadow-2xs',
    strong ? 'bg-tt-surface-2' : 'bg-transparent',
    outline ? 'border border-tt-separator' : 'border-0',
    className,
  ].filter(Boolean).join(' ')}
  role="group"
  {...rest}
>
  {@render children?.()}
</div>
