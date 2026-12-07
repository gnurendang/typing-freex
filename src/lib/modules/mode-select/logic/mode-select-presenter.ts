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
 * Stage 2b — Pure Headless Mode Select Presenter (`mode-select-presenter.ts`).
 * Projects mode definitions and interaction state into anti-AI-slop UI view models.
 * Zero Svelte, DOM, or store dependencies.
 */

import type {
  ModeDefinition,
  ModeId,
  ModeRibbonViewModel,
  ModeSelectHeaderViewModel,
  ModeTranslator,
  RibbonFocusState,
} from '../types/mode-select.types';

export function resolveRibbonFocusState(
  modeKey: ModeId,
  modeIndex: number,
  focusedIndex: number,
  flashingModeKey: ModeId | null,
): RibbonFocusState {
  if (flashingModeKey === modeKey) return 'flash';
  if (focusedIndex === modeIndex) return 'focused';
  return 'idle';
}

export function buildModeSelectHeaderViewModel(
  t: ModeTranslator,
): ModeSelectHeaderViewModel {
  return {
    title: t('modeSelect.title'),
    backLabel: t('modeSelect.back'),
  };
}

export function buildModeRibbonViewModels(
  modes: readonly ModeDefinition[],
  focusedIndex: number,
  flashingModeKey: ModeId | null,
  t: ModeTranslator,
): readonly ModeRibbonViewModel[] {
  const comingSoonLabel = t('modeSelect.statusComingSoon');
  const enterAction = t('modeSelect.enterAction');

  return modes.map((mode, index) => {
    const title = t(`${mode.i18nPrefix}.title`);
    const subtitle = t(`${mode.i18nPrefix}.subtitle`);
    const description = t(`${mode.i18nPrefix}.desc`);
    const statusLabel = mode.available ? null : comingSoonLabel;
    const actionHint = mode.available ? enterAction : comingSoonLabel;
    const ariaLabel = statusLabel ? `${title}, ${statusLabel}` : `${title}, ${subtitle}`;

    return {
      key: mode.key,
      asciiMode: mode.asciiMode,
      available: mode.available,
      accentVar: mode.accentVar,
      stagger: mode.stagger,
      focusState: resolveRibbonFocusState(mode.key, index, focusedIndex, flashingModeKey),
      title,
      subtitle,
      description,
      statusLabel,
      actionHint,
      ariaLabel,
    };
  });
}
