/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { settingsApi } from '@/core/ipc/client';
import type { SpeedUnit } from '@/core/typing-engine';
import {
  cycleSmoothCaretSpeed,
  normalizeSmoothCaretSpeed,
  type CaretVisualStyle,
  type SmoothCaretSpeed,
} from '@/core/caret';
import type {
  KeymapLegendStyle,
  KeymapShowKeys,
  KeymapStyle,
} from '@/core/keymap';
import type {
  HandGuideHands,
  HandGuideLegendStyle,
  HandGuideMode,
  HandGuideStyle,
} from '@/core/hand-guide';
import {
  DEFAULT_LEARNING_SETTINGS,
  LEARNING_SETTING_DB_KEYS,
  LEARNING_SETTINGS_STORAGE_PREFIX,
  VALID_LEARNING_CARET_STYLES,
  VALID_LEARNING_HAND_LEGENDS,
  VALID_LEARNING_HAND_MODES,
  VALID_LEARNING_HAND_VISIBILITY,
  VALID_LEARNING_KEYMAP_LEGENDS,
  VALID_LEARNING_KEYMAP_MODES,
  VALID_LEARNING_KEYMAP_SHOW_KEYS,
  VALID_LEARNING_KEYMAP_STYLES,
  VALID_LEARNING_SPEED_UNITS,
  type LearningCoachMode,
} from '../logic/learning-settings-defaults.js';
import {
  isValidClickPackId,
  isValidErrorPackId,
} from '#lib/modules/typing-sound/logic/sound-pack-registry.js';
import {
  clampLearningScaleSize,
  coachFlagsFromDisplayState,
  normalizeLearningHandStyle,
  parseLearningBoolean,
  parseLearningClampedScale,
  parseLearningOneOf,
  parseLearningPackId,
  parseLearningSmoothCaretSpeed,
  parseLearningSoundVolume,
  resolveCoachDisplayState,
  resolveMutuallyExclusiveCoachFlags,
  type CoachDisplayState,
} from '../logic/learning-settings-codec.js';

let activeProfileUuid = $state<string | null>(null);
let loadedForProfile = $state<string | null>(null);
let isLoading = $state<boolean>(false);

let speedUnit = $state<SpeedUnit>(DEFAULT_LEARNING_SETTINGS.speedUnit);
let caretStyle = $state<CaretVisualStyle>(DEFAULT_LEARNING_SETTINGS.caretStyle);
let smoothCaret = $state<SmoothCaretSpeed>(DEFAULT_LEARNING_SETTINGS.smoothCaret);
let showLiveTargets = $state<boolean>(DEFAULT_LEARNING_SETTINGS.showLiveTargets);
let keymapEnabled = $state<boolean>(DEFAULT_LEARNING_SETTINGS.keymapEnabled);
let handGuideEnabled = $state<boolean>(DEFAULT_LEARNING_SETTINGS.handGuideEnabled);
let keymapMode = $state<LearningCoachMode>(DEFAULT_LEARNING_SETTINGS.keymapMode);
let keymapStyle = $state<KeymapStyle>(DEFAULT_LEARNING_SETTINGS.keymapStyle);
let keymapLegendStyle = $state<KeymapLegendStyle>(DEFAULT_LEARNING_SETTINGS.keymapLegendStyle);
let keymapShowKeys = $state<KeymapShowKeys>(DEFAULT_LEARNING_SETTINGS.keymapShowKeys);
let keymapSize = $state<number>(DEFAULT_LEARNING_SETTINGS.keymapSize);
let handGuideMode = $state<HandGuideMode>(DEFAULT_LEARNING_SETTINGS.handGuideMode);
let handGuideStyle = $state<HandGuideStyle>(DEFAULT_LEARNING_SETTINGS.handGuideStyle);
let handGuideLegendStyle = $state<HandGuideLegendStyle>(
  DEFAULT_LEARNING_SETTINGS.handGuideLegendStyle,
);
let handGuideHands = $state<HandGuideHands>(DEFAULT_LEARNING_SETTINGS.handGuideHands);
let handGuideSize = $state<number>(DEFAULT_LEARNING_SETTINGS.handGuideSize);
let handGuideTipGlow = $state<boolean>(DEFAULT_LEARNING_SETTINGS.handGuideTipGlow);
let handGuideFingerLabels = $state<boolean>(DEFAULT_LEARNING_SETTINGS.handGuideFingerLabels);
let soundEnabled = $state<boolean>(DEFAULT_LEARNING_SETTINGS.soundEnabled);
let soundVolume = $state<number>(DEFAULT_LEARNING_SETTINGS.soundVolume);
let soundClickPack = $state<string>(DEFAULT_LEARNING_SETTINGS.soundClickPack);
let soundErrorPack = $state<string>(DEFAULT_LEARNING_SETTINGS.soundErrorPack);

