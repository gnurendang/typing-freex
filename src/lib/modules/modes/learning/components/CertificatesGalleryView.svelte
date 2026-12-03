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
  import './CertificateDocument.css';
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningCertificateDto } from '@/core/ipc/contracts';
  import type { ChapterCertificateEvaluation, LearningChapterDef } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppCard } from '#lib/shared/ui/index.js';
  import { Certificate, Eye, Star } from 'phosphor-svelte';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../logic/learning-speed-format.js';
  import {
    buildCertificateGalleryStats,
    formatCertificateSerial,
    ORDERED_CERTIFICATE_TIERS,
    resolveCertificateTierTheme,
    sortCertificatesByChapterOrder,
  } from '../logic/certificate-presenter.js';
  import CertificateTierSeal from './CertificateTierSeal.svelte';

  interface Props {
    certificates: readonly LearningCertificateDto[];
    chapters: readonly LearningChapterDef[];
    resolveLanguageLabel: (langCode: string) => string;
    resolveChapterEvaluation?: (
      chapter: LearningChapterDef,
      language: string,
    ) => ChapterCertificateEvaluation;
    speedUnit?: SpeedUnit;
    ongotocurriculum: () => void;
    oninspectcertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    certificates,
    chapters,
    resolveLanguageLabel,
    resolveChapterEvaluation,
    speedUnit = 'wpm',
    ongotocurriculum,
    oninspectcertificate,
  }: Props = $props();

  const { t } = useI18n();

  const stats = $derived(buildCertificateGalleryStats(certificates));
  const sortedCertificates = $derived(sortCertificatesByChapterOrder(certificates, chapters));
  const speedUnitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));

  function findChapter(chapterId: string): LearningChapterDef | null {
    return chapters.find((c) => c.id === chapterId) ?? null;
  }

  function resolveChapterTitle(chapterId: string): string {
    const chapter = findChapter(chapterId);
    return chapter ? t(chapter.titleKey) : chapterId;
  }

  function resolveTierCount(tier: 'silver' | 'gold' | 'distinction'): number {
    if (tier === 'distinction') return stats.distinctionCount;
    if (tier === 'gold') return stats.goldCount;
    return stats.silverCount;
  }
</script>

