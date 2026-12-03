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

export { default as HexBadgeShape } from './HexBadgeShape.svelte';
export { default as PentagonShape } from './PentagonShape.svelte';
export { default as CompassShape } from './CompassShape.svelte';
export { default as SigilShape } from './SigilShape.svelte';
export { default as ChevronShape } from './ChevronShape.svelte';
export { default as CrestShape } from './CrestShape.svelte';
export { default as PrismShape } from './PrismShape.svelte';
export { default as GearShape } from './GearShape.svelte';
export { default as AtomShape } from './AtomShape.svelte';
export { default as RuneShape } from './RuneShape.svelte';
export { default as ChronometerShape } from './ChronometerShape.svelte';
export { default as CrosshairShape } from './CrosshairShape.svelte';
export { default as AegisShape } from './AegisShape.svelte';
export { default as KeyswitchShape } from './KeyswitchShape.svelte';
export { default as CodexShape } from './CodexShape.svelte';
export { default as WaveformShape } from './WaveformShape.svelte';
export { default as StellarCoreShape } from './StellarCoreShape.svelte';
export { default as PhoenixCrestShape } from './PhoenixCrestShape.svelte';
export { default as AdvancementRankFrame } from './AdvancementRankFrame.svelte';

/**
 * Esports Rank Evolution Presets for Advancement Emblem SVGs.
 * Pure GPU transform/opacity transitions — zero SVG filter blur, zero infinite idle loops.
 */
export type AdvancementRankStage =
  | 'locked-shell'
  | 'forged-keycap'
  | 'pcb-overclock'
  | 'precision-switch'
  | 'kinetic-crest'
  | 'apex-aegis'
  | 'stellar-sovereign';

/** @deprecated Alias kept for backward compatibility */
export type AdvancementHorrorStage = AdvancementRankStage;

export const ADVANCEMENT_RANK_STAGE_MAP: Record<string, AdvancementRankStage> = {
  locked: 'locked-shell',
  common: 'forged-keycap',
  uncommon: 'pcb-overclock',
  rare: 'precision-switch',
  epic: 'kinetic-crest',
  legendary: 'apex-aegis',
  mythic: 'stellar-sovereign',
};