function storageKeyFor(dbKey: string): string {
  const shortKey = dbKey.replace('learning.pref.', '');
  return activeProfileUuid
    ? `${LEARNING_SETTINGS_STORAGE_PREFIX}${activeProfileUuid}.${shortKey}`
    : `${LEARNING_SETTINGS_STORAGE_PREFIX}default.${shortKey}`;
}

function readLocalPref(dbKey: string): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    return window.localStorage.getItem(storageKeyFor(dbKey));
  } catch {
    return null;
  }
}

function writeLocalPref(dbKey: string, value: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(storageKeyFor(dbKey), value);
  } catch {
    // Ignore storage quota issues
  }
}

async function persistEntries(entries: Record<string, string>): Promise<void> {
  for (const [k, v] of Object.entries(entries)) {
    writeLocalPref(k, v);
  }
  try {
    await settingsApi.set(entries);
  } catch {
    // Keep local preference active even if IPC write is unavailable in test/browser mode
  }
}

function applyRawRecord(data: Readonly<Record<string, string | null | undefined>>): void {
  const su = parseLearningOneOf(data['learning.pref.speed_unit'], VALID_LEARNING_SPEED_UNITS);
  speedUnit = su ?? DEFAULT_LEARNING_SETTINGS.speedUnit;

  const cs = parseLearningOneOf(data['learning.pref.caret_style'], VALID_LEARNING_CARET_STYLES);
  caretStyle = cs ?? DEFAULT_LEARNING_SETTINGS.caretStyle;

  const sc = parseLearningSmoothCaretSpeed(data['learning.pref.smooth_caret']);
  smoothCaret = sc ?? DEFAULT_LEARNING_SETTINGS.smoothCaret;

  const lt = parseLearningBoolean(data['learning.pref.show_live_targets']);
  showLiveTargets = lt ?? DEFAULT_LEARNING_SETTINGS.showLiveTargets;

  const coachFlags = resolveMutuallyExclusiveCoachFlags(
    data['learning.pref.keymap_enabled'],
    data['learning.pref.hand_guide_enabled'],
    data['learning.pref.coach_display'],
  );
  keymapEnabled = coachFlags.keymapEnabled;
  handGuideEnabled = coachFlags.handGuideEnabled;

  const km = parseLearningOneOf(data['learning.pref.keymap_mode'], VALID_LEARNING_KEYMAP_MODES);
  keymapMode = km ?? DEFAULT_LEARNING_SETTINGS.keymapMode;

  const ks = parseLearningOneOf(data['learning.pref.keymap_style'], VALID_LEARNING_KEYMAP_STYLES);
  keymapStyle = ks ?? DEFAULT_LEARNING_SETTINGS.keymapStyle;

  const kl = parseLearningOneOf(
    data['learning.pref.keymap_legend'],
    VALID_LEARNING_KEYMAP_LEGENDS,
  );
  keymapLegendStyle = kl ?? DEFAULT_LEARNING_SETTINGS.keymapLegendStyle;

  const ksk = parseLearningOneOf(
    data['learning.pref.keymap_show_keys'],
    VALID_LEARNING_KEYMAP_SHOW_KEYS,
  );
  keymapShowKeys = ksk ?? DEFAULT_LEARNING_SETTINGS.keymapShowKeys;

  const ksz = parseLearningClampedScale(data['learning.pref.keymap_size']);
  const hsz = parseLearningClampedScale(data['learning.pref.hand_guide_size']);
  const unifiedScale = ksz ?? hsz ?? DEFAULT_LEARNING_SETTINGS.keymapSize;
  keymapSize = unifiedScale;
  handGuideSize = unifiedScale;

  const hm = parseLearningOneOf(data['learning.pref.hand_guide_mode'], VALID_LEARNING_HAND_MODES);
  handGuideMode = hm ?? DEFAULT_LEARNING_SETTINGS.handGuideMode;

  handGuideStyle = normalizeLearningHandStyle(data['learning.pref.hand_guide_style']);

  const hl = parseLearningOneOf(
    data['learning.pref.hand_guide_legend'],
    VALID_LEARNING_HAND_LEGENDS,
  );
  handGuideLegendStyle = hl ?? DEFAULT_LEARNING_SETTINGS.handGuideLegendStyle;

  const hh = parseLearningOneOf(
    data['learning.pref.hand_guide_hands'],
    VALID_LEARNING_HAND_VISIBILITY,
  );
  handGuideHands = hh ?? DEFAULT_LEARNING_SETTINGS.handGuideHands;

  const htg = parseLearningBoolean(data['learning.pref.hand_guide_tip_glow']);
  handGuideTipGlow = htg ?? DEFAULT_LEARNING_SETTINGS.handGuideTipGlow;

  const hfl = parseLearningBoolean(data['learning.pref.hand_guide_finger_labels']);
  handGuideFingerLabels = hfl ?? DEFAULT_LEARNING_SETTINGS.handGuideFingerLabels;

  const se = parseLearningBoolean(data['learning.pref.sound_enabled']);
  soundEnabled = se ?? DEFAULT_LEARNING_SETTINGS.soundEnabled;

  const sv = parseLearningSoundVolume(data['learning.pref.sound_volume']);
  soundVolume = sv ?? DEFAULT_LEARNING_SETTINGS.soundVolume;

  const scp = parseLearningPackId(data['learning.pref.sound_click_pack'], isValidClickPackId);
  soundClickPack = scp ?? DEFAULT_LEARNING_SETTINGS.soundClickPack;

  const sep = parseLearningPackId(data['learning.pref.sound_error_pack'], isValidErrorPackId);
  soundErrorPack = sep ?? DEFAULT_LEARNING_SETTINGS.soundErrorPack;
}

