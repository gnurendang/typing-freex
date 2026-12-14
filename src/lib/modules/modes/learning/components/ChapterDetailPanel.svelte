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
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningCertificateDto, LearningProgressDto } from '@/core/ipc/contracts';
  import type {
    ChapterProgressSummary,
    LearningChapterDef,
    LearningLevelDef,
    LearningSubLevelDef,
    LevelSubLevelSummary,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { SelectOption } from '#lib/shared/ui/index.js';
  import { resolveNextChapterActionLevel } from '../logic/learning-ui-presenter.js';
  import ChapterHeroCard from './ChapterHeroCard.svelte';
  import LevelLessonCard from './LevelLessonCard.svelte';

  interface Props {
    chapter: LearningChapterDef;
    chapterSummary: ChapterProgressSummary | null;
    chapterLanguage: string;
    languageOptions: SelectOption[];
    chapterLanguageOptions?: SelectOption[];
    freeExploreEnabled: boolean;
    progressByLevelId: Readonly<Record<string, LearningProgressDto>>;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    levelUnlockMap: Readonly<Record<string, boolean>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    levelSubLevelSummaries: Readonly<Record<string, LevelSubLevelSummary>>;
    recommendedLevelId: string | null;
    chapterCertificate: LearningCertificateDto | null;
    nextChapter?: LearningChapterDef | null;
    speedUnit?: SpeedUnit;
    getLevelLanguage: (level: LearningLevelDef) => string;
    getLevelLanguageOptions?: (level: LearningLevelDef) => SelectOption[];
    getCompletedLanguagesForLevel?: (level: LearningLevelDef) => readonly string[];
    onchapterlanguagechange: (chapterId: string, lang: string) => void;
    onlevellanguagechange: (levelId: string, lang: string) => void;
    onstartlevel: (level: LearningLevelDef) => void;
    onstartsublevel: (level: LearningLevelDef, subLevel: LearningSubLevelDef) => void;
    onopencertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    chapter,
    chapterSummary,
    chapterLanguage,
    languageOptions,
    chapterLanguageOptions,
    freeExploreEnabled,
    progressByLevelId,
    subLevelProgressById,
    levelUnlockMap,
    subLevelUnlockMap,
    levelSubLevelSummaries,
    recommendedLevelId,
    chapterCertificate,
    nextChapter = null,
    speedUnit = 'wpm',
    getLevelLanguage,
    getLevelLanguageOptions,
    getCompletedLanguagesForLevel,
    onchapterlanguagechange,
    onlevellanguagechange,
    onstartlevel,
    onstartsublevel,
    onopencertificate,
  }: Props = $props();

  const { t } = useI18n();

  const nextLevelInChapter = $derived(
    resolveNextChapterActionLevel(
      chapter,
      levelUnlockMap,
      recommendedLevelId,
      freeExploreEnabled,
    ),
  );
</script>

<section class="flex-1 min-w-0 flex flex-col gap-5 [contain:layout_style]">
  <ChapterHeroCard
    {chapter}
    {chapterSummary}
    {chapterLanguage}
    languageOptions={chapterLanguageOptions ?? languageOptions}
    {freeExploreEnabled}
    {nextLevelInChapter}
    {chapterCertificate}
    {onchapterlanguagechange}
    {onstartlevel}
    {onopencertificate}
  />

  <div class="flex flex-col gap-3">
    <h2 class="text-sm font-semibold text-tt-text-secondary px-0.5">
      {t('learning.chapterDetail.levelsSectionTitle', { count: chapter.levels.length })}
    </h2>

    <!-- Single-Column Full-Width Level Cards (1 row per level) -->
    <div
      class="flex flex-col gap-3.5"
      role="list"
      aria-label={t('learning.chapterDetail.levelsListAria')}
    >
      {#each chapter.levels as level, idx (level.id)}
        {@const isChapterFinalLevel = idx === chapter.levels.length - 1}
        <LevelLessonCard
          {level}
          progress={progressByLevelId[level.id]}
          subSummary={levelSubLevelSummaries[level.id]}
          isUnlocked={Boolean(levelUnlockMap[level.id])}
          isRecommended={!freeExploreEnabled && level.id === recommendedLevelId}
          {freeExploreEnabled}
          levelLanguage={getLevelLanguage(level)}
          languageOptions={getLevelLanguageOptions ? getLevelLanguageOptions(level) : languageOptions}
          completedLanguages={getCompletedLanguagesForLevel ? getCompletedLanguagesForLevel(level) : []}
          {subLevelProgressById}
          {subLevelUnlockMap}
          {speedUnit}
          chapterOrder={chapter.order}
          {isChapterFinalLevel}
          nextChapterOrder={isChapterFinalLevel && nextChapter ? nextChapter.order : null}
          nextChapterTitleKey={isChapterFinalLevel && nextChapter ? nextChapter.titleKey : null}
          {onlevellanguagechange}
          {onstartlevel}
          {onstartsublevel}
        />
      {/each}
    </div>
  </div>
</section>
