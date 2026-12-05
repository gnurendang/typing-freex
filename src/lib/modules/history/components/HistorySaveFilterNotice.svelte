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
   * History Save Filter Active Status Strip (Stage 2 of History Save Filter UNIX Pipeline).
   * Pure `$props()` presentation component: flat Layer 2 semantic surface with
   * 3px `--tt-success` left accent, zero translucent emerald slop, and 44px CTA target.
   */

  import { SlidersHorizontal } from 'phosphor-svelte';
  import { AppButton } from '#lib/shared/ui/index.js';

  interface Props {
    summaryText: string;
    configureLabel: string;
    onconfigure: () => void;
  }

  let { summaryText, configureLabel, onconfigure }: Props = $props();
</script>

<div
  role="status"
  class="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-2 rounded-xl bg-tt-surface border border-tt-separator/45 border-l-[3px] border-l-tt-success [contain:layout_style]"
>
  <div class="flex items-center gap-2.5 min-w-0">
    <SlidersHorizontal class="w-4 h-4 text-tt-success shrink-0" aria-hidden="true" />
    <span class="text-sm font-medium text-tt-text tabular-nums truncate">
      {summaryText}
    </span>
  </div>
  <AppButton
    variant="ghost"
    size="small"
    class="min-h-[44px] px-3 text-sm font-semibold text-tt-primary shrink-0"
    onclick={onconfigure}
  >
    {configureLabel}
  </AppButton>
</div>
