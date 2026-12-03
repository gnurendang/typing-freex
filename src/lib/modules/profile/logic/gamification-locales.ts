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
 * Lazy Gamification Locale Loader (Stage 6 UNIX Pipeline)
 * Keeps heavy achievement/advancement catalogs out of the initial JS bundle
 * and expands template-driven multi-tier definitions directly from ACHIEVEMENT_DEFINITIONS
 * so targets and descriptions stay 100% synchronized with zero JSON bloat.
 */

import { registerLocaleMessages } from '#lib/shared/stores/i18n.svelte.js';
import { ACHIEVEMENT_DEFINITIONS, getTierMeta } from '@/core/achievements';

interface ExtendedTierTemplateBundle {
  ranks: Record<string, string>;
  units: { min: string; hr: string };
  templates: Record<string, { title: string; desc: string }>;
}

let registered = false;
let loadingPromise: Promise<void> | null = null;

function formatDurationTarget(seconds: number, units: { min: string; hr: string }): string {
  if (seconds >= 3600) {
    const hrs = seconds / 3600;
    const formatted = Number.isInteger(hrs) ? hrs.toLocaleString() : hrs.toFixed(1);
    return `${formatted} ${units.hr}`;
  }
  const mins = Math.round(seconds / 60);
  return `${mins.toLocaleString()} ${units.min}`;
}

export function expandExtendedTierMessages(
  bundle: ExtendedTierTemplateBundle,
): Record<string, string> {
  const expanded: Record<string, string> = {};

  for (const def of ACHIEVEMENT_DEFINITIONS) {
    const tpl = bundle.templates[def.id];
    if (!tpl) continue;

    for (const tierDef of def.tiers) {
      const meta = getTierMeta(tierDef.tier);
      const rankLabel = bundle.ranks[meta.name] ?? meta.name;
      const suffix = meta.isStarRank ? `${meta.starCount}★` : meta.romanLevel;
      const formattedTarget =
        def.id === 'zen_time_spent'
          ? formatDurationTarget(tierDef.target, bundle.units)
          : tierDef.target.toLocaleString();

      expanded[`${def.id}_${tierDef.tier}_title`] = `${tpl.title} · ${rankLabel} ${suffix}`;
      expanded[`${def.id}_${tierDef.tier}_desc`] = tpl.desc.replace('{target}', formattedTarget);
    }
  }

  return expanded;
}

export function ensureGamificationLocalesRegistered(): Promise<void> {
  if (registered) return Promise.resolve();
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const [
      featsEnMod,
      tiersEnMod,
      tiersExtEnMod,
      featsIdMod,
      tiersIdMod,
      tiersExtIdMod,
    ] = await Promise.all([
      import('@/locales/en/achievements/feats.json'),
      import('@/locales/en/advancements/tiers.json'),
      import('@/locales/en/advancements/tiers-extended.json'),
      import('@/locales/id/achievements/feats.json'),
      import('@/locales/id/advancements/tiers.json'),
      import('@/locales/id/advancements/tiers-extended.json'),
    ]);

    const enExpanded = expandExtendedTierMessages(
      tiersExtEnMod.default as ExtendedTierTemplateBundle,
    );
    const idExpanded = expandExtendedTierMessages(
      tiersExtIdMod.default as ExtendedTierTemplateBundle,
    );

    const enCombined = {
      ...featsEnMod.default,
      ...tiersEnMod.default,
      ...enExpanded,
    };
    const idCombined = {
      ...featsIdMod.default,
      ...tiersIdMod.default,
      ...idExpanded,
    };

    registerLocaleMessages('en', {
      achievements: enCombined,
      advancements: enCombined,
    });
    registerLocaleMessages('id', {
      achievements: idCombined,
      advancements: idCombined,
    });

    registered = true;
  })();

  return loadingPromise;
}
