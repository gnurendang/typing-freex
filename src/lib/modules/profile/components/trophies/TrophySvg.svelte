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

<script module lang="ts">
  let instanceSeed = 0;
</script>

<script lang="ts">
  import type { TrophyShape } from '@/core/achievements';
  import { getTierMeta } from '@/core/achievements/tier-system';
  import CupShape from './CupShape.svelte';
  import StarShape from './StarShape.svelte';
  import MedalShape from './MedalShape.svelte';
  import ShieldShape from './ShieldShape.svelte';
  import CrownShape from './CrownShape.svelte';
  import BoltShape from './BoltShape.svelte';
  import FlameShape from './FlameShape.svelte';
  import GemShape from './GemShape.svelte';
  import ScrollShape from './ScrollShape.svelte';
  import WreathShape from './WreathShape.svelte';
  import HourglassShape from './HourglassShape.svelte';
  import ReticleShape from './ReticleShape.svelte';
  import KeycapShape from './KeycapShape.svelte';
  import MetronomeShape from './MetronomeShape.svelte';
  import GlobeShape from './GlobeShape.svelte';
  import TerminalShape from './TerminalShape.svelte';
  import WingShape from './WingShape.svelte';
  import ObeliskShape from './ObeliskShape.svelte';
  import TrophyRankEffects from './TrophyRankEffects.svelte';

  interface Props {
    uniqueId?: string;
    shape?: TrophyShape;
    tier?: number;
    unlocked?: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    class?: string;
  }

  let {
    uniqueId,
    shape = 'cup',
    tier = 0,
    unlocked = false,
    size = 'md',
    class: className = '',
  }: Props = $props();

  const instanceId = ++instanceSeed;
  const isActuallyUnlocked = $derived(unlocked || tier > 0);
  const meta = $derived(getTierMeta(tier));
  const rank = $derived(meta.name);

  const sizeClasses: Record<string, string> = {
    xs: 'w-5 h-5',
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
  };

  const containerSize = $derived(sizeClasses[size] ?? 'w-10 h-10');
  const gradientId = $derived(`svg-trophy-${uniqueId || shape}-${tier}-${instanceId}`);

  const SHAPE_COMPONENTS = {
    cup: CupShape,
    star: StarShape,
    medal: MedalShape,
    shield: ShieldShape,
    crown: CrownShape,
    bolt: BoltShape,
    flame: FlameShape,
    gem: GemShape,
    scroll: ScrollShape,
    wreath: WreathShape,
    hourglass: HourglassShape,
    reticle: ReticleShape,
    keycap: KeycapShape,
    metronome: MetronomeShape,
    globe: GlobeShape,
    terminal: TerminalShape,
    wing: WingShape,
    obelisk: ObeliskShape,
  } as const;

  const ActiveShape = $derived(SHAPE_COMPONENTS[shape] ?? CupShape);
</script>

<div
  class="trophy-emblem-root group relative inline-flex items-center justify-center shrink-0 select-none {containerSize} {className} {isActuallyUnlocked
    ? 'is-unlocked'
    : 'is-locked opacity-55'} rank-{rank}"
  data-tier={tier}
  data-rank={rank}
  data-shape={shape}
  data-unlocked={isActuallyUnlocked}
  style="--trophy-fill: {meta.fillColor}; --trophy-accent: {meta.accentColor};"
>
  <TrophyRankEffects
    {meta}
    {gradientId}
    isUnlocked={isActuallyUnlocked}
    layer="background"
  />

  {#key `${shape}-${tier}-${isActuallyUnlocked}`}
    <div class="trophy-core-stage relative w-full h-full flex items-center justify-center">
      <ActiveShape
        {tier}
        fillColor={meta.fillColor}
        accentColor={meta.accentColor}
        {gradientId}
        isUnlocked={isActuallyUnlocked}
        class="w-full h-full"
      />
    </div>
  {/key}

  <TrophyRankEffects
    {meta}
    {gradientId}
    isUnlocked={isActuallyUnlocked}
    layer="foreground"
  />
</div>

<style>
  .trophy-emblem-root {
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    transform: translate3d(0, 0, 0);
    backface-visibility: hidden;
  }

  .trophy-emblem-root.is-unlocked:hover,
  :global(.trophy-card-root:hover) .trophy-emblem-root.is-unlocked,
  :global(.trophy-card-root:focus-visible) .trophy-emblem-root.is-unlocked {
    transform: translate3d(0, -2.5px, 0) scale(1.06);
  }

  .trophy-emblem-root.is-unlocked :global(.shape-accent) {
    transform-origin: 24px 24px;
    transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease-out;
  }

  .trophy-emblem-root.is-unlocked:hover :global(.shape-accent),
  :global(.trophy-card-root:hover) .trophy-emblem-root.is-unlocked :global(.shape-accent) {
    transform: scale(1.07);
    opacity: 1;
  }

  /* One-shot rank reveal animation (zero infinite idle loops) */
  .trophy-core-stage {
    animation: trophy-rank-ascend 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes trophy-rank-ascend {
    0% {
      opacity: 0.45;
      transform: scale(0.88) translateY(2px);
    }
    100% {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .trophy-core-stage {
      animation: none !important;
    }
    .trophy-emblem-root,
    .trophy-emblem-root :global(.shape-accent) {
      transition: none !important;
      transform: none !important;
    }
  }
</style>
