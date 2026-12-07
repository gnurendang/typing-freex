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
   * Stage 4a — Flat Architectural Mode Select Header (`ModeSelectHeader.svelte`).
   * Pure $props() presentation component: zero store imports, zero decorative badges,
   * min 44px touch target, and >= 0.8125rem (13px) typography.
   */
  import { ArrowLeft } from 'phosphor-svelte';
  import type { ModeSelectHeaderViewModel } from '../types/mode-select.types.js';

  interface Props {
    viewModel: ModeSelectHeaderViewModel;
    onback: () => void;
  }

  let { viewModel, onback }: Props = $props();
</script>

<header class="mode-header">
  <div class="mode-header__left">
    <button
      type="button"
      data-mode-select-back="true"
      class="mode-back-btn"
      aria-label={viewModel.backLabel}
      onclick={onback}
    >
      <ArrowLeft class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
      <span class="hidden min-[400px]:inline">{viewModel.backLabel}</span>
    </button>
  </div>

  <h1 class="mode-header__title">{viewModel.title}</h1>

  <div class="mode-header__right" aria-hidden="true"></div>
</header>
