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
  import { Star } from 'phosphor-svelte';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../logic/learning-speed-format.js';
  import {
    formatCertificateSerial,
    resolveCertificateTierTheme,
  } from '../logic/certificate-presenter.js';
  import CertificateTierSeal from './CertificateTierSeal.svelte';

  interface Props {
    certificate: LearningCertificateDto;
    chapter: LearningChapterDef | null;
    chapterTitle: string;
    profileName: string;
    languageLabel: string;
    speedUnit?: SpeedUnit;
    chapterEval?: ChapterCertificateEvaluation | null;
  }

  let {
    certificate,
    chapter,
    chapterTitle,
    profileName,
    languageLabel,
    speedUnit = 'wpm',
    chapterEval = null,
  }: Props = $props();

  const { t } = useI18n();

  const tierTheme = $derived(resolveCertificateTierTheme(certificate.tier));
  const formattedDate = $derived(certificate.issued_at.slice(0, 10));
  const serialCode = $derived(formatCertificateSerial(certificate.certificate_id));
  const speedValue = $derived(convertLearningSpeed(certificate.wpm, speedUnit));
  const speedUnitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));
  const chapterOrderLabel = $derived(
    chapter ? t('learning.sidebar.chapterPrefix', { order: chapter.order }) : null,
  );
  const hasStarContext = $derived(Boolean(chapterEval && chapterEval.maxStars > 0));
</script>

<article
  class="tf-cert-sheet text-tt-text"
  data-cert-tier={tierTheme.cssTierAttr}
  aria-label={t('learning.certificates.documentAria', {
    tier: t(tierTheme.titleKey),
    chapter: chapterTitle,
  })}
