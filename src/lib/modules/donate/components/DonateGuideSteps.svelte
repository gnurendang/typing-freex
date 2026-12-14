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
   * Pure `$props()` Ordered Donation Guide (`DonateGuideSteps.svelte`).
   * Renders the 3-step Trakteer checkout & QRIS flow in a single borderless surface panel
   * separated by 1px hairlines (no nested card cages, no decorative chips, >= 13px text).
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { DonateGuideStep } from '../types/donate-ui.types.js';

  interface Props {
    steps: readonly DonateGuideStep[];
  }

  let { steps }: Props = $props();

  const { t } = useI18n();
</script>

<section aria-label={t('donate.guideTitle')}>
  <h5 class="text-sm sm:text-base font-semibold text-tt-text leading-snug mb-2 px-1">
    {t('donate.guideTitle')}
  </h5>

  <ol
    class="rounded-xl bg-[var(--tt-donate-panel-bg)] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-tt-separator/35"
  >
    {#each steps as step (step.number)}
      <li class="px-3.5 py-3 flex flex-col gap-1 min-w-0">
        <div class="flex items-baseline gap-1.5">
          <span
            class="font-mono tabular-nums text-[0.8125rem] font-semibold text-tt-primary shrink-0"
            aria-hidden="true"
          >
            {step.number}.
          </span>
          <span class="text-[0.8125rem] font-semibold text-tt-text leading-snug">
            {t(step.titleKey)}
          </span>
        </div>
        <p class="text-[0.8125rem] text-[var(--tt-donate-text-muted)] leading-snug">
          {t(step.descriptionKey)}
        </p>
      </li>
    {/each}
  </ol>
</section>