function hydrateFromLocalStorage(): void {
  const localMap: Record<string, string | null> = {};
  for (const key of LEARNING_SETTING_DB_KEYS) {
    localMap[key] = readLocalPref(key);
  }
  applyRawRecord(localMap);
}

export function setLearningSettingsProfileScope(uuid: string | null): void {
  if (activeProfileUuid !== uuid) {
    activeProfileUuid = uuid;
    loadedForProfile = null;
    hydrateFromLocalStorage();
  }
}

export async function loadLearningSettings(force = false): Promise<void> {
  const scopeId = activeProfileUuid ?? '__default__';
  if (!force && loadedForProfile === scopeId) return;
  if (isLoading) return;

  isLoading = true;
  hydrateFromLocalStorage();
  try {
    const dbData = await settingsApi.get([...LEARNING_SETTING_DB_KEYS]);
    const merged: Record<string, string | null> = {};
    for (const key of LEARNING_SETTING_DB_KEYS) {
      const dbVal = dbData[key];
      const localVal = readLocalPref(key);
      merged[key] = dbVal !== undefined ? dbVal : localVal;
      if (dbVal !== undefined) {
        writeLocalPref(key, dbVal);
      }
    }

    // One-time migration from legacy 1.0x scale default to canonical 1.5x scale default
    if (merged['learning.pref.scale_v2_migrated'] !== 'true') {
      const isLegacyDefaultScale = (raw: string | null | undefined) =>
        raw === undefined || raw === null || raw === '1' || raw === '1.0';
      const upgradeEntries: Record<string, string> = {
        'learning.pref.scale_v2_migrated': 'true',
      };
      if (
        isLegacyDefaultScale(merged['learning.pref.keymap_size']) &&
        isLegacyDefaultScale(merged['learning.pref.hand_guide_size'])
      ) {
        const canonicalScale = String(DEFAULT_LEARNING_SETTINGS.keymapSize);
        merged['learning.pref.keymap_size'] = canonicalScale;
        merged['learning.pref.hand_guide_size'] = canonicalScale;
        upgradeEntries['learning.pref.keymap_size'] = canonicalScale;
        upgradeEntries['learning.pref.hand_guide_size'] = canonicalScale;
      }
      merged['learning.pref.scale_v2_migrated'] = 'true';
      void persistEntries(upgradeEntries);
    }

    applyRawRecord(merged);
    loadedForProfile = scopeId;
  } catch {
    // Fallback gracefully to localStorage values
  } finally {
    isLoading = false;
  }
}

