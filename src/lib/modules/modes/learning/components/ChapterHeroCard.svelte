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
  import {
    getChapterLanguageScopeSummary,
    type ChapterProgressSummary,
    type LearningChapterDef,
    type LearningLevelDef,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppBadge,
    AppButton,
    AppCard,
    AppSelect,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import { Certificate, Globe, Play, Star, Target } from 'phosphor-svelte';
  import { resolveCertificateTierTheme } from '../logic/certificate-presenter.js';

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

  const chapterLangScope = $derived(getChapterLanguageScopeSummary(chapter));
  const supportsChapterLanguage = $derived(chapterLangScope.supportsLanguage);
  const chapterLangMenuHeader = $derived.by(() => {
    if (!supportsChapterLanguage) return undefined;
    if (chapterLangScope.universalLevelCount > 0) {
      return t('learning.chapterDetail.languageMenuScopeHybrid', {
        langCount: chapterLangScope.languageLevelCount,
        universalCount: chapterLangScope.universalLevelCount,
      });
    }
    return t('learning.chapterDetail.languageMenuScopeAll', {
      total: chapterLangScope.languageLevelCount,
    });
  });
  const certTheme = $derived(
    chapterCertificate ? resolveCertificateTierTheme(chapterCertificate.tier) : null,
  );
  const completedLevels = $derived(chapterSummary?.completedLevels ?? 0);
  const totalLevels = $derived(chapterSummary?.totalLevels ?? chapter.levels.length);
  const completedSubLevels = $derived(chapterSummary?.completedSubLevels ?? 0);
  const totalSubLevels = $derived(
    chapterSummary?.totalSubLevels ??
      chapter.levels.reduce((acc, lv) => acc + lv.subLevels.length, 0),
  );
  const earnedStars = $derived(chapterSummary?.earnedStars ?? 0);
  const maxStars = $derived(chapterSummary?.maxStars ?? Math.max(1, totalSubLevels) * 3);
  const starCompletionPct = $derived(
    maxStars > 0 ? Math.round((earnedStars / maxStars) * 100) : 0,
  );
</script>

<AppCard
  padding="p-5 sm:p-6"
  class={['[contain:layout_style] relative', isLangMenuOpen ? 'z-30' : 'z-10'].join(' ')}
>
  <div class="flex flex-col gap-4">
    <!-- Top Row: Chapter Meta Badges + Primary CTA & Language -->
    <div class="flex flex-col md:flex-row md:items-start justify-between gap-4">
      <div class="flex flex-col gap-2 min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2.5">
          <AppBadge variant="primary" size="lg">
            {t('learning.sidebar.chapterPrefix', { order: chapter.order })}
          </AppBadge>

          <div class="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3 py-1 rounded-md bg-tt-surface-2 text-xs text-tt-text tabular-nums">
            <span>
              {freeExploreEnabled
                ? t('learning.sidebar.lessonsCountOnly', { total: totalLevels })
                : t('learning.sidebar.levelProgress', {
                    completed: completedLevels,
                    total: totalLevels,
                  })}
            </span>

            {#if !freeExploreEnabled}
              <span class="text-tt-text-secondary" aria-hidden="true">·</span>

              <span>
                {t('learning.sublevels.badgeProgress', {
                  completed: completedSubLevels,
                  total: totalSubLevels,
                })}
              </span>

              <span class="text-tt-text-secondary" aria-hidden="true">·</span>

              <span
                class="inline-flex items-center gap-1 font-mono font-semibold text-tt-text"
                role="status"
                aria-label={t('learning.header.starsAriaLabel', { earned: earnedStars, max: maxStars })}
              >
                <Star class="w-3.5 h-3.5 text-status-yellow shrink-0" weight="fill" aria-hidden="true" />
                <span>{earnedStars}/{maxStars}</span>
              </span>
            {/if}
          </div>

          {#if !supportsChapterLanguage}
            <AppBadge variant="surface" size="lg">
              {t('learning.chapterDetail.universalChapterBadge')}
            </AppBadge>
          {/if}

          {#if !freeExploreEnabled && chapterCertificate && certTheme}
            <button
              type="button"
              class="cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary"
              onclick={() => onopencertificate(chapterCertificate)}
            >
              <AppBadge variant={certTheme.badgeVariant} size="lg">
                {#snippet icon()}
                  <Certificate class="w-3.5 h-3.5" weight="fill" />
                {/snippet}
                <span>{t(certTheme.titleKey)}</span>
                <span class="font-mono text-2xs opacity-90" aria-hidden="true">
                  {'★'.repeat(certTheme.filledStars)}{'☆'.repeat(3 - certTheme.filledStars)}
                </span>
              </AppBadge>
            </button>
          {/if}
        </div>

        <h2 class="text-xl sm:text-2xl font-bold text-tt-text tracking-tight">
          {t(chapter.titleKey)}
        </h2>
        <p class="text-sm text-tt-text-secondary leading-relaxed">
          {t(chapter.descriptionKey)}
        </p>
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

        {#if supportsChapterLanguage}
          <div class="flex items-center gap-2">
            <span class="text-xs text-tt-text-secondary inline-flex items-center gap-1 whitespace-nowrap">
              <Globe class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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

    <!-- Bottom Row: Twin Surface-2 Briefing Panels (Posture & Focus Keys) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
      <div class="p-3.5 rounded-xl bg-tt-surface-2 text-xs text-tt-text flex items-start gap-2.5">
        <Target class="w-4 h-4 text-tt-primary shrink-0 mt-0.5" weight="bold" aria-hidden="true" />
        <div class="leading-relaxed">
          <span class="font-semibold text-tt-text">
            {t('learning.chapterDetail.postureLabel')}:
          </span>
          <span class="text-tt-text-secondary">{t(chapter.postureTipKey)}</span>
        </div>
      </div>

      <div class="p-3.5 rounded-xl bg-tt-surface-2 flex flex-wrap items-center gap-1.5">
        <span class="text-xs font-semibold text-tt-text-secondary mr-1">
          {t('learning.chapterDetail.focusKeysLabel')}:
        </span>
        {#each chapter.focusKeys as keyChar (keyChar)}
          <span class="px-2 py-0.5 rounded-md bg-tt-surface-elevated text-xs font-mono font-semibold text-tt-text">
            {keyChar}
          </span>
        {/each}
      </div>
    </div>

    {#if !freeExploreEnabled}
      <div class="h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
        <div
          class="h-full w-full origin-left bg-tt-primary motion-safe:transition-transform duration-200"
          style:transform={`scaleX(${Math.max(0, Math.min(1, starCompletionPct / 100))})`}
        ></div>
      </div>
    {/if}
  </div>
</AppCard>

