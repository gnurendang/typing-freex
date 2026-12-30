/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, version 3 of the License.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import {
  TypingEngine,
  type EngineSnapshot,
  type EngineState,
  type FinalResult,
  type LiveMetrics,
  type WordState,
} from '@/core/typing-engine';
import type { LearningLevelDef } from '@/core/learning/curriculum-schema';
import type { LearningSubLevelDef } from '@/core/learning/sublevel-blueprint';
import {
  resolveWordlistPackCode,
  UNIVERSAL_LEARNING_LANGUAGE,
} from '@/core/learning/learning-language';
import {
  evaluateLessonAttempt,
  type LessonEvaluationResult,
} from '@/core/learning/learning-evaluator';
import {
  evaluateMascotCoachState,
  type MascotCoachState,
} from '@/core/learning/mascot-coach';
import {
  buildStaticStageContext,
  resolveStageInstruction,
  type StageInstructionState,
  type StaticStageInstructionContext,
  type TileBoxWindow,
} from '@/core/learning/stage-instruction';
import {
  buildTileBoxIndex,
  EMPTY_TILE_BOX_INDEX,
  sliceTileBoxWindow,
  type TileBoxIndex,
} from '@/core/learning/tile-box-index';
import {
  EMPTY_DRILL_DENSITY,
  measureDrillDensity,
  type DrillDensityMetrics,
} from '@/core/learning/stage-typography';
import {
  advanceIntroGateOnKey,
  createInitialIntroGateState,
  dismissIntroGate,
  getIntroGateEffectiveTargetChar,
  type IntroGateState,
} from '@/core/learning/intro-gate';
import type { LearningCertificateDto } from '@/core/ipc/contracts';
import { contentApi } from '@/core/ipc/client';
import {
  DEFAULT_KEYBOARD_LAYOUT,
  evaluateReactPulse,
  resolveNextKeyCode,
} from '@/core/keymap';
import { hintForChar } from '@/core/hand-guide';
import { useRaf } from '#lib/shared/actions/raf.svelte.js';
import { useLearningHandGuideController } from './learning-hand-guide.controller.svelte.js';
import { useTypingSoundController } from '#lib/modules/typing-sound/controllers/typing-sound.controller.svelte.js';
import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
import { useLearningStore } from '../stores/learning.store.svelte.js';
import { useLearningSettingsStore } from '../stores/learning-settings.store.svelte.js';
import {
  accuracyBandToRepresentativeValue,
  resolveAccuracyFeedbackBand,
  shouldApplyEngineSnapshot,
  shouldUpdateWordBuffer,
} from '../logic/learning-snapshot-gate.js';

type DrillSynthesizerModule = typeof import('@/core/learning/drill-synthesizer');

const wordlistByPackCache: Record<string, readonly string[]> = Object.create(null);
let cachedSynthesizerModule: DrillSynthesizerModule | null = null;

async function getDrillSynthesizer(): Promise<DrillSynthesizerModule> {
  if (cachedSynthesizerModule) return cachedSynthesizerModule;
  cachedSynthesizerModule = await import('@/core/learning/drill-synthesizer');
  return cachedSynthesizerModule;
}

const INITIAL_METRICS: LiveMetrics = Object.freeze({
  wpm: 0,
  rawWpm: 0,
  accuracy: 100,
  consistency: null,
  correctChars: 0,
  incorrectChars: 0,
  extraChars: 0,
  missedChars: 0,
  characterProducingKeystrokes: 0,
  totalKeystrokes: 0,
});