export async function setLearningSmoothCaret(
  speed: SmoothCaretSpeed | boolean,
): Promise<void> {
  const normalized = normalizeSmoothCaretSpeed(speed);
  smoothCaret = normalized;
  await persistEntries({
    'learning.pref.smooth_caret': normalized,
  });
}

export async function cycleLearningSmoothCaret(): Promise<void> {
  await setLearningSmoothCaret(cycleSmoothCaretSpeed(smoothCaret));
}

export async function toggleHandGuide(): Promise<void> {
  const nextHand = !handGuideEnabled;
  handGuideEnabled = nextHand;
  await persistEntries({
    'learning.pref.hand_guide_enabled': String(nextHand),
  });
}

export async function toggleKeymap(): Promise<void> {
  const nextKeymap = !keymapEnabled;
  keymapEnabled = nextKeymap;
  await persistEntries({
    'learning.pref.keymap_enabled': String(nextKeymap),
  });
}

export async function setCoachDisplayState(mode: CoachDisplayState): Promise<void> {
  const flags = coachFlagsFromDisplayState(mode);
  keymapEnabled = flags.keymapEnabled;
  handGuideEnabled = flags.handGuideEnabled;
  await persistEntries({
    'learning.pref.keymap_enabled': String(flags.keymapEnabled),
    'learning.pref.hand_guide_enabled': String(flags.handGuideEnabled),
  });
}

