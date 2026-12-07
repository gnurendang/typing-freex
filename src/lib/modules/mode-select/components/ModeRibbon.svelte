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
   * Stage 4c — Pure $props() Edge-Docked PS2 Chevron Ribbon (`ModeRibbon.svelte`).
   * Zero store imports, zero decorative status capsules, LTR-readable text across
   * both left- and right-staggered blades, and unified unbroken chevron geometry.
   */
  import './ModeRibbon.css';
  import {
    BookOpen,
    CaretLeft,
    CaretRight,
    GameController,
    Keyboard,
    LockSimple,
  } from 'phosphor-svelte';
  import AsciiArtCanvas from './AsciiArtCanvas.svelte';
  import type { ModeRibbonViewModel } from '../types/mode-select.types.js';

  interface Props {
    viewModel: ModeRibbonViewModel;
    onselect: () => void;
    onfocus: () => void;
  }

  let { viewModel, onselect, onfocus }: Props = $props();
</script>

<div
  class={[
    'mode-ribbon',
    `mode-ribbon--${viewModel.key}`,
    `mode-ribbon--stagger-${viewModel.stagger}`,
    !viewModel.available ? 'mode-ribbon--locked' : '',
    viewModel.focusState === 'focused' ? 'mode-ribbon--focused' : '',
    viewModel.focusState === 'flash' ? 'mode-ribbon--flash' : '',
  ]
    .filter(Boolean)
    .join(' ')}
  style="--ribbon-accent: {viewModel.accentVar};"
  role="button"
  tabindex={0}
  aria-label={viewModel.ariaLabel}
  aria-disabled={!viewModel.available ? 'true' : undefined}
  onclick={onselect}
  onfocus={onfocus}
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      onselect();
    }
  }}
>
  <div class="mode-ribbon__frame">
    <div class="mode-ribbon__surface">
      <!-- Docked Edge Accent Rail -->
      <span class="mode-ribbon__edge-rail" aria-hidden="true"></span>

      <!-- Primary Info Block (Always LTR-aligned for effortless scanning) -->
      <div class="mode-ribbon__info">
        <div class="mode-ribbon__icon" aria-hidden="true">
          {#if viewModel.key === 'classic'}
            <Keyboard class="w-6 h-6 sm:w-7 sm:h-7" weight="fill" />
          {:else if viewModel.key === 'learning'}
            <BookOpen class="w-6 h-6 sm:w-7 sm:h-7" weight="fill" />
          {:else}
            <GameController class="w-6 h-6 sm:w-7 sm:h-7" weight="fill" />
          {/if}
        </div>

        <div class="mode-ribbon__text">
          <div class="mode-ribbon__header-line">
            <h2 class="mode-ribbon__title">{viewModel.title}</h2>
            {#if viewModel.statusLabel}
              <span class="mode-ribbon__status-note">
                <LockSimple class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                <span>{viewModel.statusLabel}</span>
              </span>
            {/if}
          </div>
          <p class="mode-ribbon__subtitle">{viewModel.subtitle}</p>
          <p class="mode-ribbon__desc">{viewModel.description}</p>
        </div>
      </div>

      <!-- Integrated Art Bay + Chevron Directional Cue -->
      <div class="mode-ribbon__tail">
        <div class="mode-ribbon__preview">
          <AsciiArtCanvas mode={viewModel.asciiMode} />
        </div>
        <span class="mode-ribbon__tip-cue" aria-hidden="true">
          {#if viewModel.stagger === 'right'}
            <CaretLeft class="w-5 h-5" weight="bold" />
          {:else}
            <CaretRight class="w-5 h-5" weight="bold" />
          {/if}
        </span>
      </div>
    </div>
  </div>
</div>
