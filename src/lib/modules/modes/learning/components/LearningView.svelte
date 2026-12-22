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
  import { onDestroy, onMount, type Component } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningCertificateDto, LearningProgressDto } from '@/core/ipc/contracts';
  import { contentApi } from '@/core/ipc/client';
  import {
    buildDeduplicatedLanguageOptions,
    UNIVERSAL_LEARNING_LANGUAGE,
    type ContentLanguageMeta,
  } from '@/core/learning/learning-language';
  import { getLevelLanguageScopeSummary } from '@/core/learning/language-scope-policy';
  import type { LearningChapterDef, LearningLevelDef } from '@/core/learning/curriculum-schema';
  import type { LearningSubLevelDef } from '@/core/learning/sublevel-blueprint';
  import type { LessonEvaluationResult } from '@/core/learning/learning-evaluator';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useProfileStore } from '#lib/modules/profile/stores/profile.store.svelte.js';
  import type { SelectOption } from '#lib/shared/ui/index.js';
  import { setLearningProfileScope, useLearningStore } from '../stores/learning.store.svelte.js';
  import { useLearningSettingsStore } from '../stores/learning-settings.store.svelte.js';
  import { useLearningSessionController } from '../controllers/learning-session.controller.svelte.js';
  import { useTypingSoundController } from '#lib/modules/typing-sound/controllers/typing-sound.controller.svelte.js';
  import { ensureLearningLocalesRegistered } from '../logic/learning-locales.js';
  import { scheduleIdleHandSpritePreload } from '../logic/hand-sprite-preloader.js';
  import {
    resolveDisplayedActiveTab,
    resolveLearningHeaderMode,
    resolveLearningNavLayoutMode,
    type LearningSubTab,
  } from '../logic/learning-nav-presenter.js';
  import {
    buildChapterLanguageSelectOptions,
    buildLevelLanguageSelectOptions,
    resolveChapterTransitionContext,
    resolveNextChapterActionLevel,
    shouldDimLearningHeader,
  } from '../logic/learning-ui-presenter.js';
  import {
    resolveCoachDisplayState,
    type CoachDisplayState,
  } from '../logic/learning-settings-codec.js';
  import type {
    LearningShortcutActions,
    LearningShortcutStateSnapshot,
  } from '../keyboard-shortcuts/logic/learning-shortcut-types.js';
  import LearningShortcutsProvider from '../keyboard-shortcuts/LearningShortcutsProvider.svelte';
  import LearningHeader from './LearningHeader.svelte';
  import LearningMobileTabbar from './navigation/LearningMobileTabbar.svelte';
  import ChapterSidebar from './ChapterSidebar.svelte';
  import ChapterDetailPanel from './ChapterDetailPanel.svelte';
  import CertificatesGalleryView from './CertificatesGalleryView.svelte';
  import CertificateModal from './CertificateModal.svelte';

  const { t } = useI18n();
  const profileStore = useProfileStore();
  const learningStore = useLearningStore();
  const learningSettings = useLearningSettingsStore();
  const sessionController = useLearningSessionController();
  const soundController = useTypingSoundController();

  $effect(() => {
    if (!learningSettings.soundEnabled) return;
    soundController.ensurePackReady(learningSettings.soundClickPack, false);
    soundController.ensurePackReady(learningSettings.soundErrorPack, true);
  });

  let activeTab = $state<LearningSubTab>('curriculum');
  let selectedChapterId = $state<string>('ch01_home_row');
  let isInArena = $state<boolean>(false);
  let inspectedCertificate = $state<LearningCertificateDto | null>(null);
  let localesReady = $state<boolean>(false);
  let contentLanguages = $state<ContentLanguageMeta[]>([]);
  let learningScrollEl = $state<HTMLElement | null>(null);
  let windowWidth = $state<number>(typeof window !== 'undefined' ? window.innerWidth : 1024);
  let resizeTimer: ReturnType<typeof setTimeout> | null = null;
  let shortcutsProviderRef = $state<{
    toggleHelp: () => void;
    closeHelp: () => void;
  } | null>(null);

  function handleWindowResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      windowWidth = window.innerWidth;
      resizeTimer = null;
    }, 100);
  }

  const navLayoutMode = $derived(resolveLearningNavLayoutMode(windowWidth));
  const headerMode = $derived(
    resolveLearningHeaderMode(isInArena, sessionController.engineState),
  );
  const displayedTab = $derived(resolveDisplayedActiveTab(activeTab, isInArena));
  const isArenaTypingViewport = $derived(headerMode === 'arena_active');

  let ArenaComponent = $state<Component<{
    controller: typeof sessionController;
    level: LearningLevelDef | null;
    languageOptions: SelectOption[];
    levelLanguage: string;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    freeExploreEnabled: boolean;
    onselectsublevel: (subLevel: LearningSubLevelDef) => void;
    onlevellanguagechange: (lang: string) => void;
    onrestart: () => void;
    onexit: () => void;
    onopensettings: () => void;
    onopenshortcuts?: () => void;
  }> | null>(null);
  let ResultComponent = $state<Component<{
    evaluation: LessonEvaluationResult;
    chapter?: LearningChapterDef | null;
    nextChapter?: LearningChapterDef | null;
    isLastLevelInChapter?: boolean;
    level: LearningLevelDef | null;
    subLevel: LearningSubLevelDef | null;
    hasNextSubLevelInSameLevel: boolean;
    hasNextLevel: boolean;
    isFreeExplore: boolean;
    issuedCertificate: LearningCertificateDto | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    speedUnit?: SpeedUnit;
    soundEnabled?: boolean;
    soundVolume?: number;
    onretry: () => void;
    onnextlevel: () => void;
    onselectsublevel: (subLevel: LearningSubLevelDef) => void;
    onbacktomap: () => void;
    onviewcertificate: (cert: LearningCertificateDto) => void;
  }> | null>(null);
  let MasteryComponent = $state<Component<{
    keyMasteryByChar: typeof learningStore.keyMasteryByChar;
    chapters: typeof learningStore.chapters;
    levelUnlockMap: typeof learningStore.levelUnlockMap;
    freeExploreEnabled: boolean;
    speedUnit: SpeedUnit;
    onopenlesson: (level: LearningLevelDef) => void;
    oninspectchapter: (chapterId: string) => void;
  }> | null>(null);
  let SettingsComponent = $state<Component<{
    languageOptions: SelectOption[];
  }> | null>(null);

  $effect(() => {
    if (isInArena) {
      if (!ArenaComponent) {
        void import('./LearningArena.svelte').then((m) => {
          ArenaComponent = m.default;
        });
      }
      if (!ResultComponent) {
        void import('./LessonResultPanel.svelte').then((m) => {
          ResultComponent = m.default;
        });
      }
    }
    if (activeTab === 'mastery' && !MasteryComponent) {
      void import('./typing-meter/TypingMeterView.svelte').then((m) => {
        MasteryComponent = m.default;
      });
    }
    if (activeTab === 'settings' && !SettingsComponent) {
      void import('./LearningSettingsView.svelte').then((m) => {
        SettingsComponent = m.default;
      });
    }
  });

  const languageOptions = $derived<SelectOption[]>(
    buildDeduplicatedLanguageOptions(contentLanguages).map((opt) => ({
      value: opt.value,
      label: opt.label,
    })),
  );

  function resolveLanguageLabel(langCode: string): string {
    if (langCode === UNIVERSAL_LEARNING_LANGUAGE) {
      return t('learning.levelCard.universalBadge');
    }
    const found = languageOptions.find((opt) => String(opt.value) === langCode);
    return found ? found.label : langCode;
  }

  const selectedChapter = $derived.by(
    () =>
      learningStore.chapters.find((c) => c.id === selectedChapterId) ??
      learningStore.chapters[0] ??
      null,
  );

  const selectedChapterSummary = $derived.by(
    () =>
      learningStore.chapterSummaries.find((s) => s.chapterId === selectedChapter?.id) ?? null,
  );

  const selectedChapterNextChapter = $derived.by(() => {
    if (!selectedChapter) return null;
    const idx = learningStore.chapters.findIndex((c) => c.id === selectedChapter.id);
    if (idx < 0 || idx + 1 >= learningStore.chapters.length) return null;
    return learningStore.chapters[idx + 1] ?? null;
  });

  const activeChapterTransition = $derived(
    resolveChapterTransitionContext(learningStore.chapters, sessionController.activeLevel),
  );

  const selectedChapterLanguageOptions = $derived.by<SelectOption[]>(() => {
    if (!selectedChapter) return languageOptions;
    return buildChapterLanguageSelectOptions(
      languageOptions,
      selectedChapter,
      learningStore.getChapterLanguageProgress,
      learningStore.freeExploreEnabled,
    );
  });

  const activeArenaSupportsLanguage = $derived(
    Boolean(
      sessionController.activeSubLevel
        ? sessionController.activeSubLevel.supportsLanguage
        : sessionController.activeLevel?.supportsLanguage,
    ),
  );

  const activeArenaShowUniversalBadge = $derived(
    isInArena && Boolean(sessionController.activeLevel) && !activeArenaSupportsLanguage,
  );

  const activeArenaLanguageMenuHeader = $derived.by(() => {
    const lv = sessionController.activeLevel;
    if (!lv || !activeArenaSupportsLanguage) return undefined;
    const scope = getLevelLanguageScopeSummary(lv);
    if (scope.mode === 'hybrid') {
      return t('learning.levelCard.languageMenuScopeHybrid', {
        langCount: scope.languageSubLevelCount,
        universalCount: scope.universalSubLevelCount,
      });
    }
    return t('learning.levelCard.languageMenuScopeAll', {
      total: scope.languageSubLevelCount,
    });
  });

  const activeArenaLanguageOptions = $derived.by<SelectOption[]>(() => {
    const lv = sessionController.activeLevel;
    if (!lv || !activeArenaSupportsLanguage) return languageOptions;
    return buildLevelLanguageSelectOptions(
      languageOptions,
      lv,
      learningStore.getLevelLanguageProgress,
      learningStore.freeExploreEnabled,
    );
  });

  const isHeaderDimmed = $derived(
    shouldDimLearningHeader({
      isInArena,
      engineState: sessionController.engineState,
      introGatePhase: sessionController.introGate.phase,
      isFocused: sessionController.isFocused,
    }),
  );

  // Memoize per-level dropdown options & completed languages for the selected chapter once
  // so scrolling or toggling UI state never recalculates 13 languages across every level card.
  const selectedChapterLevelLanguageOptionsMap = $derived.by<Record<string, SelectOption[]>>(() => {
    const map: Record<string, SelectOption[]> = {};
    if (!selectedChapter) return map;
    for (const lv of selectedChapter.levels) {
      map[lv.id] = buildLevelLanguageSelectOptions(
        languageOptions,
        lv,
        learningStore.getLevelLanguageProgress,
        learningStore.freeExploreEnabled,
      );
    }
    return map;
  });

  const selectedChapterCompletedLanguagesMap = $derived.by<Record<string, readonly string[]>>(() => {
    const map: Record<string, readonly string[]> = {};
    if (!selectedChapter) return map;
    for (const lv of selectedChapter.levels) {
      map[lv.id] = learningStore.getCompletedLanguagesForLevel(lv);
    }
    return map;
  });

  function getLevelLanguageOptionsForCard(level: LearningLevelDef): SelectOption[] {
    return (
      selectedChapterLevelLanguageOptionsMap[level.id] ??
      buildLevelLanguageSelectOptions(
        languageOptions,
        level,
        learningStore.getLevelLanguageProgress,
        learningStore.freeExploreEnabled,
      )
    );
  }

  function getCompletedLanguagesForCard(level: LearningLevelDef): readonly string[] {
    return (
      selectedChapterCompletedLanguagesMap[level.id] ??
      learningStore.getCompletedLanguagesForLevel(level)
    );
  }

  const nextSubLevelInSameLevel = $derived.by<LearningSubLevelDef | null>(() => {
    const lv = sessionController.activeLevel;
    const sub = sessionController.activeSubLevel;
    if (!lv || !sub) return null;
    const idx = lv.subLevels.findIndex((s) => s.id === sub.id);
    if (idx < 0 || idx + 1 >= lv.subLevels.length) return null;
    return lv.subLevels[idx + 1] ?? null;
  });

  const nextLevel = $derived.by(() => {
    if (!sessionController.activeLevel) return null;
    const levels = learningStore.allLevels;
    const idx = levels.findIndex((lv) => lv.id === sessionController.activeLevel?.id);
    if (idx < 0 || idx + 1 >= levels.length) return null;
    return levels[idx + 1] ?? null;
  });

  const canAdvanceToNextLevel = $derived(
    Boolean(
      nextLevel &&
        (learningStore.freeExploreEnabled || learningStore.levelUnlockMap[nextLevel.id]),
    ),
  );

  const activeArenaLevelLanguage = $derived.by(() => {
    if (!sessionController.activeLevel) return learningStore.curriculumLanguage;
    return learningStore.getEffectiveLevelLanguage(sessionController.activeLevel);
  });

  const activeArenaTitle = $derived.by<string | null>(() => {
    if (!isInArena) return null;
    if (sessionController.activeLevel) {
      return t(sessionController.activeLevel.titleKey);
    }
    return null;
  });

  const activeArenaStageLabel = $derived.by<string | null>(() => {
    const sub = sessionController.activeSubLevel;
    if (!isInArena || !sub) return null;
    return t('learning.sublevels.arenaBadge', {
      order: sub.order,
      total: sub.totalSubLevels,
    });
  });

  function startLevelSession(level: LearningLevelDef, subLevel?: LearningSubLevelDef) {
    selectedChapterId = level.chapterId;
    isInArena = true;
    void sessionController.startLevel(level, subLevel);
  }

  function handleArenaLevelLanguageChange(lang: string) {
    const lv = sessionController.activeLevel;
    if (!lv || !lv.supportsLanguage) return;
    learningStore.setLevelLanguage(lv.id, lang);
    void sessionController.startLevel(lv, sessionController.activeSubLevel);
  }

  function exitArenaToMap() {
    sessionController.closeSession();
    isInArena = false;
  }

  function openSettingsFromArena() {
    sessionController.closeSession();
    isInArena = false;
    activeTab = 'settings';
  }

  function handleTabChange(tab: LearningSubTab) {
    if (isInArena) {
      sessionController.closeSession();
      isInArena = false;
    }
    activeTab = tab;
  }

  async function handleBackNavigation() {
    if (headerMode === 'arena_active') {
      exitArenaToMap();
      return;
    }
    if (isInArena) {
      sessionController.closeSession();
      isInArena = false;
    }
    try {
      await goto('/mode-select');
    } catch {
      window.location.href = '/mode-select';
    }
  }

  async function exitLearningToModes() {
    if (isInArena) {
      sessionController.closeSession();
      isInArena = false;
    }
    try {
      await goto('/mode-select');
    } catch {
      window.location.href = '/mode-select';
    }
  }

  function stepSelectedChapter(delta: -1 | 1) {
    const chs = learningStore.chapters;
    if (chs.length === 0) return;
    const idx = chs.findIndex((c) => c.id === selectedChapterId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + chs.length) % chs.length;
    const nextChapter = chs[nextIdx];
    if (nextChapter) {
      selectedChapterId = nextChapter.id;
    }
  }

  function startRecommendedInChapter() {
    if (!selectedChapter) return;
    const target = resolveNextChapterActionLevel(
      selectedChapter,
      learningStore.levelUnlockMap,
      learningStore.recommendedNextLevelId,
      learningStore.freeExploreEnabled,
    );
    if (target && (learningStore.freeExploreEnabled || learningStore.levelUnlockMap[target.id])) {
      startLevelSession(target);
    }
  }

  function stepActiveUnlockedSubLevel(delta: -1 | 1) {
    const lv = sessionController.activeLevel;
    const sub = sessionController.activeSubLevel;
    if (!lv || !sub || lv.subLevels.length <= 1) return;
    const currentIdx = lv.subLevels.findIndex((s) => s.id === sub.id);
    if (currentIdx < 0) return;
    let cursor = currentIdx + delta;
    while (cursor >= 0 && cursor < lv.subLevels.length) {
      const candidate = lv.subLevels[cursor];
      if (
        candidate &&
        (learningStore.freeExploreEnabled || learningStore.subLevelUnlockMap[candidate.id])
      ) {
        startLevelSession(lv, candidate);
        return;
      }
      cursor += delta;
    }
  }

  const COACH_DISPLAY_CYCLE: readonly CoachDisplayState[] = ['both', 'keymap', 'hands', 'off'];

  function cycleLearningCoachMode() {
    const current = resolveCoachDisplayState(
      learningSettings.keymapEnabled,
      learningSettings.handGuideEnabled,
    );
    const idx = COACH_DISPLAY_CYCLE.indexOf(current);
    const next = COACH_DISPLAY_CYCLE[(idx + 1) % COACH_DISPLAY_CYCLE.length] ?? 'both';
    void learningSettings.setCoachDisplayState(next);
  }

  const shortcutSnapshot = $derived<LearningShortcutStateSnapshot>({
    pathname:
      page?.url?.pathname ??
      (typeof window !== 'undefined' ? window.location.pathname : '/learning'),
    isInArena,
    activeTab,
    engineState: sessionController.engineState,
    introPhase: sessionController.introGate.phase,
    isTyping: isInArena && sessionController.engineState === 'Running',
  });

  const shortcutActions: LearningShortcutActions = {
    switchTab: handleTabChange,
    exitToModes: () => {
      void exitLearningToModes();
    },
    stepChapter: stepSelectedChapter,
    toggleFreeExplore: () => {
      learningStore.setFreeExploreEnabled(!learningStore.freeExploreEnabled);
    },
    startRecommendedInSelectedChapter: startRecommendedInChapter,
    stepUnlockedSubLevel: stepActiveUnlockedSubLevel,
    restartStage: () => sessionController.restartLesson(),
    toggleHandGuide: () => {
      void learningSettings.toggleHandGuide();
    },
    toggleKeymap: () => {
      void learningSettings.toggleKeymap();
    },
    toggleSound: () => {
      void learningSettings.updateLearningSetting(
        'learning.pref.sound_enabled',
        String(!learningSettings.soundEnabled),
      );
    },
    toggleLiveTargets: () => {
      void learningSettings.updateLearningSetting(
        'learning.pref.show_live_targets',
        String(!learningSettings.showLiveTargets),
      );
    },
    toggleFingerLabels: () => {
      void learningSettings.updateLearningSetting(
        'learning.pref.hand_guide_finger_labels',
        String(!learningSettings.handGuideFingerLabels),
      );
    },
    toggleTipGlow: () => {
      void learningSettings.updateLearningSetting(
        'learning.pref.hand_guide_tip_glow',
        String(!learningSettings.handGuideTipGlow),
      );
    },
    cycleCoachMode: cycleLearningCoachMode,
  };

  // Deterministic scroll reset whenever switching tabs or entering/leaving Arena/Result
  $effect(() => {
    void activeTab;
    void isInArena;
    void headerMode;
    if (learningScrollEl) {
      learningScrollEl.scrollTop = 0;
    }
  });

  function handleNextLevel() {
    if (sessionController.activeLevel && nextSubLevelInSameLevel) {
      startLevelSession(sessionController.activeLevel, nextSubLevelInSameLevel);
      return;
    }
    if (!nextLevel || !canAdvanceToNextLevel) {
      exitArenaToMap();
      return;
    }
    startLevelSession(nextLevel, nextLevel.subLevels[0]);
  }

  onMount(async () => {
    if (typeof window !== 'undefined') {
      windowWidth = window.innerWidth;
      window.addEventListener('resize', handleWindowResize);
    }

    await ensureLearningLocalesRegistered();
    localesReady = true;

    setLearningProfileScope(profileStore.activeProfile?.uuid ?? null);

    // Pre-warm 2x HD hand sprite slices during idle curriculum browsing so entering any
    // sub-level Arena starts with 0ms cached slices and zero first-second raster stall.
    scheduleIdleHandSpritePreload();

    const [langs] = await Promise.all([
      contentApi.listLanguages().catch(() => []),
      learningStore.loadLearningState(),
    ]);

    if (Array.isArray(langs) && langs.length > 0) {
      contentLanguages = langs;
    }

    const recId = learningStore.recommendedNextLevelId;
    if (recId) {
      const recLv = learningStore.allLevels.find((l) => l.id === recId);
      if (recLv) {
        selectedChapterId = recLv.chapterId;
      }
    }
  });

  onDestroy(() => {
    if (resizeTimer) {
      clearTimeout(resizeTimer);
      resizeTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', handleWindowResize);
    }
    sessionController.closeSession();
  });
