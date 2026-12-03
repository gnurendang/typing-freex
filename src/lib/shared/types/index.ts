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
 * Shared type definitions for the Typing FreeX application
 * 
 * This barrel file exports all shared types for easy importing across modules.
 */

export type {
	MouseEventHandler,
	KeyboardEventHandler,
	ClickKeyEventHandler,
	FocusEventHandler,
	InputEventHandler,
	ChangeEventHandler
} from './event-handlers.js';

export type ResultUUID = string;
export type ProfileID = string;

export type TypingMode = 'time' | 'words' | 'quote' | 'tech' | 'zen' | 'custom';

export type SpeedUnit = 'wpm' | 'cpm' | 'kph';

export interface BaseMetricResult {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  durationSeconds: number;
}

