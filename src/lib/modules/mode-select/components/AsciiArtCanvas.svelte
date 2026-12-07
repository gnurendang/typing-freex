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
   * Pure 4-Layer Phosphor ASCII Art Renderer (`AsciiArtCanvas.svelte`).
   * Renders the untouched 128x42 ASCII illustrations from `ascii-art-data.ts`
   * using semantic status tokens with zero sub-13px HUD text, zero synthetic dots,
   * and zero idle animation loops.
   */
  import { ART, COLS, ROWS, type AsciiMode } from './ascii-art-data';

  interface Props {
    mode: AsciiMode;
  }

  let { mode }: Props = $props();

  const art = $derived(ART[mode]);
</script>

<div
  class="ascii-art-wrap ascii-{mode}"
  style="--ascii-cols: {COLS}; --ascii-rows: {ROWS};"
  aria-hidden="true"
>
  <div class="ascii-fit">
    <div class="ascii-stage">
      <pre class="ascii-pre ascii-layer ascii-dim">{art.dim}</pre>
      <pre class="ascii-pre ascii-layer ascii-mid">{art.mid}</pre>
      <pre class="ascii-pre ascii-layer ascii-hot">{art.hot}</pre>
      <pre class="ascii-pre ascii-layer ascii-acc">{art.acc}</pre>
    </div>
  </div>
</div>

<style>
  .ascii-art-wrap {
    --ascii-c: var(--tt-primary);
    --ascii-a: var(--color-status-orange);
    position: relative;
    width: 100%;
    height: 100%;
    aspect-ratio: 128 / 70;
    overflow: hidden;
    border-radius: inherit;
    color: var(--ascii-c);
    contain: paint layout;
  }

  .ascii-fit {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    container-type: size;
    contain: strict;
  }

  .ascii-stage {
    position: relative;
    flex: none;
    font-size: 0.34rem;
    font-size: min(
      calc(100cqw / (var(--ascii-cols) * 0.61)),
      calc(100cqh / var(--ascii-rows))
    );
    line-height: 1;
    width: calc(var(--ascii-cols) * 1ch);
    height: calc(var(--ascii-rows) * 1em);
    transform: translateZ(0);
  }

  .ascii-pre {
    font-family:
      'OTTE Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
      'Liberation Mono', 'DejaVu Sans Mono', monospace;
    font-size: inherit;
    line-height: 1;
    letter-spacing: 0;
    white-space: pre;
    margin: 0;
    padding: 0;
    font-weight: 500;
    user-select: none;
    text-shadow: none !important;
    filter: none !important;
  }

  .ascii-layer {
    position: absolute;
    top: 0;
    left: 0;
    color: var(--ascii-c);
    transform: translateZ(0);
  }

  .ascii-dim {
    opacity: 0.38;
  }

  .ascii-mid {
    opacity: 0.72;
  }

  .ascii-hot {
    opacity: 1;
    font-weight: 700;
  }

  .ascii-acc {
    color: var(--ascii-a);
    opacity: 1;
    font-weight: 800;
  }

  :global(.ascii-classic),
  :global(.ascii-arena) {
    --ascii-c: var(--tt-primary);
    --ascii-a: var(--color-status-orange);
  }

  :global(.ascii-learning) {
    --ascii-c: var(--color-status-indigo);
    --ascii-a: var(--color-status-blue);
  }

  :global(.ascii-games) {
    --ascii-c: var(--color-status-green);
    --ascii-a: var(--color-status-pink);
  }
</style>