</script>

{#if localesReady}
<div class="flex-1 min-h-0 w-full h-full max-h-full overflow-hidden flex flex-col bg-tt-bg text-tt-text">
  <LearningHeader
    {activeTab}
    {isInArena}
    {headerMode}
    layoutMode={navLayoutMode}
    isDimmed={isHeaderDimmed}
    freeExploreEnabled={learningStore.freeExploreEnabled}
    earnedStars={learningStore.courseStats.earnedStars}
    maxStars={learningStore.courseStats.maxStars}
    completionPct={learningStore.courseStats.completionPct}
    certificateCount={learningStore.certifiedChapterCount}
    arenaTitle={activeArenaTitle}
    arenaStageLabel={activeArenaStageLabel}
    arenaSupportsLanguage={activeArenaSupportsLanguage}
    arenaShowUniversalBadge={activeArenaShowUniversalBadge}
    arenaLanguageMenuHeader={activeArenaLanguageMenuHeader}
    arenaLanguage={activeArenaLevelLanguage}
    languageOptions={isInArena ? activeArenaLanguageOptions : languageOptions}
    soundEnabled={learningSettings.soundEnabled}
    onback={handleBackNavigation}
    ontabchange={handleTabChange}
    onarenalanguagechange={handleArenaLevelLanguageChange}
    onrestart={() => sessionController.restartLesson()}
    ontogglesound={() => {
      void learningSettings.updateLearningSetting(
        'learning.pref.sound_enabled',
        String(!learningSettings.soundEnabled),
      );
    }}
    onopensettings={openSettingsFromArena}
    onopenshortcuts={() => shortcutsProviderRef?.toggleHelp()}
  />

  <div
    bind:this={learningScrollEl}
    class={[
      'flex-1 min-h-0 w-full [contain:layout_style]',
      isArenaTypingViewport
        ? 'flex flex-col overflow-hidden'
        : 'overflow-y-auto overflow-x-hidden',
    ].join(' ')}
    style="overscroll-behavior-y: contain;"
  >
    {#if isInArena}
      {#if sessionController.engineState === 'Finished' && sessionController.lastEvaluation}
        {#if ResultComponent}
          <ResultComponent
            evaluation={sessionController.lastEvaluation}
            chapter={activeChapterTransition.currentChapter}
            nextChapter={activeChapterTransition.nextChapter}
            isLastLevelInChapter={activeChapterTransition.isLastLevelInChapter}
            level={sessionController.activeLevel}
            subLevel={sessionController.activeSubLevel}
            hasNextSubLevelInSameLevel={Boolean(nextSubLevelInSameLevel)}
            hasNextLevel={canAdvanceToNextLevel}
            isFreeExplore={sessionController.isFreeExploreSession}
            issuedCertificate={sessionController.issuedCertificate}
            subLevelProgressById={learningStore.subLevelProgressById}
            subLevelUnlockMap={learningStore.subLevelUnlockMap}
            speedUnit={learningSettings.speedUnit}
            soundEnabled={learningSettings.soundEnabled}
            soundVolume={learningSettings.soundVolume}
            onretry={() => sessionController.restartLesson()}
            onnextlevel={handleNextLevel}
            onselectsublevel={(sub) => {
              if (sessionController.activeLevel) {
                startLevelSession(sessionController.activeLevel, sub);
              }
            }}
            onbacktomap={exitArenaToMap}
            onviewcertificate={(cert) => {
              inspectedCertificate = cert;
            }}
          />
        {/if}
      {:else if ArenaComponent}
        <ArenaComponent
          controller={sessionController}
          level={sessionController.activeLevel}
          {languageOptions}
          levelLanguage={activeArenaLevelLanguage}
          subLevelProgressById={learningStore.subLevelProgressById}
          subLevelUnlockMap={learningStore.subLevelUnlockMap}
          freeExploreEnabled={learningStore.freeExploreEnabled}
          onselectsublevel={(sub) => {
            if (sessionController.activeLevel) {
              startLevelSession(sessionController.activeLevel, sub);
            }
          }}
          onlevellanguagechange={handleArenaLevelLanguageChange}
          onrestart={() => sessionController.restartLesson()}
          onexit={exitArenaToMap}
          onopensettings={openSettingsFromArena}
          onopenshortcuts={() => shortcutsProviderRef?.toggleHelp()}
        />
      {/if}
    {:else if activeTab === 'curriculum'}
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col lg:flex-row items-start gap-5">
        <ChapterSidebar
          chapters={learningStore.chapters}
          summaries={learningStore.chapterSummaries}
          {selectedChapterId}
          freeExploreEnabled={learningStore.freeExploreEnabled}
          onselectchapter={(id) => {
            selectedChapterId = id;
          }}
          ontogglefreeexplore={(enabled) => {
            learningStore.setFreeExploreEnabled(enabled);
          }}
        />

        {#if selectedChapter}
          <ChapterDetailPanel
            chapter={selectedChapter}
            chapterSummary={selectedChapterSummary}
            chapterLanguage={learningStore.getEffectiveChapterLanguage(selectedChapter.id)}
            {languageOptions}
            chapterLanguageOptions={selectedChapterLanguageOptions}
            freeExploreEnabled={learningStore.freeExploreEnabled}
            progressByLevelId={learningStore.progressByLevelId}
            subLevelProgressById={learningStore.subLevelProgressById}
            levelUnlockMap={learningStore.levelUnlockMap}
            subLevelUnlockMap={learningStore.subLevelUnlockMap}
            levelSubLevelSummaries={learningStore.levelSubLevelSummaries}
            recommendedLevelId={learningStore.recommendedNextLevelId}
            chapterCertificate={learningStore.certificateByChapterId[selectedChapter.id] ?? null}
            nextChapter={selectedChapterNextChapter}
            speedUnit={learningSettings.speedUnit}
            getLevelLanguage={learningStore.getEffectiveLevelLanguage}
            getLevelLanguageOptions={getLevelLanguageOptionsForCard}
            getCompletedLanguagesForLevel={getCompletedLanguagesForCard}
            onchapterlanguagechange={learningStore.setChapterLanguage}
            onlevellanguagechange={learningStore.setLevelLanguage}
            onstartlevel={(lv) => startLevelSession(lv)}
            onstartsublevel={(lv, sub) => startLevelSession(lv, sub)}
            onopencertificate={(cert) => {
              inspectedCertificate = cert;
            }}
          />
        {/if}
      </div>
    {:else if activeTab === 'mastery'}
      <div class="max-w-6xl mx-auto px-4 sm:px-6 pt-5 pb-8">
        {#if MasteryComponent}
          <MasteryComponent
            keyMasteryByChar={learningStore.keyMasteryByChar}
            chapters={learningStore.chapters}
            levelUnlockMap={learningStore.levelUnlockMap}
            freeExploreEnabled={learningStore.freeExploreEnabled}
            speedUnit={learningSettings.speedUnit}
            onopenlesson={(lv) => startLevelSession(lv)}
            oninspectchapter={(chapterId) => {
              selectedChapterId = chapterId;
              activeTab = 'curriculum';
            }}
          />
        {/if}
      </div>
    {:else if activeTab === 'settings'}
      {#if SettingsComponent}
        <SettingsComponent {languageOptions} />
      {/if}
    {:else}
      <CertificatesGalleryView
        certificates={learningStore.certificates}
        chapters={learningStore.chapters}
        {resolveLanguageLabel}
        resolveChapterEvaluation={learningStore.getChapterCertificateEvaluation}
        speedUnit={learningSettings.speedUnit}
        ongotocurriculum={() => {
          activeTab = 'curriculum';
        }}
        oninspectcertificate={(cert) => {
          inspectedCertificate = cert;
        }}
      />
    {/if}
  </div>

  <!-- Compact Bottom Tabbar (<1024px) outside active Arena typing (Classic Mode parity) -->
  {#if headerMode === 'browse' && navLayoutMode !== 'toolbar'}
    <LearningMobileTabbar
      mode={navLayoutMode}
      {displayedTab}
      certificateCount={learningStore.certifiedChapterCount}
      ontabchange={handleTabChange}
    />
  {/if}

  <CertificateModal
    certificate={inspectedCertificate}
    allCertificates={learningStore.certificates}
    chapters={learningStore.chapters}
    profileName={profileStore.activeProfile?.name ?? t('learning.certificates.defaultLearner')}
    {resolveLanguageLabel}
    resolveChapterEvaluation={learningStore.getChapterCertificateEvaluation}
    speedUnit={learningSettings.speedUnit}
    onclose={() => {
      inspectedCertificate = null;
    }}
  />

  <LearningShortcutsProvider
    bind:this={shortcutsProviderRef}
    snapshot={shortcutSnapshot}
    actions={shortcutActions}
  />
</div>
{/if}
