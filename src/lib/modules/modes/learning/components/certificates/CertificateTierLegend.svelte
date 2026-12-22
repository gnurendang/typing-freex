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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppCard } from '#lib/shared/ui/index.js';
  import { Certificate, Star } from 'phosphor-svelte';
  import type { CertificateLegendItemViewModel } from '../../types/learning-ui.types.js';
  import CertificateTierSeal from '../CertificateTierSeal.svelte';

  interface Props {
    items: readonly CertificateLegendItemViewModel[];
    totalEarned: number;
    certifiedChapters?: number;
  }

  let { items, totalEarned, certifiedChapters }: Props = $props();

  const { t } = useI18n();
</script>

<AppCard padding="p-4 sm:p-5">
  <div class="flex flex-col gap-4">
    <div class="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
      <div class="flex flex-col gap-1 min-w-0">
        <h1 class="text-xl sm:text-2xl font-bold text-tt-text tracking-tight">
          {t('learning.certificates.tierLegendTitle')}
        </h1>
        <p class="text-sm text-tt-text-secondary leading-relaxed max-w-[65ch]">
          {t('learning.certificates.tierLegendDesc')}
        </p>
      </div>

      <div class="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-mono font-semibold text-tt-text shrink-0 tabular-nums self-start sm:self-center">
        <span class="inline-flex items-center gap-1.5">
          <Certificate class="w-4 h-4 text-tt-text-accent shrink-0" weight="fill" aria-hidden="true" />
          <span>
            {certifiedChapters !== undefined
              ? t('learning.certificates.chaptersCertified', { count: certifiedChapters })
              : t('learning.certificates.statsTotal', { count: totalEarned })}
          </span>
        </span>
        {#if certifiedChapters !== undefined && totalEarned !== certifiedChapters}
          <span class="text-tt-text-secondary font-normal" aria-hidden="true">·</span>
          <span class="text-tt-text-secondary text-[0.8125rem] font-medium">
            {t('learning.certificates.milestonesTotal', { count: totalEarned })}
          </span>
        {/if}
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-tt-separator/35 border-t border-tt-separator/35 pt-3.5">
      {#each items as item (item.tier)}
        <div
          class="flex items-start gap-3 py-2.5 md:py-0 md:px-4 first:pt-0 md:first:pl-0 last:pb-0 md:last:pr-0"
          data-cert-tier={item.tier}
          style:--cert-frame={`var(--tt-cert-${item.tier}-frame)`}
          style:--cert-rule={`var(--tt-cert-${item.tier}-rule)`}
          style:--cert-seal-bg={`var(--tt-cert-${item.tier}-seal-bg)`}
          style:--cert-seal-fg={`var(--tt-cert-${item.tier}-seal-fg)`}
          style:--cert-ribbon={`var(--tt-cert-${item.tier}-ribbon)`}
          style:--cert-star={`var(--tt-cert-${item.tier}-star)`}
        >
          <CertificateTierSeal tier={item.tier} class="w-9 h-10 mt-0.5" />
          <div class="flex flex-col gap-1 min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <span class="text-sm font-bold text-tt-text leading-snug">
                {t('learning.certificates.tierRankBadge', {
                  rank: item.romanRank,
                  tier: t(item.titleKey),
                })}
              </span>
              <span class="text-sm font-mono font-bold text-tt-text-secondary tabular-nums shrink-0">
                {item.count}
              </span>
            </div>
            <div class="inline-flex items-center gap-0.5" aria-hidden="true">
              {#each [1, 2, 3] as starIdx (starIdx)}
                <Star
                  class={[
                    'w-3.5 h-3.5',
                    starIdx <= item.filledStars
                      ? 'tf-cert-star'
                      : 'tf-cert-star-empty',
                  ].join(' ')}
                  weight={starIdx <= item.filledStars ? 'fill' : 'regular'}
                />
              {/each}
            </div>
            <p class="text-[0.8125rem] text-tt-text-secondary leading-snug">
              {t(item.criteriaShortKey)}
            </p>
          </div>
        </div>
      {/each}
    </div>
  </div>
</AppCard>
