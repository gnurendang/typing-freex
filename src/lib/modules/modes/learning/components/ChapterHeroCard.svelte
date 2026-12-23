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
  import type { LearningCertificateDto } from '@/core/ipc/contracts';
  import type {
    ChapterProgressSummary,
    LearningChapterDef,
    LearningLevelDef,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppButton,
    AppCard,
    AppSelect,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import './certificates/certificate-tokens.css';
  import { Globe, Play, Star, Target } from 'phosphor-svelte';
  import { buildChapterHeroViewModel } from '../logic/chapter-hero-presenter.js';
  import { resolveCertificateTierTheme } from '../logic/certificate-presenter.js';
  import CertificateTierSeal from './CertificateTierSeal.svelte';

  interface Props {
    chapter: LearningChapterDef;
    chapterSummary: ChapterProgressSummary | null;
    chapterLanguage: string;
    languageOptions: SelectOption[];
    freeExploreEnabled: boolean;
    nextLevelInChapter: LearningLevelDef | null;
    chapterCertificate: LearningCertificateDto | null;
    onchapterlanguagechange: (chapterId: string, lang: string) => void;
    onstartlevel: (level: LearningLevelDef) => void;
    onopencertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    chapter,
    chapterSummary,
    chapterLanguage,
    languageOptions,
    freeExploreEnabled,
    nextLevelInChapter,
    chapterCertificate,
    onchapterlanguagechange,
    onstartlevel,
    onopencertificate,
  }: Props = $props();

  const { t } = useI18n();

  let isLangMenuOpen = $state(false);

  const heroVm = $derived(
    buildChapterHeroViewModel({
      chapter,
      chapterSummary,
    }),
  );

  const chapterLangMenuHeader = $derived.by(() => {
    if (!heroVm.supportsLanguage) return undefined;
    if (heroVm.universalLevelCount > 0) {
      return t('learning.chapterDetail.languageMenuScopeHybrid', {
        langCount: heroVm.languageLevelCount,
        universalCount: heroVm.universalLevelCount,
      });
    }
    return t('learning.chapterDetail.languageMenuScopeAll', {
      total: heroVm.languageLevelCount,
    });
  });

  const certTheme = $derived(
    chapterCertificate ? resolveCertificateTierTheme(chapterCertificate.tier) : null,
  );
</script>

<AppCard
  padding="p-5 sm:p-6"
  class={['[contain:layout_style] relative', isLangMenuOpen ? 'z-30' : 'z-10'].join(' ')}
>
  <div class="flex flex-col gap-4">
    <!-- Top Row: Direct Masthead Title + Typographic Metadata & Action Column -->
    <div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
      <div class="flex flex-col gap-2 min-w-0 flex-1">
        <h1 class="text-xl sm:text-2xl font-bold text-tt-text tracking-tight leading-snug">
          <span class="text-tt-primary font-mono tabular-nums mr-1.5">
            {t('learning.sidebar.chapterPrefix', { order: chapter.order })}
          </span>
          <span class="text-tt-text-secondary font-normal mr-1.5" aria-hidden="true">·</span>
          <span>{t(chapter.titleKey)}</span>
        </h1>

        <p class="text-sm text-tt-text-secondary leading-relaxed max-w-[65ch]">
          {t(chapter.descriptionKey)}
        </p>

        <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] text-tt-text-secondary tabular-nums pt-0.5">
          <span class="font-medium text-tt-text">
            {freeExploreEnabled
              ? t('learning.sidebar.lessonsCountOnly', { total: heroVm.totalLevels })
              : t('learning.sidebar.levelProgress', {
                  completed: heroVm.completedLevels,
                  total: heroVm.totalLevels,
                })}
          </span>

          {#if !freeExploreEnabled}
            <span aria-hidden="true">·</span>
            <span>
              {t('learning.sublevels.badgeProgress', {
                completed: heroVm.completedStages,
                total: heroVm.totalStages,
              })}
            </span>

            <span aria-hidden="true">·</span>
            <span
              class="inline-flex items-center gap-1 font-mono font-semibold text-tt-text"
              role="status"
              aria-label={t('learning.header.starsAriaLabel', {
                earned: heroVm.earnedStars,
                max: heroVm.maxStars,
              })}
            >
              <Star class="w-3.5 h-3.5 text-status-yellow shrink-0" weight="fill" aria-hidden="true" />
              <span>{heroVm.earnedStars}/{heroVm.maxStars}</span>
            </span>
          {/if}

          {#if !heroVm.supportsLanguage}
            <span aria-hidden="true">·</span>
            <span>{t('learning.chapterDetail.universalChapterBadge')}</span>
          {/if}
        </div>
      </div>

      <div class="shrink-0 flex flex-col sm:flex-row md:flex-col gap-2.5 md:items-end">
        {#if nextLevelInChapter}
          <AppButton
            variant="primary"
            size="large"
            inline={true}
            class="min-h-[44px] whitespace-nowrap"
            onclick={() => onstartlevel(nextLevelInChapter)}
          >
            <Play class="w-4 h-4" weight="fill" aria-hidden="true" />
            <span>
              {freeExploreEnabled
                ? t('learning.chapterDetail.exploreChapter')
                : t('learning.chapterDetail.continueLesson')}
            </span>
          </AppButton>
        {/if}

        {#if !freeExploreEnabled && chapterCertificate && certTheme}
          <div class="tf-cert-scope" data-cert-tier={chapterCertificate.tier}>
            <AppButton
              variant="tonal"
              inline={true}
              class="min-h-[44px] whitespace-nowrap"
              onclick={() => onopencertificate(chapterCertificate)}
            >
              <CertificateTierSeal
                tier={chapterCertificate.tier}
                size="compact"
                class="w-5 h-[22px]"
              />
              <span>
                {t('learning.certificates.tierRankBadge', {
                  rank: certTheme.romanRank,
                  tier: t(certTheme.titleKey),
                })}
              </span>
            </AppButton>
          </div>
        {/if}

        {#if heroVm.supportsLanguage}
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[0.8125rem] text-tt-text-secondary inline-flex items-center gap-1.5 whitespace-nowrap">
              <Globe class="w-4 h-4 shrink-0" aria-hidden="true" />
              {t('learning.chapterDetail.chapterLanguageLabel')}
            </span>
            <div class="w-52 sm:w-56">
              <AppSelect
                value={chapterLanguage}
                options={languageOptions}
                size="sm"
                block={true}
                align="right"
                menuHeader={chapterLangMenuHeader}
                ariaLabel={t('learning.chapterDetail.chapterLanguageLabel')}
                onchange={(val) => onchapterlanguagechange(chapter.id, String(val))}
                onopenchange={(open) => (isLangMenuOpen = open)}
              />
            </div>
          </div>
        {/if}
      </div>
    </div>

    <!-- Bottom Row: Flat 1px-Divided Posture & Focus Keys Briefing (Zero Nested Card Cages) -->
    <div class="border-t border-tt-separator/35 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="text-[0.8125rem] text-tt-text flex items-start gap-2.5 leading-relaxed">
        <Target class="w-4 h-4 text-tt-primary shrink-0 mt-0.5" weight="bold" aria-hidden="true" />
        <div>
          <span class="font-semibold text-tt-text">
            {t('learning.chapterDetail.postureLabel')}:
          </span>
          <span class="text-tt-text-secondary ml-1">{t(chapter.postureTipKey)}</span>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-1.5 md:border-l md:border-tt-separator/35 md:pl-4">
        <span class="text-[0.8125rem] font-semibold text-tt-text-secondary mr-1">
          {t('learning.chapterDetail.focusKeysLabel')}:
        </span>
        {#each chapter.focusKeys as keyChar (keyChar)}
          <span class="px-2 py-0.5 rounded-md bg-tt-surface-2 text-[0.8125rem] font-mono font-semibold text-tt-text">
            {keyChar}
          </span>
        {/each}
      </div>
    </div>

    {#if !freeExploreEnabled}
      <div class="h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
        <div
          class="h-full w-full origin-left bg-tt-primary motion-safe:transition-transform duration-200"
          style:transform={`scaleX(${heroVm.starCompletionScale})`}
        ></div>
      </div>
    {/if}
  </div>
</AppCard>