export function useLearningSessionController() {
  const learningStore = useLearningStore();
  const learningSettings = useLearningSettingsStore();
  const handController = useLearningHandGuideController();
  const soundController = useTypingSoundController();

  let engine: TypingEngine | null = null;
  let unsubscribeEngine: (() => void) | null = null;
  let suspendTimeoutId: ReturnType<typeof setTimeout> | null = null;
  let lastRevision = -1;
  let lastBufferRevision = -1;
  let tileBoxIndex: TileBoxIndex = EMPTY_TILE_BOX_INDEX;

  let activeLevel = $state.raw<LearningLevelDef | null>(null);
  let activeSubLevel = $state.raw<LearningSubLevelDef | null>(null);
  let isFreeExploreSession = $state<boolean>(false);
  let sessionSeed = $state<number>(1337);
  let words = $state.raw<WordState[]>([]);
  let currentWordIndex = $state<number>(0);
  let currentCharIndex = $state<number>(0);
  let sessionRevision = $state<number>(0);
  let engineState = $state<EngineState>('Idle');
  let metrics = $state.raw<LiveMetrics>(INITIAL_METRICS);
  let elapsedSeconds = $state<number>(0);
  let isFocused = $state<boolean>(false);
  let lastEvaluation = $state.raw<LessonEvaluationResult | null>(null);
  let issuedCertificate = $state.raw<LearningCertificateDto | null>(null);
  let isSavingResult = $state<boolean>(false);
  let introGate = $state.raw<IntroGateState>(
    createInitialIntroGateState({
      level: null,
      subLevel: null,
    }),
  );
  let lastMistypedChar = $state<string | null>(null);
  let errorFlashSeq = $state<number>(0);
  let drillDensity = $state.raw<DrillDensityMetrics>(EMPTY_DRILL_DENSITY);
  let staticStageContext = $state.raw<StaticStageInstructionContext>(
    buildStaticStageContext({
      level: null,
      subLevel: null,
      targetWpm: 25,
      targetAccuracy: 94,
    }),
  );
  let isComposing = false;

  let keymapPulseHandler: ((code: string, isCorrect: boolean) => void) | null = null;

  // Smart RAF loop (Classic Mode parity): ticks strictly while Running, zero idle timer churn.
  const { start: startRaf, stop: stopRaf } = useRaf((nowTimestamp) => {
    if (engine && engineState === 'Running') {
      engine.dispatch({ type: 'TICK', timestamp: nowTimestamp });
    }
  });

  function clearSuspendTimer() {
    if (suspendTimeoutId !== null) {
      clearTimeout(suspendTimeoutId);
      suspendTimeoutId = null;
    }
  }

  function stopTicker() {
    stopRaf();
    clearSuspendTimer();
  }

  function applySnapshot(snapshot: EngineSnapshot) {
    if (!shouldApplyEngineSnapshot(lastRevision, engineState, snapshot)) {
      return;
    }
    lastRevision = snapshot.revision;

    // Gate `words` updates strictly on `bufferRevision` so pure timer TICKs never
    // assign a new `[...words]` array reference or wake up stage/WordStream effects.
    if (shouldUpdateWordBuffer(lastBufferRevision, snapshot)) {
      lastBufferRevision = snapshot.bufferRevision ?? snapshot.revision;
      words = snapshot.words;
      currentWordIndex = snapshot.currentWordIndex;
      currentCharIndex = snapshot.currentCharIndex;
    }

    engineState = snapshot.state;
    metrics = snapshot.metrics;
    elapsedSeconds = Math.round((snapshot.activeElapsedMs / 1000) * 10) / 10;
    typingActivity.set(snapshot.state === 'Running');

    if (snapshot.state === 'Running') {
      clearSuspendTimer();
      startRaf();
    } else {
      stopRaf();
      if (snapshot.state === 'Suspended') {
        clearSuspendTimer();
        const timeoutMs = (snapshot.config.suspendTimeoutMs ?? 10000) + 20;
        suspendTimeoutId = setTimeout(() => {
          suspendTimeoutId = null;
          if (engine && engineState === 'Suspended') {
            engine.dispatch({ type: 'TICK', timestamp: performance.now() });
          }
        }, timeoutMs);
      } else {
        clearSuspendTimer();
      }
    }
  }

  async function finalizeActiveSession() {
    if (!engine || !activeLevel) return;
    stopTicker();
    typingActivity.set(false);

    const finalResult: FinalResult = engine.finalize(performance.now());
    const evaluation = evaluateLessonAttempt(activeLevel, finalResult, activeSubLevel);
    lastEvaluation = evaluation;

    // Free Explore mode never records stars, completion progress, or certificates
    // so Guided By-Level progression remains strictly isolated.
    if (isFreeExploreSession) {
      issuedCertificate = null;
      return;
    }

    const capturedRevision = sessionRevision;
    isSavingResult = true;
    try {
      const certificate = await learningStore.recordLessonCompletion(
        activeLevel,
        evaluation,
        activeSubLevel,
      );
      if (capturedRevision === sessionRevision) {
        issuedCertificate = certificate;
      }
    } finally {
      if (capturedRevision === sessionRevision) {
        isSavingResult = false;
      }
    }
  }

  function mountEngineWithText(text: string, engineLanguage: string) {
    sessionRevision += 1;
    stopTicker();
    unsubscribeEngine?.();
    handController.reset();
    lastEvaluation = null;
    issuedCertificate = null;
    isSavingResult = false;
    lastRevision = -1;
    lastBufferRevision = -1;

    const cleanWords = text.split(/\s+/).filter(Boolean);
    drillDensity = measureDrillDensity(cleanWords);
    staticStageContext = buildStaticStageContext({
      level: activeLevel,
      subLevel: activeSubLevel,
      targetWpm: activeSubLevel?.criteria.minWpm ?? activeLevel?.criteria.minWpm ?? 25,
      targetAccuracy: activeSubLevel?.criteria.minAccuracy ?? activeLevel?.criteria.minAccuracy ?? 94,
    });

    engine = new TypingEngine(
      {
        mode: 'words',
        wordLimit: cleanWords.length,
        language: engineLanguage,
        difficulty: 'normal',
        strictSpace: false,
        stopOnError: 'off',
        backspaceThroughWords: false,
        forgivingAccuracy: false,
      },
      text,
    );

    const initialSnap = engine.getSnapshot(performance.now());
    tileBoxIndex = buildTileBoxIndex(initialSnap.words);

    unsubscribeEngine = engine.subscribe((snap) => {
      applySnapshot(snap);
      if (snap.state === 'Finished') {
        void finalizeActiveSession();
      }
    });

    applySnapshot(initialSnap);
  }

  async function resolveOptionalWordlist(
    language: string,
    needsDictionary: boolean,
  ): Promise<readonly string[]> {
    if (!needsDictionary) return [];
    const packCode = resolveWordlistPackCode(language);
    const cached = wordlistByPackCache[packCode];
    if (cached) return cached;

    try {
      const list = await contentApi.getWordlist(packCode);
      if (Array.isArray(list) && list.length > 0) {
        wordlistByPackCache[packCode] = list;
        return list;
      }
    } catch {
      // Fallback to single-source bundled offline registry
    }
    const { getWordlist } = await import('@/core/text-tools');
    const bundled = getWordlist(packCode);
    if (bundled.length > 0) {
      wordlistByPackCache[packCode] = bundled;
    }
    return bundled;
  }

  function resolveInitialSubLevel(
    level: LearningLevelDef,
    requestedSubLevel?: LearningSubLevelDef | null,
  ): LearningSubLevelDef | null {
    if (requestedSubLevel && requestedSubLevel.levelId === level.id) {
      return requestedSubLevel;
    }
    const summary = learningStore.levelSubLevelSummaries[level.id];
    if (summary) {
      const match = level.subLevels.find((s) => s.id === summary.nextRecommendedSubLevelId);
      if (match) return match;
    }
    return level.subLevels[0] ?? null;
  }

  async function startLevel(
    level: LearningLevelDef,
    subLevel?: LearningSubLevelDef | null,
    seed = Date.now(),
  ) {
    const targetSub = resolveInitialSubLevel(level, subLevel);
    activeLevel = level;
    activeSubLevel = targetSub;
    isFreeExploreSession = learningStore.freeExploreEnabled;
    sessionSeed = seed;
    lastMistypedChar = null;
    errorFlashSeq = 0;
    introGate = createInitialIntroGateState({
      level,
      subLevel: targetSub,
      policy: 'typing_com_standard',
    });

    const effectiveLang = learningStore.getEffectiveSubLevelLanguage(level, targetSub);
    const isCurated =
      effectiveLang === 'en' ||
      effectiveLang === 'id' ||
      effectiveLang === UNIVERSAL_LEARNING_LANGUAGE;
    const subSupportsLang = targetSub ? targetSub.supportsLanguage : level.supportsLanguage;
    const needsDict =
      subSupportsLang &&
      effectiveLang !== UNIVERSAL_LEARNING_LANGUAGE &&
      (level.archetype === 'weak_spot_clinic' || !isCurated);
    const [dictionaryWords, synthesizer] = await Promise.all([
      resolveOptionalWordlist(effectiveLang, needsDict),
      getDrillSynthesizer(),
    ]);

    const text = synthesizer.synthesizeLessonText({
      level,
      subLevel: targetSub,
      language: effectiveLang,
      seed,
      weakKeys: learningStore.weakestKeys,
      dictionaryWords,
    });
    mountEngineWithText(text, effectiveLang);
  }

  function restartLesson() {
    const nextSeed = sessionSeed + 1;
    if (activeLevel) {
      void startLevel(activeLevel, activeSubLevel, nextSeed);
    }
  }

  function closeSession() {
    stopTicker();
    handController.reset();
    unsubscribeEngine?.();
    unsubscribeEngine = null;
    engine = null;
    lastRevision = -1;
    lastBufferRevision = -1;
    tileBoxIndex = EMPTY_TILE_BOX_INDEX;
    activeLevel = null;
    activeSubLevel = null;
    isFreeExploreSession = false;
    lastEvaluation = null;
    issuedCertificate = null;
    isSavingResult = false;
    lastMistypedChar = null;
    errorFlashSeq = 0;
    introGate = createInitialIntroGateState({
      level: null,
      subLevel: null,
    });
    engineState = 'Idle';
    words = [];
    metrics = INITIAL_METRICS;
    drillDensity = EMPTY_DRILL_DENSITY;
    typingActivity.set(false);
  }

  function confirmIntroGateClick() {
    if (introGate.phase === 'none') return;
    if (learningSettings.soundEnabled) {
      soundController.playClick('Enter', {
        forcePlay: true,
        clickPackId: learningSettings.soundClickPack,
        volume: learningSettings.soundVolume,
      });
    }
    introGate = dismissIntroGate(introGate);
  }

  const practiceExpectedChar = $derived.by<string | null>(() => {
    const word = words[currentWordIndex];
    if (!word) return null;
    if (currentCharIndex < word.target.length) {
      return word.target[currentCharIndex] ?? null;
    }
    if (currentWordIndex < words.length - 1) {
      return ' ';
    }
    return null;
  });

  const nextExpectedChar = $derived.by<string | null>(() => {
    const gateTarget = getIntroGateEffectiveTargetChar(introGate);
    if (gateTarget !== null) return gateTarget;
    return practiceExpectedChar;
  });

  const nextKeyHint = $derived.by(() => resolveNextKeyCode(nextExpectedChar));

  const isNextShiftRequired = $derived.by(() => {
    if (!nextExpectedChar) return false;
    const hint = hintForChar(DEFAULT_KEYBOARD_LAYOUT, nextExpectedChar);
    return Boolean(hint?.shiftFinger);
  });

  const displayWpm = $derived(Math.round(metrics.wpm));
  const displayAccuracy = $derived(Math.round(metrics.accuracy));
  const activeTargetWpm = $derived(
    activeSubLevel?.criteria.minWpm ?? activeLevel?.criteria.minWpm ?? 25,
  );
  const activeTargetAccuracy = $derived(
    activeSubLevel?.criteria.minAccuracy ?? activeLevel?.criteria.minAccuracy ?? 94,
  );
  const accuracyFeedbackBand = $derived(
    resolveAccuracyFeedbackBand(metrics.accuracy, activeTargetAccuracy),
  );

  const handVisualState = $derived.by(() =>
    handController.getVisualState(nextExpectedChar, engineState, learningSettings.handGuideMode),
  );

  const mascotCoachState = $derived.by<MascotCoachState>(() =>
    evaluateMascotCoachState({
      level: activeLevel,
      subLevel: activeSubLevel,
      engineState,
      nextExpectedChar,
      currentWordIndex,
      totalWords: words.length,
      wpm: displayWpm,
      accuracy: displayAccuracy,
      targetWpm: activeTargetWpm,
      targetAccuracy: activeTargetAccuracy,
    }),
  );

  // Uses precomputed `staticStageContext` and quantized `accuracyFeedbackBand` so
  // floating-point WPM/accuracy ticks never trigger stage instruction recalculation.
  const stageInstruction = $derived.by<StageInstructionState>(() =>
    resolveStageInstruction(
      {
        level: activeLevel,
        subLevel: activeSubLevel,
        engineState,
        nextExpectedChar,
        currentWordIndex,
        totalWords: words.length,
        wpm: 0,
        accuracy: accuracyBandToRepresentativeValue(accuracyFeedbackBand, activeTargetAccuracy),
        targetWpm: activeTargetWpm,
        targetAccuracy: activeTargetAccuracy,
      },
      staticStageContext,
    ),
  );

  // O(windowSize) slice using precomputed `tileBoxIndex` (zero full-drill flattening).
  const tileBoxWindow = $derived.by<TileBoxWindow>(() =>
    staticStageContext.displayMode === 'tile_boxes'
      ? sliceTileBoxWindow(tileBoxIndex, words, currentWordIndex, currentCharIndex, 8)
      : sliceTileBoxWindow(EMPTY_TILE_BOX_INDEX, words, 0, 0, 8),
  );

  function setKeymapPulseHandler(handler: ((code: string, isCorrect: boolean) => void) | null) {
    keymapPulseHandler = handler;
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (!engine) return;
    if (e.isComposing || e.key === 'Process' || e.key === 'Dead') {
      isComposing = true;
      return;
    }
    if (isComposing) return;
    if (e.ctrlKey || e.metaKey || (e.altKey && !e.getModifierState('AltGraph'))) {
      return;
    }
    if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta' || e.key === 'CapsLock') {
      return;
    }

    if (e.key === ' ' && activeSubLevel && !activeSubLevel.requiresSpace) {
      e.preventDefault();
      return;
    }

    const expectedBefore = nextExpectedChar;
    const isActionKey = e.key === 'Backspace' || e.key === ' ' || e.key === 'Enter' || e.key.length === 1;
    if (!isActionKey) return;

    e.preventDefault();
    const now = performance.now();

    // Intercept Intro Gate phases BEFORE starting TypingEngine timers or WPM metrics
    if (introGate.phase !== 'none') {
      const gateResult = advanceIntroGateOnKey(introGate, e.key, e.code);
      introGate = gateResult.nextState;

      if (e.key !== 'Backspace') {
        const isCorrectGateKey = gateResult.matchedTargetKey || gateResult.dismissedGate;
        keymapPulseHandler?.(e.code, isCorrectGateKey);
        if (learningSettings.handGuideEnabled && learningSettings.handGuideMode !== 'static') {
          handController.registerKeyPress(e.code, gateResult.shouldPlayError, now, e.key);
        }

        if (learningSettings.soundEnabled) {
          if (gateResult.shouldPlaySuccess) {
            soundController.playClick(e.code, {
              forcePlay: true,
              clickPackId: learningSettings.soundClickPack,
              volume: learningSettings.soundVolume,
            });
          } else if (gateResult.shouldPlayError) {
            soundController.playError({
              forcePlay: true,
              errorPackId: learningSettings.soundErrorPack,
              volume: learningSettings.soundVolume,
            });
          }
        }
      }
      return;
    }

    if (e.key !== 'Backspace') {
      const pulse = evaluateReactPulse({ code: e.code, key: e.key }, expectedBefore, 'words');
      keymapPulseHandler?.(pulse.code, pulse.isCorrect);
      if (learningSettings.handGuideEnabled && learningSettings.handGuideMode !== 'static') {
        handController.registerKeyPress(e.code, !pulse.isCorrect, now, e.key);
      }

      if (pulse.isCorrect) {
        lastMistypedChar = null;
      } else {
        lastMistypedChar = e.key === ' ' ? '␣' : e.key.length === 1 ? e.key : null;
        errorFlashSeq += 1;
      }

      if (learningSettings.soundEnabled) {
        if (pulse.isCorrect) {
          soundController.playClick(e.code, {
            forcePlay: true,
            clickPackId: learningSettings.soundClickPack,
            volume: learningSettings.soundVolume,
          });
        } else {
          soundController.playError({
            forcePlay: true,
            errorPackId: learningSettings.soundErrorPack,
            volume: learningSettings.soundVolume,
          });
        }
      }
    } else {
      lastMistypedChar = null;
    }

    engine.dispatch({
      type: 'KEY_DOWN',
      code: e.code,
      key: e.key,
      timestamp: now,
      repeat: e.repeat,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      altKey: e.altKey,
      metaKey: e.metaKey,
      altGraphKey: e.getModifierState('AltGraph'),
      isComposing: e.isComposing,
    });

    // Non-spaced isolation drills contain a single continuous word; auto-advance completion
    // once all target characters have been typed so mistypes never leave the user stranded.
    if (
      activeSubLevel &&
      !activeSubLevel.requiresSpace &&
      engineState === 'Running' &&
      words.length > 0 &&
      currentWordIndex === words.length - 1 &&
      currentCharIndex >= (words[words.length - 1]?.target.length ?? 0)
    ) {
      engine.dispatch({ type: 'SPACE', timestamp: now });
    }
  }

  function handleCompositionEnd(data: string) {
    isComposing = false;
    if (!engine || !data) return;
    const now = performance.now();
    for (const ch of data) {
      if (ch === ' ') {
        engine.dispatch({ type: 'SPACE', timestamp: now });
      } else {
        engine.dispatch({ type: 'CHARACTER_INPUT', char: ch, timestamp: now });
      }
    }
  }

  function setFocus(focused: boolean) {
    isFocused = focused;
    if (!engine) return;
    if (!focused && engineState === 'Running') {
      engine.dispatch({ type: 'FOCUS_LOST', timestamp: performance.now(), behavior: 'suspend' });
    } else if (focused && engineState === 'Suspended') {
      engine.dispatch({ type: 'FOCUS_GAINED', timestamp: performance.now() });
    }
  }

  return {
    get activeLevel() {
      return activeLevel;
    },
    get activeSubLevel() {
      return activeSubLevel;
    },
    get isFreeExploreSession() {
      return isFreeExploreSession;
    },
    get words() {
      return words;
    },
    get currentWordIndex() {
      return currentWordIndex;
    },
    get currentCharIndex() {
      return currentCharIndex;
    },
    get sessionRevision() {
      return sessionRevision;
    },
    get engineState() {
      return engineState;
    },
    get metrics() {
      return metrics;
    },
    get displayWpm() {
      return displayWpm;
    },
    get displayAccuracy() {
      return displayAccuracy;
    },
    get elapsedSeconds() {
      return elapsedSeconds;
    },
    get isFocused() {
      return isFocused;
    },
    get lastEvaluation() {
      return lastEvaluation;
    },
    get issuedCertificate() {
      return issuedCertificate;
    },
    get isSavingResult() {
      return isSavingResult;
    },
    get nextExpectedChar() {
      return nextExpectedChar;
    },
    get nextKeyHint() {
      return nextKeyHint;
    },
    get isNextShiftRequired() {
      return isNextShiftRequired;
    },
    get handVisualState() {
      return handVisualState;
    },
    get mascotCoachState() {
      return mascotCoachState;
    },
    get stageInstruction() {
      return stageInstruction;
    },
    get tileBoxWindow() {
      return tileBoxWindow;
    },
    get introGate() {
      return introGate;
    },
    get lastMistypedChar() {
      return lastMistypedChar;
    },
    get errorFlashSeq() {
      return errorFlashSeq;
    },
    get drillDensity() {
      return drillDensity;
    },
    startLevel,
    restartLesson,
    closeSession,
    confirmIntroGateClick,
    setKeymapPulseHandler,
    handleKeyDown,
    handleCompositionEnd,
    setFocus,
  };
}