>
  <div class="tf-cert-mat">
    <div class="tf-cert-inner">
      <!-- 4 Symmetric Architectural Corner Ornaments -->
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
          {#if certificate.tier !== 'silver'}
            <path
              d="M6 13V6H13"
              stroke="currentColor"
              stroke-width="1"
              stroke-linecap="square"
              opacity="0.7"
            />
          {/if}
        </svg>
      {/each}

      <!-- Row 1: Formal Top Masthead (Academy Identity Left · Tier Crest & Stars Right) -->
      <header class="w-full flex flex-wrap items-center justify-between gap-2 px-2">
        <span class="tf-cert-academy">
          {t('learning.certificates.academyHeading')}
        </span>

        <div class="inline-flex items-center gap-2">
          <span class="tf-cert-tier-crest">
            {t('learning.certificates.tierRankBadge', {
              rank: tierTheme.romanRank,
              tier: t(tierTheme.titleKey),
            })}
          </span>
          <span
            class="inline-flex items-center gap-0.5"
            role="img"
            aria-label={t('learning.certificates.tierStarsAria', {
              stars: tierTheme.filledStars,
            })}
          >
            {#each [1, 2, 3] as starIdx (starIdx)}
              <Star
                class={[
                  'w-3.5 h-3.5',
                  starIdx <= tierTheme.filledStars
                    ? 'tf-cert-star'
                    : 'text-tt-text-secondary/30',
                ].join(' ')}
                weight={starIdx <= tierTheme.filledStars ? 'fill' : 'regular'}
                aria-hidden="true"
              />
            {/each}
          </span>
        </div>
      </header>

      <!-- Row 2: Formal Diploma Title, Recipient Name & Chapter Citation -->
      <div class="w-full flex flex-col items-center gap-1.5 sm:gap-2 px-2">
        <div class="flex flex-col items-center gap-1">
          <h3 class="tf-cert-title text-tt-text">
            {t('learning.certificates.documentTitle')}
          </h3>
          <div class="flex items-center gap-2.5 w-44 sm:w-56" aria-hidden="true">
            <span class="flex-1 h-px tf-cert-rule-line"></span>
            <span class="w-1.5 h-1.5 rotate-45 bg-[var(--cert-frame)] shrink-0"></span>
            <span class="flex-1 h-px tf-cert-rule-line"></span>
          </div>
        </div>

        <div class="flex flex-col items-center gap-0.5 mt-0.5">
          <span class="tf-cert-lead text-tt-text-secondary font-medium">
            {t('learning.certificates.certifiesThat')}
          </span>
          <p class="tf-cert-recipient text-tt-text max-w-full break-words px-4">
            {profileName}
          </p>
          <div class="w-48 sm:w-72 h-px tf-cert-rule-line mt-1" aria-hidden="true"></div>
        </div>

        <div class="flex flex-col items-center gap-0.5 mt-0.5 max-w-[88%]">
          <p class="tf-cert-citation text-tt-text-secondary">
            {t('learning.certificates.completedLead')}
          </p>
          <div class="tf-cert-chapter-line text-tt-text flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
            {#if chapterOrderLabel}
              <span class="tf-cert-accent">{chapterOrderLabel} —</span>
            {/if}
            <span>{chapterTitle}</span>
          </div>
          <div class="text-xs font-mono text-tt-text-secondary flex flex-wrap items-center justify-center gap-x-2">
            <span>{languageLabel}</span>
            <span aria-hidden="true">·</span>
            <span class="tf-cert-accent font-semibold">{t(tierTheme.taglineKey)}</span>
            {#if hasStarContext && chapterEval}
              <span aria-hidden="true">·</span>
              <span class="tabular-nums font-semibold tf-cert-accent">
                {t('learning.certificates.starsAchievedShort', {
                  earned: chapterEval.earnedStars,
                  max: chapterEval.maxStars,
                })}
              </span>
            {/if}
          </div>
        </div>
      </div>

      <!-- Row 3: Formal Verified Performance Ledger Bar (No KPI Cards) -->
      <div class="tf-cert-ledger" role="group" aria-label={t('learning.certificates.modalTitle')}>
        <div class="tf-cert-ledger-cell">
          <span class="tf-cert-ledger-value font-mono text-tt-text tabular-nums whitespace-nowrap">
            {speedValue}
          </span>
          <span class="tf-cert-ledger-label text-tt-text-secondary">
            {speedUnitLabel}
          </span>
        </div>

        <div class="tf-cert-ledger-cell">
          <span class="tf-cert-ledger-value font-mono text-tt-text tabular-nums whitespace-nowrap">
            {Math.round(certificate.accuracy)}%
          </span>
          <span class="tf-cert-ledger-label text-tt-text-secondary">
            {t('learning.arena.accuracyLabel')}
          </span>
        </div>

        <div class="tf-cert-ledger-cell">
          <span class="tf-cert-ledger-value font-mono text-tt-text tabular-nums whitespace-nowrap">
            {certificate.consistency !== null ? `${Math.round(certificate.consistency)}%` : '—'}
          </span>
          <span class="tf-cert-ledger-label text-tt-text-secondary">
            {t('learning.result.consistencyLabel')}
          </span>
        </div>

        <div class="tf-cert-ledger-cell">
          <span class="tf-cert-ledger-value font-mono text-tt-text tabular-nums whitespace-nowrap">
            {formattedDate}
          </span>
          <span class="tf-cert-ledger-label text-tt-text-secondary">
            {t('learning.certificates.issuedLabel')}
          </span>
        </div>
      </div>

      <!-- Row 4: Official Authentication Footer (Signature · Embossed Ribbon Seal · Serial ID) -->
      <footer class="w-full grid grid-cols-3 items-end gap-3 px-2">
        <div class="flex flex-col items-center gap-1">
          <!-- Lightweight Single-Stroke Calligraphic Board Monogram -->
          <svg
            viewBox="0 0 120 26"
            class="w-24 sm:w-28 h-5 sm:h-6 text-tt-text opacity-85"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M8 20 C16 6, 26 4, 24 18 C23 22, 34 8, 42 15 C48 20, 56 6, 65 14 C72 19, 82 9, 92 15 C100 19, 108 12, 114 13"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <div class="w-full max-w-[160px] h-px tf-cert-rule-line" aria-hidden="true"></div>
          <span class="text-3xs sm:text-2xs uppercase tracking-wider text-tt-text-secondary leading-tight">
            {t('learning.certificates.authorizedBy')}
          </span>
        </div>

        <div class="flex flex-col items-center justify-end gap-0.5">
          <CertificateTierSeal
            tier={certificate.tier}
            class="tf-cert-seal-sizing"
            ariaLabel={t(tierTheme.sealSubtitleKey)}
          />
          <span class="text-3xs font-mono font-bold uppercase tracking-widest tf-cert-accent leading-none">
            {t(tierTheme.sealSubtitleKey)}
          </span>
        </div>

        <div class="flex flex-col items-center gap-1">
          <span class="text-xs sm:text-sm font-mono font-bold text-tt-text tabular-nums tracking-wider">
            {serialCode}
          </span>
          <div class="w-full max-w-[160px] h-px tf-cert-rule-line" aria-hidden="true"></div>
          <span class="text-3xs sm:text-2xs uppercase tracking-wider text-tt-text-secondary leading-tight">
            {t('learning.certificates.verificationIdLabel')}
          </span>
        </div>
      </footer>
    </div>
  </div>
</article>
