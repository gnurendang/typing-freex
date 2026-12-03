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

import { en, id } from '@/locales/index.js';

export type Locale = 'en' | 'id';

const messages: Record<Locale, Record<string, unknown>> = { en, id };

let currentLocale = $state<Locale>('en');
let localeRevision = $state<number>(0);

export function registerLocaleMessages(
  locale: Locale,
  namespaceData: Record<string, unknown>,
): void {
  const target = messages[locale];
  for (const [key, value] of Object.entries(namespaceData)) {
    const existing = target[key];
    if (
      existing &&
      typeof existing === 'object' &&
      !Array.isArray(existing) &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value)
    ) {
      Object.assign(existing as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      target[key] = value;
    }
  }
  localeRevision++;
}

function resolveKey(obj: unknown, path: string): string {
  if (!obj) return path;
  const parts = path.split('.');
  let curr: unknown = obj;
  for (const part of parts) {
    if (curr == null || typeof curr !== 'object') return path;
    curr = (curr as Record<string, unknown>)[part];
  }
  return typeof curr === 'string' ? curr : path;
}

export function translate(key: string, params?: Record<string, string | number>): string {
  void localeRevision;
  let str = resolveKey(messages[currentLocale], key);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}

export function useI18n() {
  return {
    get locale() {
      return currentLocale;
    },
    set locale(val: Locale) {
      if (val === 'en' || val === 'id') {
        currentLocale = val;
      }
    },
    setLocale(val: Locale) {
      if (val === 'en' || val === 'id') {
        currentLocale = val;
      }
    },
    t: translate,
  };
}

export const i18n = {
  get locale() {
    return currentLocale;
  },
  set locale(val: Locale) {
    if (val === 'en' || val === 'id') {
      currentLocale = val;
    }
  },
  setLocale(val: Locale) {
    if (val === 'en' || val === 'id') {
      currentLocale = val;
    }
  },
  t: translate,
};

export const t = translate;

