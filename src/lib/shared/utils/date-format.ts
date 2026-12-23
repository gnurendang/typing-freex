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
 * Cached Intl.DateTimeFormat utilities.
 * Reuses a single formatter instance per locale+format across heatmap cells
 * and list items to eliminate main-thread ICU allocation spikes during mount/scroll.
 */

const activityFormatterCache = new Map<string, Intl.DateTimeFormat>();
const shortActivityFormatterCache = new Map<string, Intl.DateTimeFormat>();
const shortMonthFormatterCache = new Map<string, Intl.DateTimeFormat>();
const shortCalendarFormatterCache = new Map<string, Intl.DateTimeFormat>();
let historyFormatter: Intl.DateTimeFormat | null = null;

function resolveLocaleTag(locale?: string): { key: string; tag: string | undefined } {
  if (!locale) return { key: 'default', tag: undefined };
  const normalized = locale.trim().toLowerCase();
  if (normalized === 'id' || normalized.startsWith('id-')) {
    return { key: 'id-ID', tag: 'id-ID' };
  }
  if (normalized === 'en' || normalized.startsWith('en-')) {
    return { key: 'en-US', tag: 'en-US' };
  }
  return { key: locale, tag: locale };
}

function getActivityFormatter(locale?: string): Intl.DateTimeFormat {
  const { key, tag } = resolveLocaleTag(locale);
  let fmt = activityFormatterCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(tag, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    activityFormatterCache.set(key, fmt);
  }
  return fmt;
}

function getShortActivityFormatter(locale?: string): Intl.DateTimeFormat {
  const { key, tag } = resolveLocaleTag(locale);
  let fmt = shortActivityFormatterCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(tag, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    shortActivityFormatterCache.set(key, fmt);
  }
  return fmt;
}

function getShortMonthFormatter(locale?: string): Intl.DateTimeFormat {
  const { key, tag } = resolveLocaleTag(locale);
  let fmt = shortMonthFormatterCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(tag, {
      month: 'short',
    });
    shortMonthFormatterCache.set(key, fmt);
  }
  return fmt;
}

function getHistoryFormatter(): Intl.DateTimeFormat {
  historyFormatter ??= new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  return historyFormatter;
}

function getShortCalendarFormatter(locale?: string): Intl.DateTimeFormat {
  const { key, tag } = resolveLocaleTag(locale);
  let fmt = shortCalendarFormatterCache.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(tag, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    shortCalendarFormatterCache.set(key, fmt);
  }
  return fmt;
}

export function formatActivityDate(
  year: number,
  monthIndex: number,
  day: number,
  locale?: string,
): string {
  return getActivityFormatter(locale).format(new Date(year, monthIndex, day));
}

export function formatShortActivityDate(
  year: number,
  monthIndex: number,
  day: number,
  locale?: string,
): string {
  return getShortActivityFormatter(locale).format(new Date(year, monthIndex, day));
}

export function formatShortMonth(
  year: number,
  monthIndex: number,
  locale?: string,
): string {
  return getShortMonthFormatter(locale).format(new Date(year, monthIndex, 1));
}

export function formatHistoryTimestamp(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return getHistoryFormatter().format(date);
  } catch {
    return isoString;
  }
}

export function formatShortCalendarDate(isoString?: string | null, locale?: string): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return getShortCalendarFormatter(locale).format(date);
  } catch {
    return '';
  }
}
