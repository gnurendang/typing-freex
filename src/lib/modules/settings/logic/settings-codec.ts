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
 * Pure validation, clamping, and codec helpers for Settings store.
 * Zero Svelte, DOM, or reactive state dependencies (UNIX Rule of Separation).
 */

export function parseOneOf<T extends string>(
  raw: string | undefined | null,
  allowed: readonly T[],
): T | null {
  if (!raw) return null;
  return allowed.includes(raw as T) ? (raw as T) : null;
}

export function parseBooleanSetting(raw: string | undefined | null): boolean {
  return raw === "true";
}

import {
  normalizeSmoothCaretSpeed,
  type SmoothCaretSpeed,
} from "@/core/caret";

export function parseSmoothCaretSpeed(
  raw: string | undefined | null,
  fallback?: SmoothCaretSpeed,
): SmoothCaretSpeed | null {
  if (raw === undefined || raw === null) return fallback ?? null;
  const trimmed = raw.trim().toLowerCase();
  if (
    trimmed === "off" ||
    trimmed === "slow" ||
    trimmed === "medium" ||
    trimmed === "fast" ||
    trimmed === "true" ||
    trimmed === "false"
  ) {
    return normalizeSmoothCaretSpeed(trimmed);
  }
  return fallback ?? null;
}

export function clampScaleSize(value: number): number {
  return Math.round(Math.max(0.5, Math.min(2.0, value)) * 10) / 10;
}

export function clampVisibleLines(value: number): number {
  return Math.min(5, Math.max(1, value));
}

export function clampHistoryMinSpeed(value: number): number {
  return Math.max(0, Math.min(300, value));
}

export function clampHistoryMinAccuracy(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function clampTapeMargin(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)));
}

export function clampSoundVolume(value: number): number {
  return Math.round(Math.max(0, Math.min(2.0, value)) * 100) / 100;
}

export function parseClampedFloat(
  raw: string | undefined | null,
  min: number,
  max: number,
  clampFn?: (n: number) => number,
): number | null {
  if (raw === undefined || raw === null) return null;
  const parsed = parseFloat(raw);
  if (isNaN(parsed)) return null;
  if (clampFn) return clampFn(parsed);
  if (parsed < min || parsed > max) return null;
  return parsed;
}

export function parsePositiveIntCapped(
  raw: string | undefined | null,
  min: number,
  max: number,
): number | null {
  if (raw === undefined || raw === null) return null;
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || parsed < min) return null;
  return Math.min(max, parsed);
}

export function parseIntInSet(
  raw: string | undefined | null,
  allowed: readonly number[],
): number | null {
  if (raw === undefined || raw === null) return null;
  const parsed = parseInt(raw, 10);
  if (isNaN(parsed) || !allowed.includes(parsed)) return null;
  return parsed;
}

export function decodeStorageFallback<T>(raw: string | null | undefined, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof fallback === "boolean") {
    return (raw === "true") as unknown as T;
  }
  if (typeof fallback === "number") {
    const num = parseFloat(raw);
    return (!isNaN(num) ? num : fallback) as unknown as T;
  }
  return raw as unknown as T;
}

