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
  let advInstanceSeed = 0;
</script>

<script lang="ts">
  import type { AdvancementShape } from '@/core/achievements';
  import { getAdvancementRankMeta } from '@/core/achievements/advancement-rank';
  import {
    HexBadgeShape,
    PentagonShape,
    CompassShape,
    SigilShape,
    ChevronShape,
    CrestShape,
    PrismShape,
    GearShape,
    AtomShape,
    RuneShape,
    ChronometerShape,
    CrosshairShape,
    AegisShape,
    KeyswitchShape,
    CodexShape,
    WaveformShape,
    StellarCoreShape,
    PhoenixCrestShape,
    AdvancementRankFrame,
  } from './advancements';

  interface Props {
    uniqueId?: string;
    shape?: AdvancementShape;
    tier?: number;
    unlocked?: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    class?: string;
  }

  let {
    uniqueId,
    shape = 'hex_badge',
    tier = 0,
    unlocked = false,
    size = 'md',
    class: className = '',
  }: Props = $props();

  const instanceId = ++advInstanceSeed;
  const isActuallyUnlocked = $derived(unlocked);
  const meta = $derived(getAdvancementRankMeta(tier));
  const rankName = $derived(meta.name || 'locked');

  const sizeClasses: Record<string, string> = {
    xs: 'w-5 h-5',
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
  };

  const containerSize = $derived(sizeClasses[size] ?? 'w-10 h-10');
  const gradientId = $derived(`svg-adv-${uniqueId || shape}-${tier}-${instanceId}`);
  const isHighTier = $derived(isActuallyUnlocked && tier >= 11);
  const isApexTier = $derived(isActuallyUnlocked && tier >= 26);

  const ADV_SHAPE_COMPONENTS = {
    hex_badge: HexBadgeShape,
    pentagon: PentagonShape,
    compass: CompassShape,
    sigil: SigilShape,
    chevron: ChevronShape,
    crest: CrestShape,
    prism: PrismShape,
    gear: GearShape,
    atom: AtomShape,
    rune: RuneShape,
    chronometer: ChronometerShape,
    crosshair: CrosshairShape,
    aegis: AegisShape,
    keyswitch: KeyswitchShape,
    codex: CodexShape,
    waveform: WaveformShape,
    stellar_core: StellarCoreShape,
    phoenix_crest: PhoenixCrestShape,
  } as const;

  const ActiveShape = $derived(ADV_SHAPE_COMPONENTS[shape] ?? HexBadgeShape);
</script>

<div
  class="adv-trophy-root group relative inline-flex items-center justify-center shrink-0 select-none {containerSize} {className} {!isActuallyUnlocked
    ? 'opacity-45 grayscale is-locked'
    : 'is-unlocked'} tier-{tier} rank-{rankName}"
  data-tier={tier}
  data-rank={meta.name}
  data-shape={shape}
  data-unlocked={isActuallyUnlocked}
  style="--adv-fill: {meta.fillColor}; --adv-accent: {meta.accentColor};"
>
  {#if isActuallyUnlocked && tier > 0}
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="adv-bg-layer absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="{gradientId}-aura" cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stop-color={meta.accentColor}
            stop-opacity={isApexTier ? '0.36' : isHighTier ? '0.24' : '0.14'}
          />
          <stop offset="65%" stop-color={meta.fillColor} stop-opacity="0.08" />
          <stop offset="100%" stop-color={meta.fillColor} stop-opacity="0" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="22" fill="url(#{gradientId}-aura)" class="adv-aura-ring" />
      {#if isHighTier}
        <circle
          cx="24"
          cy="24"
          r="20.5"
          stroke={meta.accentColor}
          stroke-width="0.9"
          stroke-dasharray={isApexTier ? '4 2 1 2' : '3 3'}
          opacity="0.55"
          class="adv-orbit-ring"
        />
      {/if}
    </svg>
  {/if}

  {#key `${shape}-${tier}-${isActuallyUnlocked}`}
    <div class="adv-shape-stage relative w-full h-full flex items-center justify-center">
      <ActiveShape
        {tier}
        rank={rankName}
        fillColor={meta.fillColor}
        accentColor={meta.accentColor}
        {gradientId}
        isUnlocked={isActuallyUnlocked}
        class="w-full h-full"
      />
      <AdvancementRankFrame
        rank={rankName}
        fillColor={meta.fillColor}
        accentColor={meta.accentColor}
        gradientId="{gradientId}-frame"
        isUnlocked={isActuallyUnlocked}
      />
    </div>
  {/key}
</div>

<style>
  .adv-trophy-root {
    transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    transform: translate3d(0, 0, 0);
    backface-visibility: hidden;
  }

  .adv-trophy-root.is-unlocked:hover,
  :global(.trophy-card-root:hover) .adv-trophy-root.is-unlocked,
  :global(.trophy-card-root:focus-visible) .adv-trophy-root.is-unlocked {
    transform: translate3d(0, -2.5px, 0) scale(1.06);
  }

  .adv-orbit-ring {
    transform-origin: 24px 24px;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease-out;
  }

  .adv-trophy-root.is-unlocked:hover .adv-orbit-ring,
  :global(.trophy-card-root:hover) .adv-trophy-root.is-unlocked .adv-orbit-ring {
    transform: rotate(35deg) scale(1.03);
    opacity: 0.85;
  }

  .adv-trophy-root.is-unlocked :global(.shape-accent) {
    transform-origin: 24px 24px;
    transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .adv-trophy-root.is-unlocked:hover :global(.shape-accent),
  :global(.trophy-card-root:hover) .adv-trophy-root.is-unlocked :global(.shape-accent) {
    transform: scale(1.07);
  }

  /* One-shot reveal animation (zero infinite idle loops) */
  .adv-shape-stage {
    animation: adv-rank-reveal 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes adv-rank-reveal {
    0% {
      opacity: 0.45;
      transform: scale(0.88);
    }
    100% {
      opacity: 1;
      transform: scale(1);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .adv-shape-stage {
      animation: none !important;
    }
    .adv-trophy-root,
    .adv-orbit-ring,
    .adv-trophy-root :global(.shape-accent) {
      transition: none !important;
      transform: none !important;
    }
  }
</style>
