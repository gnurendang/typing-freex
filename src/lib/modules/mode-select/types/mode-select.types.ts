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
 * Stage 1 — Pure TypeScript Contracts for Mode Select (`mode-select.types.ts`).
 * Zero runtime. Zero Svelte, DOM, or store dependencies.
 */

import type { AsciiMode } from '../components/ascii-art-data';

export type ModeId = 'classic' | 'learning' | 'games';

export type ModeSelectStagger = 'left' | 'right';

export type RibbonFocusState = 'idle' | 'focused' | 'flash';

export type ModeTranslator = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export interface ModeDefinition {
  readonly key: ModeId;
  readonly asciiMode: AsciiMode;
  readonly route: string | null;
  readonly i18nPrefix: string;
  readonly available: boolean;
  readonly accentVar: string;
  readonly stagger: ModeSelectStagger;
}

export interface ModeRibbonViewModel {
  readonly key: ModeId;
  readonly asciiMode: AsciiMode;
  readonly available: boolean;
  readonly accentVar: string;
  readonly stagger: ModeSelectStagger;
  readonly focusState: RibbonFocusState;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly statusLabel: string | null;
  readonly actionHint: string;
  readonly ariaLabel: string;
}

export interface ModeSelectHeaderViewModel {
  readonly title: string;
  readonly backLabel: string;
}

export interface ModeSelectKeyInput {
  readonly key: string;
  readonly defaultPrevented: boolean;
  readonly isComposing?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly hasBlockingOverlay: boolean;
  readonly isBackButtonFocused: boolean;
  readonly isFormControlFocused: boolean;
}

export type ModeSelectKeyCommand =
  | { readonly type: 'none' }
  | { readonly type: 'move'; readonly delta: -1 | 1 }
  | { readonly type: 'jump'; readonly index: number }
  | { readonly type: 'activate_focused' }
  | { readonly type: 'back' };