export async function updateLearningSetting(key: string, value: string): Promise<void> {
  let normalizedValue = value;
  const extraEntries: Record<string, string> = {};

  switch (key) {
    case 'learning.pref.speed_unit': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_SPEED_UNITS);
      if (!parsed) return;
      speedUnit = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.caret_style': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_CARET_STYLES);
      if (!parsed) return;
      caretStyle = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.smooth_caret': {
      const parsed = parseLearningSmoothCaretSpeed(value);
      if (parsed === null) return;
      smoothCaret = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.show_live_targets': {
      const parsed = parseLearningBoolean(value);
      if (parsed === null) return;
      showLiveTargets = parsed;
      normalizedValue = String(parsed);
      break;
    }
    case 'learning.pref.keymap_enabled': {
      const parsed = parseLearningBoolean(value);
      if (parsed === null) return;
      keymapEnabled = parsed;
      normalizedValue = String(parsed);
      break;
    }
    case 'learning.pref.hand_guide_enabled': {
      const parsed = parseLearningBoolean(value);
      if (parsed === null) return;
      handGuideEnabled = parsed;
      normalizedValue = String(parsed);
      break;
    }
    case 'learning.pref.keymap_mode': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_KEYMAP_MODES);
      if (!parsed) return;
      keymapMode = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.keymap_style': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_KEYMAP_STYLES);
      if (!parsed) return;
      keymapStyle = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.keymap_legend': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_KEYMAP_LEGENDS);
      if (!parsed) return;
      keymapLegendStyle = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.keymap_show_keys': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_KEYMAP_SHOW_KEYS);
      if (!parsed) return;
      keymapShowKeys = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.keymap_size': {
      const parsed = parseLearningClampedScale(value);
      if (parsed === null) return;
      const unified = clampLearningScaleSize(parsed);
      keymapSize = unified;
      handGuideSize = unified;
      normalizedValue = String(unified);
      extraEntries['learning.pref.hand_guide_size'] = normalizedValue;
      break;
    }
    case 'learning.pref.hand_guide_mode': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_HAND_MODES);
      if (!parsed) return;
      handGuideMode = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.hand_guide_style': {
      const normalized = normalizeLearningHandStyle(value);
      handGuideStyle = normalized;
      normalizedValue = normalized;
      break;
    }
    case 'learning.pref.hand_guide_legend': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_HAND_LEGENDS);
      if (!parsed) return;
      handGuideLegendStyle = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.hand_guide_hands': {
      const parsed = parseLearningOneOf(value, VALID_LEARNING_HAND_VISIBILITY);
      if (!parsed) return;
      handGuideHands = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.hand_guide_size': {
      const parsed = parseLearningClampedScale(value);
      if (parsed === null) return;
      const unified = clampLearningScaleSize(parsed);
      keymapSize = unified;
      handGuideSize = unified;
      normalizedValue = String(unified);
      extraEntries['learning.pref.keymap_size'] = normalizedValue;
      break;
    }
    case 'learning.pref.hand_guide_tip_glow': {
      const parsed = parseLearningBoolean(value);
      if (parsed === null) return;
      handGuideTipGlow = parsed;
      normalizedValue = String(parsed);
      break;
    }
    case 'learning.pref.hand_guide_finger_labels': {
      const parsed = parseLearningBoolean(value);
      if (parsed === null) return;
      handGuideFingerLabels = parsed;
      normalizedValue = String(parsed);
      break;
    }
    case 'learning.pref.sound_enabled': {
      const parsed = parseLearningBoolean(value);
      if (parsed === null) return;
      soundEnabled = parsed;
      normalizedValue = String(parsed);
      break;
    }
    case 'learning.pref.sound_volume': {
      const parsed = parseLearningSoundVolume(value);
      if (parsed === null) return;
      soundVolume = parsed;
      normalizedValue = parsed.toFixed(2);
      break;
    }
    case 'learning.pref.sound_click_pack': {
      const parsed = parseLearningPackId(value, isValidClickPackId);
      if (parsed === null) return;
      soundClickPack = parsed;
      normalizedValue = parsed;
      break;
    }
    case 'learning.pref.sound_error_pack': {
      const parsed = parseLearningPackId(value, isValidErrorPackId);
      if (parsed === null) return;
      soundErrorPack = parsed;
      normalizedValue = parsed;
      break;
    }
    default:
      return;
  }

  await persistEntries({ [key]: normalizedValue, ...extraEntries });
}

