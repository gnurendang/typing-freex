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

import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetMockStore } from '@/core/ipc/mock';
import {
  buildRememberTogglePersistenceEntries,
  CLASSIC_LANGUAGE_KEYS,
  resolveHydratedClassicLanguages,
  resolveLanguagePersistencePlan,
  resolveRememberLanguageFlag,
  sanitizeClassicLanguageValue,
} from '#lib/modules/settings/logic/classic-language-policy.js';
import {
  DEFAULT_SETTINGS,
  SETTING_DB_KEYS,
} from '#lib/modules/settings/logic/settings-defaults.js';
import {
  SETTINGS_ITEMS,
  SETTINGS_SECTIONS,
} from '#lib/modules/settings/logic/settings-registry.js';
import { filterSettings } from '#lib/modules/settings/logic/settings-search.js';
import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
import EngineSettingsSection from '#lib/modules/settings/components/EngineSettingsSection.svelte';
import { useTypingStore } from '#lib/modules/modes/classic/stores/typing.store.svelte.js';
import { useProfileStore } from '#lib/modules/profile/stores/profile.store.svelte.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

describe('Classic Mode Per-Account Language Persistence (5-Stage UNIX Pipeline)', () => {
  const settingsStore = useSettingsStore();
  const typingStore = useTypingStore();
  const profileStore = useProfileStore();
  const i18n = useI18n();

  beforeEach(() => {
    resetMockStore();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
    i18n.setLocale('en');
    settingsStore.resetSettingsState();
    typingStore.resetTypingState();
  });

  afterEach(() => {
    cleanup();
    resetMockStore();
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.clear();
    }
    i18n.setLocale('en');
    settingsStore.resetSettingsState();
    typingStore.resetTypingState();
  });

  it('sanitizes Classic language identifiers including 1-char tech codes (c, r)', () => {
    expect(sanitizeClassicLanguageValue('english_1k')).toBe('english_1k');
    expect(sanitizeClassicLanguageValue('  INDONESIAN_1K ')).toBe('indonesian_1k');
    expect(sanitizeClassicLanguageValue('c')).toBe('c');
    expect(sanitizeClassicLanguageValue('r')).toBe('r');
    expect(sanitizeClassicLanguageValue('gnu-linux')).toBe('gnu-linux');

    expect(sanitizeClassicLanguageValue('')).toBe('random');
    expect(sanitizeClassicLanguageValue('   ')).toBe('random');
    expect(sanitizeClassicLanguageValue(null)).toBe('random');
    expect(sanitizeClassicLanguageValue('bad value!')).toBe('random');
    expect(sanitizeClassicLanguageValue('a'.repeat(65))).toBe('random');
  });

  it('resolves hydrated languages strictly according to rememberLanguage and falls back from legacy target_language', () => {
    expect(resolveRememberLanguageFlag(undefined, true)).toBe(true);
    expect(resolveRememberLanguageFlag('true', false)).toBe(true);
    expect(resolveRememberLanguageFlag('false', true)).toBe(false);

    const legacyHydrated = resolveHydratedClassicLanguages(
      {
        'test.target_language': 'indonesian_1k',
        'test.quote_language': 'spanish',
      },
      true,
    );
    expect(legacyHydrated).toEqual({
      rememberLanguage: true,
      timeLanguage: 'indonesian_1k',
      targetLanguage: 'indonesian_1k',
      wordsLanguage: 'random',
      quoteLanguage: 'spanish',
      techLanguage: 'random',
    });

    const disabledHydrated = resolveHydratedClassicLanguages(
      {
        'test.remember_language': 'false',
        'test.time_language': 'indonesian_1k',
        'test.words_language': 'french',
        'test.quote_language': 'german',
        'test.tech_language': 'rust',
      },
      true,
    );
    expect(disabledHydrated).toEqual({
      rememberLanguage: false,
      timeLanguage: 'random',
      targetLanguage: 'random',
      wordsLanguage: 'random',
      quoteLanguage: 'random',
      techLanguage: 'random',
    });
  });

  it('builds persistence plans and atomic toggle entries without stale resurrection', () => {
    const planOn = resolveLanguagePersistencePlan(
      CLASSIC_LANGUAGE_KEYS.time,
      'indonesian_1k',
      true,
    );
    expect(planOn.shouldPersist).toBe(true);
    expect(planOn.dbEntries).toEqual({
      'test.time_language': 'indonesian_1k',
      'test.target_language': 'indonesian_1k',
    });

    const planOff = resolveLanguagePersistencePlan(
      CLASSIC_LANGUAGE_KEYS.words,
      'french',
      false,
    );
    expect(planOff.shouldPersist).toBe(false);
    expect(planOff.normalizedValue).toBe('french');
    expect(planOff.dbEntries).toEqual({});

    const toggleOffEntries = buildRememberTogglePersistenceEntries(false, {
      timeLanguage: 'indonesian_1k',
      wordsLanguage: 'french',
      quoteLanguage: 'spanish',
      techLanguage: 'r',
    });
    expect(toggleOffEntries).toEqual({
      'test.remember_language': 'false',
      'test.time_language': 'random',
      'test.target_language': 'random',
      'test.words_language': 'random',
      'test.quote_language': 'random',
      'test.tech_language': 'random',
    });

    const toggleOnEntries = buildRememberTogglePersistenceEntries(true, {
      timeLanguage: 'english_1k',
      wordsLanguage: 'german',
      quoteLanguage: 'random',
      techLanguage: 'c',
    });
    expect(toggleOnEntries).toEqual({
      'test.remember_language': 'true',
      'test.time_language': 'english_1k',
      'test.target_language': 'english_1k',
      'test.words_language': 'german',
      'test.quote_language': 'random',
      'test.tech_language': 'c',
    });
  });

  it('persists last selected language per Classic sub-mode across simulated app restarts when ON', async () => {
    await profileStore.loadProfiles();
    await settingsStore.loadSettings();

    expect(settingsStore.rememberLanguage).toBe(true);

    await settingsStore.updateSetting('test.time_language', 'indonesian_1k');
    await settingsStore.updateSetting('test.words_language', 'spanish');
    await settingsStore.updateSetting('test.quote_language', 'french');
    await settingsStore.updateSetting('test.tech_language', 'r');

    // Simulate closing and reopening the app (in-memory store wiped, then rehydrated from DB)
    settingsStore.resetSettingsState();
    typingStore.resetTypingState();
    expect(typingStore.timeLanguage).toBe('random');

    await profileStore.loadProfiles();
    await settingsStore.loadSettings();

    expect(settingsStore.rememberLanguage).toBe(true);
    expect(typingStore.timeLanguage).toBe('indonesian_1k');
    expect(typingStore.wordsLanguage).toBe('spanish');
    expect(typingStore.quoteLanguage).toBe('french');
    expect(typingStore.techLanguage).toBe('r');
  });

  it('resets to random on reopen when toggle is OFF and prevents stale language resurrection', async () => {
    await profileStore.loadProfiles();
    await settingsStore.loadSettings();

    // Pick Indonesian while ON
    await settingsStore.updateSetting('test.time_language', 'indonesian_1k');
    await settingsStore.updateSetting('test.tech_language', 'c');

    // Turn Remember Last Language OFF
    await settingsStore.updateSetting('test.remember_language', 'false');
    expect(settingsStore.rememberLanguage).toBe(false);

    // Mid-session switching still works without breaking active typing session
    await settingsStore.updateSetting('test.words_language', 'german');
    expect(typingStore.wordsLanguage).toBe('german');

    // Simulate app close & reopen -> must return to 'random'
    settingsStore.resetSettingsState();
    await profileStore.loadProfiles();
    await settingsStore.loadSettings();

    expect(settingsStore.rememberLanguage).toBe(false);
    expect(typingStore.timeLanguage).toBe('random');
    expect(typingStore.wordsLanguage).toBe('random');
    expect(typingStore.quoteLanguage).toBe('random');
    expect(typingStore.techLanguage).toBe('random');

    // Re-enable toggle -> old pre-OFF Indonesian/C must NOT resurrect
    await settingsStore.updateSetting('test.remember_language', 'true');
    settingsStore.resetSettingsState();
    await profileStore.loadProfiles();
    await settingsStore.loadSettings();

    expect(settingsStore.rememberLanguage).toBe(true);
    expect(typingStore.timeLanguage).toBe('random');
    expect(typingStore.techLanguage).toBe('random');
  });

  it('isolates rememberLanguage and per-mode selections cleanly across user profiles', async () => {
    const alice = await profileStore.createProfile('Alice');
    const bob = await profileStore.createProfile('Bob');

    // Alice enables persistence and picks Indonesian + Rust
    await profileStore.switchProfile(alice.uuid);
    await settingsStore.updateSetting('test.remember_language', 'true');
    await settingsStore.updateSetting('test.time_language', 'indonesian_1k');
    await settingsStore.updateSetting('test.tech_language', 'rust');

    // Switch to Bob (fresh profile) -> must NOT leak Alice's languages
    await profileStore.switchProfile(bob.uuid);
    expect(settingsStore.rememberLanguage).toBe(true);
    expect(typingStore.timeLanguage).toBe('random');
    expect(typingStore.techLanguage).toBe('random');

    // Bob opts out (OFF) and uses Spanish temporarily
    await settingsStore.updateSetting('test.remember_language', 'false');
    await settingsStore.updateSetting('test.time_language', 'spanish');
    expect(typingStore.timeLanguage).toBe('spanish');

    // Switch back to Alice -> Alice keeps Indonesian + Rust and toggle ON
    await profileStore.switchProfile(alice.uuid);
    expect(settingsStore.rememberLanguage).toBe(true);
    expect(typingStore.timeLanguage).toBe('indonesian_1k');
    expect(typingStore.techLanguage).toBe('rust');

    // Switch back to Bob -> Bob has toggle OFF and resets to Random
    await profileStore.switchProfile(bob.uuid);
    expect(settingsStore.rememberLanguage).toBe(false);
    expect(typingStore.timeLanguage).toBe('random');
  });

  it('integrates with Classic Settings search (EN/ID) and renders clean EngineSettingsSection toggle', async () => {
    i18n.setLocale('en');
    const enMatch = filterSettings('remember random', SETTINGS_ITEMS, SETTINGS_SECTIONS, i18n.t);
    expect(enMatch.matchedItemIds.has('remember_language')).toBe(true);
    expect(enMatch.visibleSectionIds.has('engine')).toBe(true);

    i18n.setLocale('id');
    const idMatch = filterSettings('ingat bahasa terakhir', SETTINGS_ITEMS, SETTINGS_SECTIONS, i18n.t);
    expect(idMatch.matchedItemIds.has('remember_language')).toBe(true);

    i18n.setLocale('en');
    const { getByRole, container } = render(EngineSettingsSection);
    const toggle = getByRole('checkbox', { name: 'Remember Last Classic Language' }) as HTMLInputElement;
    expect(toggle.checked).toBe(true);

    await fireEvent.click(toggle);
    expect(settingsStore.rememberLanguage).toBe(false);

    const sectionSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/settings/components/EngineSettingsSection.svelte'),
      'utf-8',
    );
    expect(sectionSrc).not.toContain('transition-all');
    expect(sectionSrc).not.toContain('backdrop-blur');
    expect(sectionSrc).not.toContain('<AppBadge');
    expect(container.textContent).toContain('Remember Last Classic Language');
  });

  it('locks static anti-regression contracts across frontend, defaults, and Rust domain', () => {
    expect(DEFAULT_SETTINGS.rememberLanguage).toBe(true);
    for (const key of Object.values(CLASSIC_LANGUAGE_KEYS)) {
      expect(SETTING_DB_KEYS).toContain(key);
    }

    const policySrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/settings/logic/classic-language-policy.ts'),
      'utf-8',
    );
    expect(policySrc).not.toMatch(/from\s+['"]svelte/);
    expect(policySrc).not.toMatch(/\b(window|document|HTMLElement)\b/);

    const storeSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/settings/stores/settings.store.svelte.ts'),
      'utf-8',
    );
    expect(storeSrc).not.toContain('if (data["test.target_language"] === "random")');
    expect(storeSrc).not.toContain('if (data["test.quote_language"] === "random")');
    expect(storeSrc).not.toContain('if (data["test.tech_language"] === "random")');

    const rustDomainSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src-tauri/src/domain/settings.rs'),
      'utf-8',
    );
    for (const key of Object.values(CLASSIC_LANGUAGE_KEYS)) {
      expect(rustDomainSrc).toContain(`"${key}"`);
    }
    expect(rustDomainSrc).toContain('(1..=64).contains(&value.len())');
  });
});
