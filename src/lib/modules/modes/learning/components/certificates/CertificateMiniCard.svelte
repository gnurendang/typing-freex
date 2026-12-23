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
  import { AppButton } from '#lib/shared/ui/index.js';
  import { Eye, Star } from 'phosphor-svelte';
  import type { CertificateMiniCardViewModel } from '../../types/learning-ui.types.js';
  import CertificateTierSeal from '../CertificateTierSeal.svelte';

  interface Props {
    vm: CertificateMiniCardViewModel;
    chapterTitle: string;
    languageLabel: string;
    speedUnitLabel: string;
    oninspect: () => void;
  }

  let {
    vm,
    chapterTitle,
    languageLabel,
    speedUnitLabel,
    oninspect,
  }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="flex flex-col gap-2.5 [contain:layout_style_paint]"
  style="content-visibility: auto; contain-intrinsic-size: auto 320px;"
>
  <!-- Clickable 16:9 Archival Miniature Certificate -->
  <button
    type="button"
    class="tf-cert-mini-card text-left cursor-pointer"
    data-cert-tier={vm.tier}
    aria-label={t('learning.certificates.documentAria', {
      tier: t(vm.titleKey),
      chapter: chapterTitle,
    })}
    onclick={oninspect}
  >
    <div class="tf-cert-mini-inner">
      <!-- Mini Top Masthead -->
      <div class="w-full flex items-center justify-between gap-2">
        <span class="tf-cert-mini-kicker tf-cert-accent font-semibold">
          {t('learning.certificates.academyHeading')}
        </span>
        <div class="inline-flex items-center gap-1.5 shrink-0">
          <span class="tf-cert-mini-kicker font-semibold tf-cert-accent">
            {t('learning.certificates.tierRankBadge', {
              rank: vm.romanRank,
              tier: t(vm.titleKey),
            })}
          </span>
          <span class="inline-flex items-center gap-0.5" aria-hidden="true">
            {#each [1, 2, 3] as starIdx (starIdx)}
              <Star
                class={[
                  'w-3 h-3',
                  starIdx <= vm.filledStars
                    ? 'tf-cert-star'
                    : 'tf-cert-star-empty',
                ].join(' ')}
                weight={starIdx <= vm.filledStars ? 'fill' : 'regular'}
              />
            {/each}
          </span>
        </div>
      </div>

      <!-- Mini Center Formal Title & Chapter -->
      <div class="w-full flex flex-col items-center text-center gap-1 px-2 my-auto">
        <span class="tf-cert-mini-doclabel tf-cert-ink-muted font-medium">
          {t('learning.certificates.documentTitle')}
        </span>
        <div class="w-16 h-px tf-cert-rule-line" aria-hidden="true"></div>
        <h2 class="tf-cert-mini-chapter tf-cert-ink font-bold leading-snug mt-0.5 break-words">
          {#if vm.chapterOrder !== null}
            <span class="tf-cert-accent">{t('learning.sidebar.chapterPrefix', { order: vm.chapterOrder })}: </span>
          {/if}
          <span>{chapterTitle}</span>
        </h2>
        <div class="tf-cert-mini-meta tf-cert-ink-muted flex flex-wrap items-center justify-center gap-x-1.5">
          <span>{languageLabel}</span>
          {#if vm.maxStars !== null && vm.earnedStars !== null}
            <span aria-hidden="true">·</span>
            <span class="font-semibold tf-cert-accent tabular-nums">
              {t('learning.certificates.starsFraction', {
                earned: vm.earnedStars,
                max: vm.maxStars,
              })}
            </span>
          {/if}
        </div>
      </div>

      <!-- Mini Footer: Metrics + Compact Archival Seal -->
      <div class="tf-cert-mini-footer w-full flex items-end justify-between gap-3 pt-2">
        <div class="flex flex-col gap-0.5 min-w-0">
          <div class="tf-cert-mini-metrics tf-cert-ink font-semibold tabular-nums flex flex-wrap items-center gap-x-2">
            <span>{vm.speedValue} {speedUnitLabel}</span>
            <span class="tf-cert-ink-muted font-normal" aria-hidden="true">·</span>
            <span>{vm.accuracyRounded}%</span>
          </div>
          <div class="tf-cert-mini-meta tf-cert-ink-muted tabular-nums flex flex-wrap items-center gap-x-1.5">
            <span>{vm.issuedDateText}</span>
            <span aria-hidden="true">·</span>
            <span class="font-mono">{vm.serial}</span>
          </div>
        </div>

        <CertificateTierSeal
          tier={vm.tier}
          size="compact"
          class="w-10 h-11"
          ariaLabel={t(vm.sealSubtitleKey)}
        />
      </div>
    </div>
  </button>

  <!-- Clean Utility Bar Below Frame (Zero Truncation, 44px Touch Target) -->
  <div class="flex flex-wrap items-center justify-between gap-2 px-0.5">
    <span class="text-[0.8125rem] text-tt-text-secondary leading-snug min-w-0 flex-1">
      {#if vm.isHistorical}
        {t('learning.certificates.historyBadge')}
      {:else if vm.upgradeGuidance.kind === 'max_tier'}
        {t('learning.certificates.maxTierShort')}
      {:else if vm.upgradeGuidance.kind === 'upgrade_gold'}
        {t('learning.certificates.upgradeShortGold', {
          stars: vm.upgradeGuidance.starsNeeded,
        })}
      {:else if vm.upgradeGuidance.kind === 'upgrade_distinction'}
        {t('learning.certificates.upgradeShortDistinction', {
          stars: vm.upgradeGuidance.starsNeeded,
        })}
      {:else}
        {t(vm.criteriaShortKey)}
      {/if}
    </span>

    <AppButton
      variant="tonal"
      size="small"
      inline={true}
      class="min-h-[44px] shrink-0"
      onclick={oninspect}
    >
      <Eye class="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{t('learning.certificates.viewButton')}</span>
    </AppButton>
  </div>
</div>
