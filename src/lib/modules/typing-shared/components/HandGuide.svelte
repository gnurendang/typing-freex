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
  /**
   * Classic Mode ASCII Hand Guide Presentation Component (Stage 5 UNIX Pipeline).
   * Pure $props() renderer: zero store mutations, zero sprite compilation or label logic.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    getCompiledHandPack,
    resolveFingerLabelSpec,
    selectFingerPoseSprite,
    type FingerLabelNamesMap,
    type HandGuideHands,
    type HandGuideLegendStyle,
    type HandGuideMode,
    type HandGuideStyle,
    type HandVisualState,
    type KeyboardLayoutDef,
  } from '@/core/hand-guide';
  import './HandGuide.css';

  interface Props {
    visualState: HandVisualState;
    mode?: HandGuideMode;
    style?: HandGuideStyle;
    legendStyle?: HandGuideLegendStyle;
    showHands?: HandGuideHands;
    size?: number;
    layout?: KeyboardLayoutDef;
  }

  let {
    visualState,
    mode = 'next',
    style = 'robot',
    legendStyle = 'blank',
    showHands = 'both',
    size = 1.0,
    layout,
  }: Props = $props();

  const { t } = useI18n();

  const compiledPack = $derived(getCompiledHandPack(style));

  const visibleHands = $derived(
    showHands === 'left'
      ? compiledPack.hands.filter((h) => h.side === 'left')
      : showHands === 'right'
        ? compiledPack.hands.filter((h) => h.side === 'right')
        : compiledPack.hands,
  );

  const fingerNamesMap = $derived.by<FingerLabelNamesMap>(() => ({
    full: {
      l_pinky: t('settings.handGuideFingerNames.full.pinky'),
      l_ring: t('settings.handGuideFingerNames.full.ring'),
      l_middle: t('settings.handGuideFingerNames.full.middle'),
      l_index: t('settings.handGuideFingerNames.full.index'),
      l_thumb: t('settings.handGuideFingerNames.full.thumb'),
      r_thumb: t('settings.handGuideFingerNames.full.thumb'),
      r_index: t('settings.handGuideFingerNames.full.index'),
      r_middle: t('settings.handGuideFingerNames.full.middle'),
      r_ring: t('settings.handGuideFingerNames.full.ring'),
      r_pinky: t('settings.handGuideFingerNames.full.pinky'),
    },
    compact: {
      l_pinky: t('settings.handGuideFingerNames.compact.pinky'),
      l_ring: t('settings.handGuideFingerNames.compact.ring'),
      l_middle: t('settings.handGuideFingerNames.compact.middle'),
      l_index: t('settings.handGuideFingerNames.compact.index'),
      l_thumb: t('settings.handGuideFingerNames.compact.thumb'),
      r_thumb: t('settings.handGuideFingerNames.compact.thumb'),
      r_index: t('settings.handGuideFingerNames.compact.index'),
      r_middle: t('settings.handGuideFingerNames.compact.middle'),
      r_ring: t('settings.handGuideFingerNames.compact.ring'),
      r_pinky: t('settings.handGuideFingerNames.compact.pinky'),
    },
  }));
</script>

{#if mode !== 'off'}
  <div
    class="handguide-root select-none pointer-events-none"
    data-style={style}
    data-legend={legendStyle}
    style:--hg-scale={size}
    aria-hidden="true"
  >
    {#each visibleHands as hand (hand.side)}
      <div class="hg-hand" data-hand={hand.side}>
        <!-- 5 Fingers Stage (Zero-CLS fixed height + anatomical arc labels) -->
        <div class="hg-finger-stage" style:height={compiledPack.fingerRowHeightEm}>
          {#each hand.order as finger (finger)}
            {@const state = visualState.fingerStates[finger]}
            {@const meta = compiledPack.fingers[finger]}
            {@const labelSpec = resolveFingerLabelSpec({
              fingerId: finger,
              state,
              legendStyle,
              visualState,
              scale: size,
              layout,
              fingerNames: fingerNamesMap,
            })}
            {@const tipTopEm =
              state === 'target' || state === 'shift_target'
                ? meta.targetTipTopEm
                : meta.restingTipTopEm}
            <div
              class="hg-finger-slot"
              data-finger={finger}
              data-state={state}
              style:--hg-tip-top="{tipTopEm}em"
            >
              {#if labelSpec.visible}
                <span
                  class="hg-finger-label"
                  data-label-tone={labelSpec.tone}
                  data-compact={labelSpec.isCompact ? 'true' : 'false'}
                >
                  {labelSpec.text}
                </span>
              {/if}
              <pre
                class="hg-finger-art"
                style:margin-bottom={meta.dropEm}
              >{selectFingerPoseSprite(compiledPack, finger, state)}</pre>
            </div>
          {/each}
        </div>

        <!-- Palm Chassis (56-col exact alignment with 5 digit columns above) -->
        <pre class="hg-palm">{hand.palm}</pre>
      </div>
    {/each}
  </div>
{/if}
