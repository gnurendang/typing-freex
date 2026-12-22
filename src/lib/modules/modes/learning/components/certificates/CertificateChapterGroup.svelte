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
   * Grouped Chapter Certificate Section (Active Highest Tier + Preserved Tier I/II History).
   * Pure `$props()` component with flat `divide-y` progress history list.
   */
  import type { LearningCertificateDto } from '@/core/ipc/contracts';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton } from '#lib/shared/ui/index.js';
  import { Eye, Star } from 'phosphor-svelte';
  import type { CertificateChapterGroupViewModel } from '../../types/learning-ui.types.js';
  import CertificateMiniCard from './CertificateMiniCard.svelte';
  import CertificateTierSeal from '../CertificateTierSeal.svelte';

  interface Props {
    group: CertificateChapterGroupViewModel;
    chapterTitle: string;
    languageLabel: string;
    speedUnitLabel: string;
    oninspectcertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    group,
    chapterTitle,
    languageLabel,
    speedUnitLabel,
    oninspectcertificate,
  }: Props = $props();

  const { t } = useI18n();
</script>

<section
  class="flex flex-col gap-3.5 [contain:layout_style]"
  aria-label={chapterTitle}
>
  <CertificateMiniCard
    vm={group.activeCard}
    {chapterTitle}
    {languageLabel}
    {speedUnitLabel}
    oninspect={() => oninspectcertificate(group.activeCertificate)}
  />

  {#if group.historyItems.length > 0}
    <div class="rounded-xl border border-tt-separator/45 bg-tt-surface px-4 py-3 flex flex-col gap-2">
      <div class="flex items-baseline justify-between gap-2 pb-1.5 border-b border-tt-separator/30">
        <h3 class="text-[0.8125rem] font-bold text-tt-text">
          {t('learning.certificates.historyHeading')}
        </h3>
        <span class="text-[0.8125rem] text-tt-text-secondary tabular-nums">
          {group.historyItems.length}
        </span>
      </div>

      <ul class="divide-y divide-tt-separator/30 m-0 p-0 list-none">
        {#each group.historyItems as item, idx (item.certificateId)}
          {@const histCert = group.historyCertificates[idx]}
          <li
            class="py-2.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            data-cert-tier={item.tier}
            style:--cert-frame={`var(--tt-cert-${item.tier}-frame)`}
            style:--cert-rule={`var(--tt-cert-${item.tier}-rule)`}
            style:--cert-seal-bg={`var(--tt-cert-${item.tier}-seal-bg)`}
            style:--cert-seal-fg={`var(--tt-cert-${item.tier}-seal-fg)`}
            style:--cert-ribbon={`var(--tt-cert-${item.tier}-ribbon)`}
            style:--cert-star={`var(--tt-cert-${item.tier}-star)`}
          >
            <div class="flex items-start gap-3 min-w-0 flex-1">
              <CertificateTierSeal
                tier={item.tier}
                class="w-7 h-8 mt-0.5 shrink-0"
                ariaLabel={t(item.sealSubtitleKey)}
              />

              <div class="flex flex-col gap-0.5 min-w-0">
                <div class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span class="text-[0.8125rem] font-bold text-tt-text">
                    {t('learning.certificates.tierRankBadge', {
                      rank: item.romanRank,
                      tier: t(item.titleKey),
                    })}
                  </span>
                  <span class="inline-flex items-center gap-0.5" aria-hidden="true">
                    {#each [1, 2, 3] as starIdx (starIdx)}
                      <Star
                        class={[
                          'w-3 h-3',
                          starIdx <= item.filledStars ? 'tf-cert-star' : 'tf-cert-star-empty',
                        ].join(' ')}
                        weight={starIdx <= item.filledStars ? 'fill' : 'regular'}
                      />
                    {/each}
                  </span>
                  <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
                    · {t('learning.certificates.historyBadge')}
                  </span>
                </div>

                <div class="text-[0.8125rem] font-mono tabular-nums text-tt-text-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span class="font-semibold text-tt-text">{item.speedValue} {speedUnitLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.accuracyRounded}%</span>
                  {#if item.maxStars !== null && item.earnedStars !== null}
                    <span aria-hidden="true">·</span>
                    <span>{item.earnedStars}/{item.maxStars}★</span>
                  {/if}
                  <span aria-hidden="true">·</span>
                  <span>{item.issuedDateText}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.serial}</span>
                </div>
              </div>
            </div>

            {#if histCert}
              <AppButton
                variant="tonal"
                size="small"
                inline={true}
                class="min-h-[44px] shrink-0 self-end sm:self-center"
                aria-label={t('learning.certificates.historyInspectAria', {
                  tier: t(item.titleKey),
                  chapter: chapterTitle,
                })}
                onclick={() => oninspectcertificate(histCert)}
              >
                <Eye class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('learning.certificates.viewButton')}</span>
              </AppButton>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}
</section>
