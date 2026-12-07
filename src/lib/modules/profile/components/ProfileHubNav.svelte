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
   * Profile Hub Navigation (Stage 4 UNIX Pipeline)
   * Flat semantic navigation cards for Achievements, Advancements, and Trophy Gallery.
   * Zero hardcoded hex colors, zero icon cages, zero non-interactive pills, GPU-only scaleX.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { CaretRight, Medal, Sparkle, Trophy } from 'phosphor-svelte';
  import type { ProfileHubCardViewModel } from '../types/profile-ui.types';

  interface Props {
    cards: readonly ProfileHubCardViewModel[];
    ariaLabel: string;
  }

  let { cards, ariaLabel }: Props = $props();

  const { t } = useI18n();

  function getTitleKey(id: ProfileHubCardViewModel['id']): string {
    if (id === 'achievements') return 'achievements.navAchievements';
    if (id === 'advancements') return 'achievements.navAdvancements';
    return 'achievements.navGallery';
  }

  function getDescKey(id: ProfileHubCardViewModel['id']): string {
    if (id === 'achievements') return 'achievements.achievementsDesc';
    if (id === 'advancements') return 'achievements.advancementsDesc';
    return 'achievements.galleryDesc';
  }
</script>

<nav aria-label={ariaLabel} class="grid grid-cols-1 md:grid-cols-3 gap-4 [contain:layout_style]">
  {#each cards as card (card.id)}
    {@const title = t(getTitleKey(card.id))}
    {@const desc = t(getDescKey(card.id))}
    {@const isComplete = card.percent >= 100}

    <a
      href={card.href}
      class="group p-5 rounded-2xl bg-tt-surface border border-tt-separator/45 hover:border-tt-primary/60 flex flex-col justify-between gap-4 no-underline motion-safe:transition-[border-color,transform] motion-safe:duration-150 motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary"
    >
      <div class="flex flex-col gap-3">
        <div class="flex items-center justify-between gap-3">
          {#if card.id === 'achievements'}
            <Trophy class="w-5 h-5 text-tt-primary shrink-0" aria-hidden="true" />
          {:else if card.id === 'advancements'}
            <Medal class="w-5 h-5 text-tt-primary shrink-0" aria-hidden="true" />
          {:else}
            <Sparkle class="w-5 h-5 text-tt-primary shrink-0" aria-hidden="true" />
          {/if}

          <span class="text-[0.8125rem] font-semibold tabular-nums text-tt-text-secondary">
            {#if card.id === 'gallery'}
              {card.primaryCounter} {t('achievements.showcaseSlot')}
            {:else}
              {card.primaryCounter}
            {/if}
          </span>
        </div>

        <div class="flex flex-col gap-1">
          <h3 class="font-bold text-base text-tt-text group-hover:text-tt-primary motion-safe:transition-colors duration-150">
            {title}
          </h3>
          <p class="text-[0.8125rem] text-tt-text-secondary line-clamp-2 leading-relaxed">
            {desc}
          </p>
        </div>
      </div>

      <div class="flex flex-col gap-2.5 pt-3.5 border-t border-tt-separator/30">
        <div
          class="w-full h-1.5 rounded-full bg-tt-surface-2 overflow-hidden"
          role="progressbar"
          aria-valuenow={card.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="{title} {card.percent}%"
        >
          <div
            class="w-full h-full rounded-full origin-left motion-safe:transition-transform duration-200 {isComplete
              ? 'bg-tt-success'
              : 'bg-tt-primary'}"
            style="transform: scaleX({card.ratio});"
          ></div>
        </div>

        <div class="flex items-center justify-between flex-wrap gap-2 text-[0.8125rem]">
          <span class="tabular-nums font-medium text-tt-text-secondary">
            {#if card.id === 'gallery'}
              {card.secondaryCounter} {t('achievements.trophiesCollected')}
            {:else}
              {card.percent}% {t('common.done')}
            {/if}
          </span>
          <span class="inline-flex items-center gap-1 font-semibold text-tt-text group-hover:text-tt-primary motion-safe:transition-colors duration-150 shrink-0">
            <span>{t('common.open')}</span>
            <CaretRight
              class="w-4 h-4 motion-safe:transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </a>
  {/each}
</nav>
