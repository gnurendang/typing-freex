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

export {
  CARET_FALLBACK_WIDTH_PX,
  CARET_LINE_WIDTH_PX,
  CARET_MIN_HEIGHT_PX,
  DEFAULT_CLASSIC_SMOOTH_CARET,
  SMOOTH_CARET_DURATION_MS,
  SMOOTH_CARET_EASING_CSS,
  VALID_SMOOTH_CARET_SPEEDS,
  cycleSmoothCaretSpeed,
  isSmoothCaretEnabled,
  normalizeSmoothCaretSpeed,
  resolveCaretBlinkMode,
  resolveCaretBoxGeometry,
  resolveSmoothCaretDurationMs,
  type CaretBlinkMode,
  type CaretBoxGeometry,
  type CaretVisualStyle,
  type SmoothCaretSpeed,
} from './smooth-caret-policy';
