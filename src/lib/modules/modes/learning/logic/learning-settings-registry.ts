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

/**
 * Declarative static metadata registry for all searchable Learning Mode settings.
 * Pure data module — zero Svelte, DOM, or reactive state dependencies.
 */
import type {
  SettingsItemDef,
  SettingsSectionDef,
} from '#lib/shared/settings/settings-search.js';

export const LEARNING_SETTINGS_SECTIONS: readonly SettingsSectionDef[] = [
  { id: 'language_mode', titleKey: 'learning.settings.sections.languageMode' },
  { id: 'arena', titleKey: 'learning.settings.sections.arena' },
  { id: 'keymap', titleKey: 'learning.settings.sections.keymap' },
  { id: 'hand_guide', titleKey: 'learning.settings.sections.handGuide' },
  { id: 'sound', titleKey: 'learning.settings.sections.sound' },
  { id: 'data', titleKey: 'learning.settings.sections.data' },
];

export const LEARNING_SETTINGS_ITEMS: readonly SettingsItemDef[] = [
  // Language & Curriculum Mode Section
  {
    id: 'curriculum_language',
    sectionId: 'language_mode',
    labelKey: 'learning.settings.curriculumLanguage',
    descKey: 'learning.settings.curriculumLanguageDesc',
    keywords: [
      'language',
      'bahasa',
      'word',
      'kata',
      'drill',
      'english',
      'indonesia',
      'curriculum',
      'kurikulum',
    ],
  },
  {
    id: 'free_explore_mode',
    sectionId: 'language_mode',
    labelKey: 'learning.settings.freeExploreMode',
    descKey: 'learning.settings.freeExploreModeDesc',
    keywords: [
      'free',
      'explore',
      'bebas',
      'eksplorasi',
      'unlock',
      'buka',
      'sandbox',
      'ungraded',
    ],
  },

  // Arena & Caret Section
  {
    id: 'learning_speed_unit',
    sectionId: 'arena',
    labelKey: 'learning.settings.speedUnit',
    descKey: 'learning.settings.speedUnitDesc',
    keywords: [
      'wpm',
      'cpm',
      'speed',
      'unit',
      'kecepatan',
      'satuan',
      'words per minute',
      'characters per minute',
      'kata per menit',
      'karakter per menit',
    ],
  },
  {
    id: 'learning_caret_style',
    sectionId: 'arena',
    labelKey: 'learning.settings.caretStyle',
    descKey: 'learning.settings.caretStyleDesc',
    keywords: ['caret', 'cursor', 'kursor', 'line', 'block', 'underline', 'outline', 'style'],
  },
  {
    id: 'learning_smooth_caret',
    sectionId: 'arena',
    labelKey: 'learning.settings.smoothCaret',
    descKey: 'learning.settings.smoothCaretDesc',
    keywords: ['smooth', 'caret', 'cursor', 'halus', 'kursor', 'motion', 'gerakan', 'animasi', 'glide', 'speed', 'kecepatan', 'off', 'slow', 'medium', 'fast'],
  },
  {
    id: 'learning_show_live_targets',
    sectionId: 'arena',
    labelKey: 'learning.settings.showLiveTargets',
    descKey: 'learning.settings.showLiveTargetsDesc',
    keywords: ['live', 'target', 'wpm', 'cpm', 'accuracy', 'akurasi', 'progress', 'gauge', 'langsung'],
  },

  // Visual Keymap Section
  {
    id: 'learning_keymap_mode',
    sectionId: 'keymap',
    labelKey: 'learning.settings.keymapMode',
    descKey: 'learning.settings.keymapModeDesc',
    keywords: ['keymap', 'keyboard', 'mode', 'static', 'react', 'next', 'peta tombol'],
  },
  {
    id: 'learning_keymap_style',
    sectionId: 'keymap',
    labelKey: 'learning.settings.keymapStyle',
    descKey: 'learning.settings.keymapStyleDesc',
    keywords: [
      'keymap',
      'geometry',
      'geometri',
      'style',
      'staggered',
      'alice',
      'matrix',
      'split',
      'steno',
      'ortholinear',
    ],
  },
  {
    id: 'learning_keymap_legend',
    sectionId: 'keymap',
    labelKey: 'learning.settings.keymapLegend',
    descKey: 'learning.settings.keymapLegendDesc',
    keywords: ['keymap', 'legend', 'label', 'lowercase', 'uppercase', 'dynamic', 'blank', 'shift'],
  },
  {
    id: 'learning_keymap_show_keys',
    sectionId: 'keymap',
    labelKey: 'learning.settings.keymapShowKeys',
    descKey: 'learning.settings.keymapShowKeysDesc',
    keywords: ['keymap', 'scope', 'keys', 'tombol', 'cakupan', 'minimal', 'numrow', 'full'],
  },
  {
    id: 'learning_keymap_size',
    sectionId: 'keymap',
    labelKey: 'learning.settings.keymapSize',
    descKey: 'learning.settings.keymapSizeDesc',
    keywords: ['keymap', 'size', 'scale', 'ukuran', 'skala', 'zoom'],
  },

  // Hand Guide Section
  {
    id: 'learning_hand_guide_mode',
    sectionId: 'hand_guide',
    labelKey: 'learning.settings.handGuideMode',
    descKey: 'learning.settings.handGuideModeDesc',
    keywords: ['hand', 'guide', 'panduan', 'jari', 'tangan', 'mode', 'static', 'react', 'next'],
  },
  {
    id: 'learning_hand_guide_hands',
    sectionId: 'hand_guide',
    labelKey: 'learning.settings.handGuideHands',
    descKey: 'learning.settings.handGuideHandsDesc',
    keywords: ['hand', 'hands', 'visible', 'both', 'left', 'right', 'kiri', 'kanan', 'tangan'],
  },
  {
    id: 'learning_hand_guide_tip_glow',
    sectionId: 'hand_guide',
    labelKey: 'learning.settings.handGuideTipGlow',
    descKey: 'learning.settings.handGuideTipGlowDesc',
    keywords: [
      'hand',
      'finger',
      'fingertip',
      'glow',
      'target',
      'ujung',
      'jari',
      'cahaya',
      'highlight',
      'indikator',
    ],
  },
  {
    id: 'learning_hand_guide_finger_labels',
    sectionId: 'hand_guide',
    labelKey: 'learning.settings.handGuideFingerLabels',
    descKey: 'learning.settings.handGuideFingerLabelsDesc',
    keywords: [
      'hand',
      'finger',
      'label',
      'labels',
      'knuckle',
      'base',
      'pangkal',
      'jari',
      'karakter',
      'keycap',
      'huruf',
      'tombol',
      'hint',
    ],
  },
  {
    id: 'learning_hand_guide_size',
    sectionId: 'hand_guide',
    labelKey: 'learning.settings.handGuideSize',
    descKey: 'learning.settings.handGuideSizeDesc',
    keywords: ['hand', 'keymap', 'size', 'scale', 'ukuran', 'skala', 'sync'],
  },

  // Sound Section
  {
    id: 'learning_sound_enabled',
    sectionId: 'sound',
    labelKey: 'learning.settings.soundEnabled',
    descKey: 'learning.settings.soundEnabledDesc',
    keywords: ['sound', 'audio', 'suara', 'enable', 'mute', 'toggle', 'ketik'],
  },
  {
    id: 'learning_sound_volume',
    sectionId: 'sound',
    labelKey: 'settings.sound.volume',
    descKey: 'settings.sound.volumeDesc',
    keywords: ['sound', 'volume', 'suara', 'audio', 'loudness', 'level'],
  },
  {
    id: 'learning_sound_click_pack',
    sectionId: 'sound',
    labelKey: 'settings.sound.clickPack',
    descKey: 'settings.sound.clickPackDesc',
    keywords: [
      'sound',
      'click',
      'mechanical',
      'switch',
      'cherry',
      'razer',
      'tealios',
      'typewriter',
      'suara',
      'ketik',
    ],
  },
  {
    id: 'learning_sound_error_pack',
    sectionId: 'sound',
    labelKey: 'settings.sound.errorPack',
    descKey: 'settings.sound.errorPackDesc',
    keywords: ['sound', 'error', 'mistake', 'wrong', 'salah', 'kesalahan', 'damage', 'suara'],
  },

  // Data & Reset Section
  {
    id: 'learning_reset_preferences',
    sectionId: 'data',
    labelKey: 'learning.settings.resetPreferences',
    descKey: 'learning.settings.resetPreferencesDesc',
    keywords: ['reset', 'preferences', 'default', 'restore', 'pengaturan', 'bawaan'],
  },
  {
    id: 'learning_reset_progress',
    sectionId: 'data',
    labelKey: 'learning.settings.resetProgress',
    descKey: 'learning.settings.resetProgressDesc',
    keywords: ['reset', 'progress', 'delete', 'clear', 'stars', 'bintang', 'progres', 'hapus', 'sertifikat'],
  },
];

