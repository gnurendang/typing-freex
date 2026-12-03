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
  import type { TileBoxWindow } from '@/core/learning/stage-instruction';
  import type { StageTypographySpec } from '@/core/learning/stage-typography';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    tileBoxWindow: TileBoxWindow;
    showStartTypingCallout: boolean;
    lastMistypedChar: string | null;
    errorFlashSeq: number;
    typography: StageTypographySpec;
  }

  let {
    tileBoxWindow,
    showStartTypingCallout,
    lastMistypedChar,
    errorFlashSeq,
    typography,
  }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="w-full flex flex-col items-center gap-1.5 [contain:layout_style]"
  style:--stage-tile-size={typography.tileSizeCss}
  style:--stage-tile-font={typography.tileFontSizeCss}
  style:--stage-tile-gap={typography.tileGapCss}
>
  <!-- 8-Tile Keycap Strip (Typing.com .screenIntro Parity — Cardless & Dynamically Scaled) -->
  <div class="tf-stage-tile-strip pt-7 pb-1 flex flex-wrap items-center justify-center">
    {#each tileBoxWindow.items as tile (tile.index)}
      {@const isActive = tile.status === 'active'}
      {@const hasActiveMistype = isActive && Boolean(lastMistypedChar)}
      <div class="relative flex flex-col items-center">
        {#if isActive}
          <div
            class={[
              'absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-tt-surface-elevated border border-tt-separator/70 text-xs font-semibold text-tt-text shadow-xs pointer-events-none transition-opacity duration-150',
              showStartTypingCallout && !hasActiveMistype ? 'opacity-100' : 'opacity-0',
            ].join(' ')}
            aria-hidden={!showStartTypingCallout || hasActiveMistype}
          >
            {t('learning.stageInstruction.startTypingCallout')}
            <span
              class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-tt-surface-elevated border-r border-b border-tt-separator/70"
              aria-hidden="true"
            ></span>
          </div>
        {/if}

        <div
          class={[
            'tf-stage-tile rounded-xl border-2 font-mono font-bold flex items-center justify-center select-none relative',
            hasActiveMistype
              ? `bg-status-red/15 text-status-red border-status-red ${errorFlashSeq % 2 === 0 ? 'tf-tile-error-shake-a' : 'tf-tile-error-shake-b'}`
              : isActive
                ? 'bg-tt-primary text-white border-tt-primary shadow-sm'
                : tile.status === 'correct'
                  ? 'bg-status-green/10 text-status-green border-status-green/35'
                  : tile.status === 'incorrect'
                    ? 'bg-status-red/15 text-status-red border-status-red/60'
                    : 'bg-tt-surface text-tt-text border-tt-separator/60',
          ].join(' ')}
        >
          <span>{tile.displayLabel}</span>

          {#if hasActiveMistype && lastMistypedChar}
            <span
              class="absolute -bottom-2.5 right-1 px-1 rounded bg-status-red text-white font-mono text-2xs font-bold leading-tight shadow-2xs"
            >
              {lastMistypedChar}
            </span>
          {/if}
        </div>
      </div>
    {/each}
  </div>

  {#if tileBoxWindow.totalPages > 1}
    <div class="text-2xs sm:text-xs font-mono text-tt-text-secondary tabular-nums">
      {t('learning.stageInstruction.tilePageProgress', {
        current: tileBoxWindow.pageIndex + 1,
        total: tileBoxWindow.totalPages,
      })}
    </div>
  {/if}
</div>