export async function resetLearningSettingsToDefault(): Promise<void> {
  const entries: Record<string, string> = {
    'learning.pref.speed_unit': DEFAULT_LEARNING_SETTINGS.speedUnit,
    'learning.pref.caret_style': DEFAULT_LEARNING_SETTINGS.caretStyle,
    'learning.pref.smooth_caret': String(DEFAULT_LEARNING_SETTINGS.smoothCaret),
    'learning.pref.show_live_targets': String(DEFAULT_LEARNING_SETTINGS.showLiveTargets),
    'learning.pref.keymap_enabled': String(DEFAULT_LEARNING_SETTINGS.keymapEnabled),
    'learning.pref.hand_guide_enabled': String(DEFAULT_LEARNING_SETTINGS.handGuideEnabled),
    'learning.pref.keymap_mode': DEFAULT_LEARNING_SETTINGS.keymapMode,
    'learning.pref.keymap_style': DEFAULT_LEARNING_SETTINGS.keymapStyle,
    'learning.pref.keymap_legend': DEFAULT_LEARNING_SETTINGS.keymapLegendStyle,
    'learning.pref.keymap_show_keys': DEFAULT_LEARNING_SETTINGS.keymapShowKeys,
    'learning.pref.keymap_size': String(DEFAULT_LEARNING_SETTINGS.keymapSize),
    'learning.pref.hand_guide_mode': DEFAULT_LEARNING_SETTINGS.handGuideMode,
    'learning.pref.hand_guide_style': DEFAULT_LEARNING_SETTINGS.handGuideStyle,
    'learning.pref.hand_guide_legend': DEFAULT_LEARNING_SETTINGS.handGuideLegendStyle,
    'learning.pref.hand_guide_hands': DEFAULT_LEARNING_SETTINGS.handGuideHands,
    'learning.pref.hand_guide_size': String(DEFAULT_LEARNING_SETTINGS.handGuideSize),
    'learning.pref.hand_guide_tip_glow': String(DEFAULT_LEARNING_SETTINGS.handGuideTipGlow),
    'learning.pref.hand_guide_finger_labels': String(DEFAULT_LEARNING_SETTINGS.handGuideFingerLabels),
    'learning.pref.sound_enabled': String(DEFAULT_LEARNING_SETTINGS.soundEnabled),
    'learning.pref.sound_volume': DEFAULT_LEARNING_SETTINGS.soundVolume.toFixed(2),
    'learning.pref.sound_click_pack': DEFAULT_LEARNING_SETTINGS.soundClickPack,
    'learning.pref.sound_error_pack': DEFAULT_LEARNING_SETTINGS.soundErrorPack,
  };

  applyRawRecord(entries);
  await persistEntries(entries);
}

export function useLearningSettingsStore() {
  return {
    get speedUnit() {
      return speedUnit;
    },
    get caretStyle() {
      return caretStyle;
    },
    get smoothCaret() {
      return smoothCaret;
    },
    get showLiveTargets() {
      return showLiveTargets;
    },
    get keymapEnabled() {
      return keymapEnabled;
    },
    get handGuideEnabled() {
      return handGuideEnabled;
    },
    get keymapMode() {
      return keymapMode;
    },
    get keymapStyle() {
      return keymapStyle;
    },
    get keymapLegendStyle() {
      return keymapLegendStyle;
    },
    get keymapShowKeys() {
      return keymapShowKeys;
    },
    get keymapSize() {
      return keymapSize;
    },
    get handGuideMode() {
      return handGuideMode;
    },
    get handGuideStyle() {
      return handGuideStyle;
    },
    get handGuideLegendStyle() {
      return handGuideLegendStyle;
    },
    get handGuideHands() {
      return handGuideHands;
    },
    get handGuideSize() {
      return handGuideSize;
    },
    get handGuideTipGlow() {
      return handGuideTipGlow;
    },
    get handGuideFingerLabels() {
      return handGuideFingerLabels;
    },
    get soundEnabled() {
      return soundEnabled;
    },
    get soundVolume() {
      return soundVolume;
    },
    get soundClickPack() {
      return soundClickPack;
    },
    get soundErrorPack() {
      return soundErrorPack;
    },
    get isLoading() {
      return isLoading;
    },
    get coachDisplayState() {
      return resolveCoachDisplayState(keymapEnabled, handGuideEnabled);
    },
    loadLearningSettings,
    setSmoothCaret: setLearningSmoothCaret,
    cycleSmoothCaret: cycleLearningSmoothCaret,
    toggleHandGuide,
    toggleKeymap,
    setCoachDisplayState,
    updateLearningSetting,
    resetLearningSettingsToDefault,
  };
}
