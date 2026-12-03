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

export { default as TrophySvg } from './TrophySvg.svelte';
export { default as AdvancementTrophySvg } from './AdvancementTrophySvg.svelte';
export { default as CupShape } from './CupShape.svelte';
export { default as StarShape } from './StarShape.svelte';
export { default as MedalShape } from './MedalShape.svelte';
export { default as ShieldShape } from './ShieldShape.svelte';
export { default as CrownShape } from './CrownShape.svelte';
export { default as BoltShape } from './BoltShape.svelte';
export { default as FlameShape } from './FlameShape.svelte';
export { default as GemShape } from './GemShape.svelte';
export { default as ScrollShape } from './ScrollShape.svelte';
export { default as WreathShape } from './WreathShape.svelte';
export { default as HourglassShape } from './HourglassShape.svelte';
export { default as ReticleShape } from './ReticleShape.svelte';
export { default as KeycapShape } from './KeycapShape.svelte';
export { default as MetronomeShape } from './MetronomeShape.svelte';
export { default as GlobeShape } from './GlobeShape.svelte';
export { default as TerminalShape } from './TerminalShape.svelte';
export { default as WingShape } from './WingShape.svelte';
export { default as ObeliskShape } from './ObeliskShape.svelte';
export { default as TrophyRankEffects } from './TrophyRankEffects.svelte';
export * from './advancements';

/**
 * Rank animation intensity profile for Typing Achievement & Esports Emblem SVGs.
 * Kept lightweight (pure CSS transform/opacity) for zero-lag rendering across large grids.
 */
export type TrophyRankAnimationPreset =
  | 'locked'
  | 'metallic-gleam'
  | 'royal-shimmer'
  | 'cryo-pulse'
  | 'prismatic-refract'
  | 'phoenix-blaze'
  | 'cyber-overclock'
  | 'imperial-sovereign'
  | 'draconic-surge'
  | 'celestial-supernova';

export const TROPHY_RANK_ANIMATION_MAP: Record<string, TrophyRankAnimationPreset> = {
  locked: 'locked',
  bronze: 'metallic-gleam',
  silver: 'metallic-gleam',
  gold: 'royal-shimmer',
  platinum: 'cryo-pulse',
  diamond: 'prismatic-refract',
  heroic: 'phoenix-blaze',
  eliteHeroic: 'cyber-overclock',
  master: 'imperial-sovereign',
  eliteMaster: 'draconic-surge',
  grandmaster: 'celestial-supernova',
};
