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
 * Headless pure-function Settings Search Pipeline (UNIX Rule of Separation).
 * Zero Svelte, DOM, or store dependencies — shared by Classic and Learning Settings
 * while keeping each mode's declarative registry and store 100% isolated.
 */

export interface SettingsItemDef {
  /** Unique identifier of the setting item */
  readonly id: string;
  /** Parent section identifier */
  readonly sectionId: string;
  /** Canonical i18n key for the item label */
  readonly labelKey: string;
  /** Canonical i18n key for the item description */
  readonly descKey: string;
  /** Supplementary search keywords (lowercase) for fuzzy/semantic matching */
  readonly keywords?: readonly string[];
}

export interface SettingsSectionDef {
  /** Unique section identifier matching SettingsItemDef.sectionId */
  readonly id: string;
  /** Canonical i18n key for the section heading */
  readonly titleKey: string;
}

export interface SettingsFilterResult {
  /** Set of matching setting item IDs */
  readonly matchedItemIds: ReadonlySet<string>;
  /** Set of section IDs that have at least one matching item */
  readonly visibleSectionIds: ReadonlySet<string>;
  /** True when the search query yields zero matching items */
  readonly isEmpty: boolean;
}

/**
 * Filters settings items and determines visible sections based on a search query.
 * Multi-word queries use logical AND matching across translated labels, descriptions,
 * section titles, and static keywords.
 */
export function filterSettings(
  query: string,
  items: readonly SettingsItemDef[],
  sections: readonly SettingsSectionDef[],
  t: (key: string) => string,
): SettingsFilterResult {
  const normalizedQuery = query.trim().toLowerCase();

  if (!normalizedQuery) {
    return {
      matchedItemIds: new Set(items.map((item) => item.id)),
      visibleSectionIds: new Set(sections.map((sec) => sec.id)),
      isEmpty: false,
    };
  }

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const sectionTitleMap = new Map<string, string>();
  for (const sec of sections) {
    sectionTitleMap.set(sec.id, t(sec.titleKey).toLowerCase());
  }

  const matchedItemIds = new Set<string>();
  const visibleSectionIds = new Set<string>();

  for (const item of items) {
    const labelText = t(item.labelKey).toLowerCase();
    const descText = t(item.descKey).toLowerCase();
    const sectionText = sectionTitleMap.get(item.sectionId) ?? '';
    const keywordsText = item.keywords ? item.keywords.join(' ').toLowerCase() : '';

    const haystack = `${labelText} ${descText} ${sectionText} ${keywordsText}`;
    const isMatch = tokens.every((token) => haystack.includes(token));

    if (isMatch) {
      matchedItemIds.add(item.id);
      visibleSectionIds.add(item.sectionId);
    }
  }

  return {
    matchedItemIds,
    visibleSectionIds,
    isEmpty: matchedItemIds.size === 0,
  };
}

