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
 * Pure headless UI presenter for Learning Mode's Sub-Level Intro Gate.
 * Zero Svelte, DOM, or reactive store dependencies (UNIX Rule of Separation).
 */
import type { IntroGateState } from '@/core/learning';
import type {
  IntroGateCardViewModel,
  IntroGateConfirmActionViewModel,
} from '../types/learning-ui.types.js';

export interface IntroGateLocalizedLabels {
  readonly spaceKeyLabel: string;
  readonly enterKeyLabel: string;
}

const DEFAULT_CONFIRM_ACTION: IntroGateConfirmActionViewModel = Object.freeze({
  prefixKey: 'learning.stageInstruction.introGate.pressEnterPrefix',
  enterKeyLabelKey: 'learning.stageInstruction.enterKeyLabel',
  suffixKey: 'learning.stageInstruction.introGate.pressEnterSuffix',
});

/**
 * Resolves the localized display label for the Intro Gate's active target key.
 */
export function resolveIntroGateKeyLabel(
  introGate: Pick<IntroGateState, 'isSpaceTarget' | 'isEnterTarget' | 'keyLabel'>,
  labels: IntroGateLocalizedLabels,
): string {
  if (introGate.isSpaceTarget) return labels.spaceKeyLabel;
  if (introGate.isEnterTarget) return labels.enterKeyLabel;
  return introGate.keyLabel;
}

/**
 * Projects an `IntroGateState` snapshot into an anti-AI-slop UI view-model
 * consumed by pure `$props()` Intro Gate phase components.
 */
export function buildIntroGateCardViewModel(
  introGate: IntroGateState,
  labels: IntroGateLocalizedLabels,
): IntroGateCardViewModel {
  if (introGate.phase === 'none') {
    return { phase: 'hidden' };
  }

  const keyLabel = resolveIntroGateKeyLabel(introGate, labels);

  if (introGate.phase === 'discover_key') {
    return {
      phase: 'discover_key',
      greetingKey: 'learning.stageInstruction.greetings.discovery',
      promptLeadKey: introGate.promptLeadKey,
      promptLeadParams: introGate.promptLeadParams,
      requiresShift: introGate.requiresShift,
      shiftLabelKey: introGate.shiftLabelKey,
      isSpaceTarget: introGate.isSpaceTarget,
      isEnterTarget: introGate.isEnterTarget,
      keyLabel,
      typeKeyPrefixKey: 'learning.stageInstruction.typeKeyPrefix',
      typeKeySuffixKey: 'learning.stageInstruction.typeKeySuffix',
      holdShiftPrefixKey: 'learning.stageInstruction.holdShiftPrefix',
      mistypedHintKey: introGate.lastMistypedKey
        ? 'learning.stageInstruction.introGate.wrongKeyHint'
        : null,
      mistypedHintParams: introGate.lastMistypedKey
        ? {
            pressed: introGate.lastMistypedKey,
            expected: keyLabel,
          }
        : null,
    };
  }

  if (introGate.phase === 'found_confirm') {
    return {
      phase: 'found_confirm',
      headingKey: 'learning.stageInstruction.introGate.youFoundIt',
      keyLabel,
      rememberKey: 'learning.stageInstruction.introGate.rememberKey',
      rememberParams: { key: keyLabel },
      confirmAction: DEFAULT_CONFIRM_ACTION,
    };
  }

  return {
    phase: 'stage_briefing',
    headingKey: 'learning.stageInstruction.greetings.exam',
    subtextKey: introGate.briefingSubtextKey,
    subtextParams: introGate.briefingSubtextParams,
    confirmAction: DEFAULT_CONFIRM_ACTION,
  };
}