<div class="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5 [contain:layout_style]">
  <!-- Compact 3-Tier Legend Panel (Calm, Uncluttered, Zero AI Slop) -->
  <AppCard padding="p-4 sm:p-5">
    <div class="flex flex-col gap-3.5">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex flex-col gap-0.5">
          <h2 class="text-base sm:text-lg font-bold text-tt-text tracking-tight">
            {t('learning.certificates.tierLegendTitle')}
          </h2>
          <p class="text-xs text-tt-text-secondary leading-relaxed">
            {t('learning.certificates.tierLegendDesc')}
          </p>
        </div>

        <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-tt-surface-2 text-xs font-mono font-semibold text-tt-text shrink-0 tabular-nums self-start sm:self-center">
          <Certificate class="w-4 h-4 text-tt-primary shrink-0" weight="fill" aria-hidden="true" />
          <span>{t('learning.certificates.statsTotal', { count: stats.totalCount })}</span>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-tt-separator/35 border-t border-tt-separator/30 pt-3">
        {#each ORDERED_CERTIFICATE_TIERS as tier (tier)}
          {@const theme = resolveCertificateTierTheme(tier)}
          {@const count = resolveTierCount(tier)}
          <div
            class="flex items-start gap-3 py-2.5 md:py-0 md:px-4 first:pt-0 md:first:pl-0 last:pb-0 md:last:pr-0"
            data-cert-tier={theme.cssTierAttr}
            style:--cert-frame={`var(--tt-cert-${tier}-frame)`}
            style:--cert-rule={`var(--tt-cert-${tier}-rule)`}
            style:--cert-seal-bg={`var(--tt-cert-${tier}-seal-bg)`}
            style:--cert-seal-fg={`var(--tt-cert-${tier}-seal-fg)`}
            style:--cert-ribbon={`var(--tt-cert-${tier}-ribbon)`}
            style:--cert-star={`var(--tt-cert-${tier}-star)`}
          >
            <CertificateTierSeal {tier} class="w-9 h-10 mt-0.5" />
            <div class="flex flex-col gap-0.5 min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-tt-text truncate">
                  {t('learning.certificates.tierRankBadge', {
                    rank: theme.romanRank,
                    tier: t(theme.titleKey),
                  })}
                </span>
                <span class="text-xs font-mono font-bold text-tt-text-secondary tabular-nums shrink-0">
                  {count}
                </span>
              </div>
              <div class="inline-flex items-center gap-0.5" aria-hidden="true">
                {#each [1, 2, 3] as starIdx (starIdx)}
                  <Star
                    class={[
                      'w-3 h-3',
                      starIdx <= theme.filledStars
                        ? 'tf-cert-star'
                        : 'text-tt-text-secondary/30',
                    ].join(' ')}
                    weight={starIdx <= theme.filledStars ? 'fill' : 'regular'}
                  />
                {/each}
              </div>
              <p class="text-2xs text-tt-text-secondary leading-snug mt-0.5">
                {t(theme.criteriaShortKey)}
              </p>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </AppCard>

  <!-- 16:9 Miniature Diploma Gallery Grid or Empty State -->
  {#if sortedCertificates.length === 0}
    <AppCard padding="p-8" class="text-center">
      <div class="flex flex-col items-center gap-3">
        <Certificate class="w-10 h-10 text-tt-text-secondary" aria-hidden="true" />
        <h3 class="text-lg font-bold text-tt-text">{t('learning.certificates.emptyTitle')}</h3>
        <p class="text-sm text-tt-text-secondary max-w-md leading-relaxed">
          {t('learning.certificates.emptyDescription')}
        </p>
        <AppButton
          variant="primary"
          inline={true}
          class="min-h-[44px] mt-1"
          onclick={ongotocurriculum}
        >
          {t('learning.certificates.goToCurriculum')}
        </AppButton>
      </div>
    </AppCard>
  {:else}
    <div
      class="grid grid-cols-1 lg:grid-cols-2 gap-5 [contain:layout_style]"
      role="list"
      aria-label={t('learning.tabs.certificates')}
    >
      {#each sortedCertificates as cert (cert.certificate_id)}
        {@const theme = resolveCertificateTierTheme(cert.tier)}
        {@const chapter = findChapter(cert.chapter_id)}
        {@const evalData =
          chapter && resolveChapterEvaluation
            ? resolveChapterEvaluation(chapter, cert.language)
            : null}
        {@const serial = formatCertificateSerial(cert.certificate_id)}

        <div role="listitem" class="flex flex-col gap-2">
          <!-- Clickable 16:9 Formal Miniature Diploma -->
          <button
            type="button"
            class="tf-cert-mini-card text-left text-tt-text cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary"
            data-cert-tier={theme.cssTierAttr}
            aria-label={t('learning.certificates.documentAria', {
              tier: t(theme.titleKey),
              chapter: resolveChapterTitle(cert.chapter_id),
            })}
            onclick={() => oninspectcertificate(cert)}
          >
            <div class="tf-cert-mini-inner">
              <!-- Corner Ornaments -->
              {#each ['tl', 'tr', 'bl', 'br'] as pos (pos)}
                <svg
                  class={`tf-cert-corner tf-cert-corner-${pos}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 18V2H18"
                    stroke="currentColor"
                    stroke-width="1.75"
                    stroke-linecap="square"
                  />
                </svg>
              {/each}

              <!-- Mini Top Masthead -->
              <div class="w-full flex items-center justify-between gap-2 px-1">
                <span class="text-[10px] font-mono uppercase tracking-[0.18em] tf-cert-accent font-bold truncate">
                  {t('learning.certificates.academyHeading')}
                </span>
                <div class="inline-flex items-center gap-1.5 shrink-0">
                  <span class="text-[10px] font-mono uppercase tracking-wider font-bold tf-cert-accent">
                    {t('learning.certificates.tierRankBadge', {
                      rank: theme.romanRank,
                      tier: t(theme.titleKey),
                    })}
                  </span>
                  <span class="inline-flex items-center gap-0.5" aria-hidden="true">
                    {#each [1, 2, 3] as starIdx (starIdx)}
                      <Star
                        class={[
                          'w-3 h-3',
                          starIdx <= theme.filledStars
                            ? 'tf-cert-star'
                            : 'text-tt-text-secondary/30',
                        ].join(' ')}
                        weight={starIdx <= theme.filledStars ? 'fill' : 'regular'}
                      />
                    {/each}
                  </span>
                </div>
              </div>

              <!-- Mini Center Formal Title & Chapter -->
              <div class="w-full flex flex-col items-center text-center gap-1 px-3 my-auto">
                <span class="text-[11px] font-serif uppercase tracking-[0.14em] text-tt-text-secondary font-semibold">
                  {t('learning.certificates.documentTitle')}
                </span>
                <div class="w-24 h-px tf-cert-rule-line" aria-hidden="true"></div>
                <h3 class="text-base sm:text-lg font-serif font-bold text-tt-text leading-snug line-clamp-1 mt-0.5">
                  {#if chapter}
                    <span class="tf-cert-accent">{t('learning.sidebar.chapterPrefix', { order: chapter.order })} — </span>
                  {/if}
                  <span>{resolveChapterTitle(cert.chapter_id)}</span>
                </h3>
                <div class="text-2xs font-mono text-tt-text-secondary flex items-center justify-center gap-1.5">
                  <span>{resolveLanguageLabel(cert.language)}</span>
                  {#if evalData && evalData.maxStars > 0}
                    <span aria-hidden="true">·</span>
                    <span class="font-semibold tf-cert-accent tabular-nums">
                      {evalData.earnedStars}/{evalData.maxStars}★
                    </span>
                  {/if}
                </div>
              </div>

              <!-- Mini Footer: Metrics + Official Ribbon Seal -->
              <div class="w-full flex items-end justify-between gap-3 px-1 pt-2 border-t border-tt-separator/30">
                <div class="flex flex-col gap-0.5 min-w-0">
                  <div class="text-xs sm:text-sm font-mono font-bold text-tt-text tabular-nums flex items-center gap-2">
                    <span>{convertLearningSpeed(cert.wpm, speedUnit)} {speedUnitLabel}</span>
                    <span class="text-tt-text-secondary font-normal" aria-hidden="true">·</span>
                    <span>{Math.round(cert.accuracy)}%</span>
                  </div>
                  <div class="text-2xs font-mono text-tt-text-secondary tabular-nums">
                    {cert.issued_at.slice(0, 10)} · {serial}
                  </div>
                </div>

                <CertificateTierSeal
                  tier={cert.tier}
                  class="w-10 h-11"
                  ariaLabel={t(theme.sealSubtitleKey)}
                />
              </div>
            </div>
          </button>

          <!-- Clean Utility Bar Below Frame -->
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-2xs text-tt-text-secondary truncate min-w-0 flex-1">
              {#if cert.tier === 'distinction'}
                {t('learning.certificates.maxTierShort')}
              {:else if evalData && evalData.nextTier}
                {evalData.nextTier === 'gold'
                  ? t('learning.certificates.upgradeShortGold', {
                      stars: Math.max(1, evalData.starsNeededForNextTier),
                    })
                  : t('learning.certificates.upgradeShortDistinction', {
                      stars: Math.max(1, evalData.starsNeededForNextTier),
                    })}
              {:else}
                {t(theme.criteriaShortKey)}
              {/if}
            </span>

            <AppButton
              variant="tonal"
              size="small"
              inline={true}
              class="min-h-[44px] shrink-0"
              onclick={() => oninspectcertificate(cert)}
            >
              <Eye class="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('learning.certificates.viewButton')}</span>
            </AppButton>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
