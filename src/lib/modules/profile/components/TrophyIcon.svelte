<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import type { TrophyShape, AdvancementShape, AchievementCategory } from '@/core/achievements';
  import { TrophySvg, AdvancementTrophySvg } from './trophies';

  interface Props {
    uniqueId?: string;
    icon?: string;
    shape?: TrophyShape;
    advancementShape?: AdvancementShape;
    category?: AchievementCategory;
    tier?: number;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    unlocked?: boolean;
    class?: string;
  }

  let {
    uniqueId,
    icon = 'Trophy',
    shape,
    advancementShape,
    category,
    tier = 0,
    size = 'md',
    unlocked = false,
    class: className = '',
  }: Props = $props();

  const ICON_TO_SHAPE: Record<string, TrophyShape> = {
    Lightning: 'bolt',
    Flame: 'flame',
    Fire: 'flame',
    Rocket: 'wing',
    AirplaneTilt: 'wing',
    Sparkle: 'gem',
    Target: 'reticle',
    CheckCircle: 'star',
    Medal: 'medal',
    Crosshair: 'reticle',
    ShieldCheck: 'shield',
    ShieldStar: 'shield',
    CheckSquareOffset: 'cup',
    Keyboard: 'keycap',
    HourglassHigh: 'hourglass',
    SneakerMove: 'medal',
    HandFist: 'obelisk',
    WaveSine: 'metronome',
    Scales: 'metronome',
    Timer: 'metronome',
    Compass: 'globe',
    Translate: 'globe',
    Quotes: 'scroll',
    Terminal: 'terminal',
    FileText: 'scroll',
    GlobeHemisphereWest: 'globe',
    Trophy: 'cup',
    TrendUp: 'cup',
    CalendarStar: 'obelisk',
    CalendarCheck: 'medal',
    Crown: 'crown',
    Moon: 'star',
    Sun: 'star',
    Coffee: 'star',
    FlowerLotus: 'wreath',
    ArrowFatLinesUp: 'medal',
    ChartLineUp: 'crown',
    DiamondsFour: 'gem',
    Infinity: 'crown',
  };

  const ICON_TO_ADVANCEMENT_SHAPE: Record<string, AdvancementShape> = {
    Rocket: 'stellar_core',
    AirplaneTilt: 'chevron',
    Crosshair: 'crosshair',
    CheckCircle: 'crosshair',
    CheckSquareOffset: 'sigil',
    SneakerMove: 'chevron',
    HandFist: 'aegis',
    Scales: 'waveform',
    Timer: 'chronometer',
    Translate: 'codex',
    Quotes: 'codex',
    Terminal: 'atom',
    FileText: 'codex',
    CalendarStar: 'crest',
    CalendarCheck: 'hex_badge',
    Moon: 'sigil',
    Sun: 'prism',
    Coffee: 'gear',
    FlowerLotus: 'prism',
    ArrowFatLinesUp: 'phoenix_crest',
    DiamondsFour: 'prism',
    Compass: 'compass',
    Sparkle: 'keyswitch',
    Target: 'crosshair',
    HourglassHigh: 'chronometer',
    Keyboard: 'keyswitch',
    WaveSine: 'waveform',
    ShieldStar: 'aegis',
    ShieldCheck: 'aegis',
  };

  const isAdvancement = $derived(category === 'advancement' || !!advancementShape);
  const resolvedShape = $derived(shape ?? ICON_TO_SHAPE[icon] ?? 'cup');
  const resolvedAdvancementShape = $derived(
    advancementShape ?? ICON_TO_ADVANCEMENT_SHAPE[icon] ?? 'hex_badge',
  );
  const isActuallyUnlocked = $derived(
    isAdvancement ? unlocked : (unlocked || tier > 0),
  );

  const sizeClasses = $derived.by(() => {
    switch (size) {
      case 'sm':
        return 'w-8 h-8';
      case 'lg':
        return 'w-16 h-16';
      case 'xl':
        return 'w-20 h-20';
      case 'md':
      default:
        return 'w-12 h-12';
    }
  });
</script>

<div
  class="relative inline-flex items-center justify-center shrink-0 transition-opacity duration-200 {sizeClasses} {!isActuallyUnlocked ? 'opacity-40 grayscale' : ''} {className}"
  aria-hidden="true"
>
  {#if isAdvancement}
    <AdvancementTrophySvg
      {uniqueId}
      shape={resolvedAdvancementShape}
      {tier}
      unlocked={isActuallyUnlocked}
      {size}
      class="w-full h-full"
    />
  {:else}
    <TrophySvg
      {uniqueId}
      shape={resolvedShape}
      {tier}
      unlocked={isActuallyUnlocked}
      {size}
      class="w-full h-full"
    />
  {/if}
</div>

