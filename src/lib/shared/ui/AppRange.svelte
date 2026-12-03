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
  import type { HTMLInputAttributes } from 'svelte/elements';

  interface Props extends Omit<HTMLInputAttributes, 'value' | 'type' | 'oninput'> {
    value?: number;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    class?: string;
    oninput?: (val: number) => void;
    onchange?: (event: Event) => void;
    [key: string]: unknown;
  }

  let {
    value = $bindable(0),
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
    class: className = '',
    oninput,
    onchange,
    ...rest
  }: Props = $props();

  let inputEl = $state<HTMLInputElement | null>(null);

  // Enforce min/max/step BEFORE assigning value so HTML5 range step-snapping
  // never clamps fractional ranges like min=0.5 max=2.0 step=0.1 down to 1.5.
  $effect(() => {
    if (!inputEl) return;
    inputEl.min = String(Number(min ?? 0));
    inputEl.max = String(Number(max ?? 100));
    inputEl.step = String(Number(step ?? 1));
    inputEl.value = String(value);
  });

  function handleInput(e: Event) {
    const target = e.target as HTMLInputElement;
    const num = Number(target.value);
    value = num;
    oninput?.(num);
  }
</script>

<input
  bind:this={inputEl}
  type="range"
  min={Number(min ?? 0)}
  max={Number(max ?? 100)}
  step={Number(step ?? 1)}
  value={value}
  disabled={Boolean(disabled)}
  class={[
    'w-full h-2 bg-tt-surface-3 rounded-lg appearance-none cursor-pointer accent-tt-primary disabled:opacity-50 disabled:cursor-not-allowed transition-opacity',
    className,
  ].filter(Boolean).join(' ')}
  oninput={handleInput}
  onchange={onchange}
  {...rest}
/>
