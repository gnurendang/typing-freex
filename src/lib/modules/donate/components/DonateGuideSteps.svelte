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
   * Presents the official 3-step Trakteer checkout & QRIS flow in plain editorial typography
   * without nested card boxes, decorative chips, or sub-13px fonts.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { DonateGuideStep } from '../logic/donate-presenter.js';

  interface Props {
    steps: readonly DonateGuideStep[];
  }

  let { steps }: Props = $props();

  const { t } = useI18n();
</script>

<section aria-label={t('donate.guideTitle')} class="pt-4">
  <h4 class="text-sm sm:text-base font-semibold text-tt-text leading-snug mb-2.5">
    {t('donate.guideTitle')}
  </h4>

  <ol class="flex flex-col gap-2.5">
    {#each steps as step (step.number)}
      <li class="flex items-start gap-3">
        <span
          class="font-mono tabular-nums text-[0.8125rem] font-semibold text-tt-primary w-5 shrink-0 pt-0.5"
          aria-hidden="true"
        >
          {step.number}.
        </span>
        <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed min-w-0 flex-1">
          <span class="font-semibold text-tt-text">{t(step.titleKey)}</span> <span>{t(step.descriptionKey)}</span>
        </p>
      </li>
    {/each}
  </ol>
</section>
