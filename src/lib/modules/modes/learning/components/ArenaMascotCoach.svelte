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
  import type { MascotCoachState } from '@/core/learning/mascot-coach';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge } from '#lib/shared/ui/index.js';
  import { ArrowRight, Hand } from 'phosphor-svelte';
  import {
    resolveMoodAccentClass,
    resolveMoodBadgeVariant,
  } from '../logic/learning-ui-presenter.js';

  interface Props {
    coach: MascotCoachState;
    collapsed?: boolean;
    ontogglecollapse?: () => void;
  }

  let {
    coach,
    collapsed = false,
    ontogglecollapse,
  }: Props = $props();

  const { t } = useI18n();
</script>

<aside
  class="rounded-2xl bg-tt-surface px-4 py-3 flex flex-col gap-2.5 [contain:layout_style]"
  aria-label={t('learning.mascot.regionAria')}
>
  <div class="flex flex-col md:flex-row md:items-center justify-between gap-3">
    <!-- Left: Vector Mascot "Kibo" + Contextual Instruction -->
    <div class="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
      <div
        class={[
          'w-12 h-12 rounded-xl bg-tt-surface-2 flex items-center justify-center shrink-0',
          resolveMoodAccentClass(coach.mood),
        ].join(' ')}
        aria-hidden="true"
      >
        <!-- Flat Vector Mechanical Keycap Mascot ("Kibo") -->
        <svg viewBox="0 0 48 48" class="w-10 h-10" fill="none">
          <!-- Keycap outer body -->
          <rect
            x="5"
            y="8"
            width="38"
            height="34"
            rx="9"
            fill="var(--tt-surface-elevated)"
            stroke="currentColor"
            stroke-width="2.2"
          />
          <!-- Keycap top dish -->
          <rect
            x="9"
            y="11"
            width="30"
            height="24"
            rx="6"
            fill="var(--tt-surface)"
          />
          <!-- Antenna stem -->
          <line x1="24" y1="8" x2="24" y2="4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          <circle cx="24" cy="3.5" r="2.2" fill="currentColor" />

          <!-- Facial expression per mood -->
          {#if coach.mood === 'celebrating' || coach.mood === 'streak'}
            <path d="M16 21 Q18.5 18 21 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
            <path d="M27 21 Q29.5 18 32 21" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
            <path d="M18 26.5 Q24 31 30 26.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
          {:else if coach.mood === 'recovery'}
            <circle cx="18.5" cy="21" r="2" fill="currentColor" />
            <circle cx="29.5" cy="21" r="2" fill="currentColor" />
            <path d="M19 28 Q24 26 29 28" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
          {:else if coach.mood === 'milestone'}
            <circle cx="18.5" cy="20.5" r="2.1" fill="currentColor" />
            <path d="M27 20.5 L31.5 20.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
            <path d="M19 26.5 Q24 29.5 29 26.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
          {:else}
            <circle cx="18.5" cy="20.5" r="2.1" fill="currentColor" />
            <circle cx="29.5" cy="20.5" r="2.1" fill="currentColor" />
            <path d="M20 27 L28 27" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" />
          {/if}
        </svg>
      </div>

      <div class="min-w-0 flex-1 flex flex-col gap-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-bold tracking-tight text-tt-text">
            {t('learning.mascot.name')}
          </span>
          <AppBadge variant={resolveMoodBadgeVariant(coach.mood)} size="sm">
            {t(coach.headlineKey, coach.headlineParams)}
          </AppBadge>
          <span class="text-xs text-tt-text-secondary hidden sm:inline">
            · {t(coach.chapterToneKey)}
          </span>
        </div>

        {#if !collapsed}
          <p class="text-xs sm:text-sm text-tt-text leading-snug">
            {t(coach.messageKey, coach.messageParams)}
          </p>
        {/if}
      </div>
    </div>

    <!-- Right: Live Finger Biomechanics Cue & Collapse Control -->
    <div class="flex items-center gap-2 shrink-0 justify-between md:justify-end">
      {#if coach.biomechanics}
        <div
          class="px-3 py-2 rounded-xl bg-tt-surface-2 flex items-center gap-2 text-xs"
          role="status"
          aria-live="polite"
        >
          <Hand class="w-4 h-4 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
          <div class="flex items-center gap-1.5 font-medium text-tt-text">
            <span>{t(`learning.mascot.fingers.${coach.biomechanics.fingerId}`)}</span>
            <span class="text-tt-text-secondary font-mono">({coach.biomechanics.homeAnchorKey}</span>
            <ArrowRight class="w-3 h-3 text-tt-text-secondary shrink-0" aria-hidden="true" />
            <span class="px-1.5 py-0.5 rounded bg-tt-surface-elevated font-mono font-bold text-tt-text">
              {coach.biomechanics.displayChar}
            </span>
            <span class="text-tt-text-secondary font-mono">)</span>
            {#if coach.biomechanics.requiresShift && coach.biomechanics.shiftHand}
              <AppBadge variant="muted" size="sm">
                + {t(`learning.mascot.shift.${coach.biomechanics.shiftHand}`)}
              </AppBadge>
            {/if}
          </div>
        </div>
      {/if}

      {#if ontogglecollapse}
        <button
          type="button"
          class="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-tt-surface-2 hover:bg-tt-surface-elevated text-tt-text-secondary hover:text-tt-text flex items-center justify-center cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-tt-primary"
          aria-expanded={!collapsed}
          aria-label={collapsed ? t('learning.mascot.expandAria') : t('learning.mascot.collapseAria')}
          onclick={ontogglecollapse}
        >
          {#if collapsed}
            <svg viewBox="0 0 16 16" class="w-4 h-4" fill="none" aria-hidden="true">
              <path d="M4 6 L8 10 L12 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          {:else}
            <svg viewBox="0 0 16 16" class="w-4 h-4" fill="none" aria-hidden="true">
              <path d="M4 10 L8 6 L12 10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          {/if}
        </button>
      {/if}
    </div>
  </div>
</aside>

