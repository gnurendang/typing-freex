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

import { cleanup, render } from '@testing-library/svelte';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_KEYBOARD_LAYOUT,
  type KeymapShowKeys,
  type KeymapStyle,
} from '@/core/keymap';
import { computeHandVisualState, type HandVisualState } from '@/core/hand-guide';
import {
  buildKeycapUnitLayoutMap,
  computeHandOverlayPose,
  resolveKeycapUnitPosition,
  resolveStaticOverlayEnvelopeHeightU,
} from '@/core/learning/hand-overlay-geometry';
import {
  FINGER_BASE_LABEL_SPEC,
  FINGERTIP_GLOW_SPEC,
  SPRITE_SHEET_PIXEL_HEIGHT,
  SPRITE_SHEET_PIXEL_WIDTH,
  computeHandSpriteBlueprint,
  isNeutralSpriteBackdropPixel,
  resolveSpriteFingerBaseLabels,
} from '@/core/learning/hand-sprite-guide';
import LearningHandOverlay from '#lib/modules/modes/learning/components/LearningHandOverlay.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

const ALL_STYLES: readonly KeymapStyle[] = [
  'staggered',
  'alice',
  'matrix',
  'split',
  'split_matrix',
  'steno',
  'steno_matrix',
];

const ALL_SCOPES: readonly KeymapShowKeys[] = ['full', 'minimal_numrow', 'minimal'];

function makeIdleVisualState(targetChar: string | null = null): HandVisualState {
  return computeHandVisualState(targetChar, 'Running', DEFAULT_KEYBOARD_LAYOUT, {}, 0, 'next');
}

afterEach(() => {
  cleanup();
});

describe('Learning Mode 8-Stage Hand Sprite Guide Pipeline', () => {
  it('maintains rock-steady 0.000u home-row stability across A-S-D-F / J-K-L-; on non-steno geometries', () => {
    const standardStyles: readonly KeymapStyle[] = [
      'staggered',
      'alice',
      'matrix',
      'split',
      'split_matrix',
      'steno_matrix',
    ];
    const homeChars = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'] as const;

    for (const style of standardStyles) {
      for (const ch of homeChars) {
        const visualState = makeIdleVisualState(ch);
        const pose = computeHandOverlayPose({
          layout: DEFAULT_KEYBOARD_LAYOUT,
          style,
          showKeys: 'full',
          visualState,
          nextExpectedChar: ch,
        });
        const bp = computeHandSpriteBlueprint({
          pose,
          visualState,
          layout: DEFAULT_KEYBOARD_LAYOUT,
        });

        expect(bp.leftHand.sprite.reachShiftXU, `${style}/${ch} left X`).toBe(0);
        expect(bp.leftHand.sprite.reachShiftYU, `${style}/${ch} left Y`).toBe(0);
        expect(bp.rightHand.sprite.reachShiftXU, `${style}/${ch} right X`).toBe(0);
        expect(bp.rightHand.sprite.reachShiftYU, `${style}/${ch} right Y`).toBe(0);
      }
    }
  });

  it('keeps 1:1 keycap targeting and keystroke-invariant envelope across all 21 geometry x scope combinations', () => {
    const probeTargets: readonly { char: string; code: string; side: 'left' | 'right' }[] = [
      { char: 'q', code: 'KeyQ', side: 'left' },
      { char: 'r', code: 'KeyR', side: 'left' },
      { char: 't', code: 'KeyT', side: 'left' },
      { char: 'u', code: 'KeyU', side: 'right' },
      { char: 'z', code: 'KeyZ', side: 'left' },
      { char: '/', code: 'Slash', side: 'right' },
    ];

    for (const style of ALL_STYLES) {
      for (const showKeys of ALL_SCOPES) {
        const layoutMap = buildKeycapUnitLayoutMap(DEFAULT_KEYBOARD_LAYOUT, style, showKeys);
        const staticEnvelope = resolveStaticOverlayEnvelopeHeightU(layoutMap);
        expect(staticEnvelope).toBeGreaterThan(layoutMap.totalHeightU);

        for (const probe of probeTargets) {
          const targetBox = resolveKeycapUnitPosition(layoutMap, probe.code, probe.side);
          if (!targetBox) continue; // e.g., Slash not present in stenotype matrix

          const visualState = makeIdleVisualState(probe.char);
          const pose = computeHandOverlayPose({
            layout: DEFAULT_KEYBOARD_LAYOUT,
            style,
            showKeys,
            visualState,
            nextExpectedChar: probe.char,
            precomputedLayoutMap: layoutMap,
          });
          const bp = computeHandSpriteBlueprint({
            pose,
            visualState,
            layout: DEFAULT_KEYBOARD_LAYOUT,
          });

          expect(resolveStaticOverlayEnvelopeHeightU(pose.layoutMap)).toBe(staticEnvelope);

          const handBp = probe.side === 'left' ? bp.leftHand : bp.rightHand;
          expect(handBp.sprite.activeTipWorldXU).not.toBeNull();
          expect(handBp.sprite.activeTipWorldYU).not.toBeNull();

          const dx = Math.abs((handBp.sprite.activeTipWorldXU ?? 0) - targetBox.cx);
          const dy = Math.abs((handBp.sprite.activeTipWorldYU ?? 0) - targetBox.cy);
          if (targetBox.heightU > 1) {
            expect(dx, `${style}/${showKeys}/${probe.char} dx`).toBeLessThan(0.08);
            expect(dy, `${style}/${showKeys}/${probe.char} dy`).toBeLessThan(targetBox.heightU * 0.5);
          } else {
            expect(Math.hypot(dx, dy), `${style}/${showKeys}/${probe.char}`).toBeLessThan(0.05);
          }
        }
      }
    }
  });

  it('prevents steno tall KeyA from pulling left-hand homeRowYU upward', () => {
    const visualState = makeIdleVisualState('s');
    const stenoPose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'steno',
      showKeys: 'minimal',
      visualState,
      nextExpectedChar: 's',
    });
    const bp = computeHandSpriteBlueprint({ pose: stenoPose, visualState });
    const ringHomeY = stenoPose.leftHand.fingers.find((f) => f.fingerId === 'l_ring')?.homeYU ?? 0;
    expect(Math.abs(bp.leftHand.sprite.homeRowYU - ringHomeY)).toBeLessThan(0.01);
  });

  it('projects active-only fingertip glow nodes with unified shift tokens & WCAG 1.4.1 ring styles', () => {
    const visualState = makeIdleVisualState('A'); // l_pinky = target, r_pinky = shift_target
    const pose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState,
      nextExpectedChar: 'A',
    });
    const bp = computeHandSpriteBlueprint({ pose, visualState });

    const leftVisible = bp.leftHand.fingertips.filter((t) => t.isVisible);
    const rightVisible = bp.rightHand.fingertips.filter((t) => t.isVisible);
    expect(leftVisible).toHaveLength(1);
    expect(leftVisible[0]?.fingerId).toBe('l_pinky');
    expect(leftVisible[0]?.tone).toBe('target');
    expect(leftVisible[0]?.ringStyle).toBe('solid');
    expect(leftVisible[0]?.haloRadiusU).toBe(FINGERTIP_GLOW_SPEC.haloRadiusU);

    expect(rightVisible).toHaveLength(1);
    expect(rightVisible[0]?.fingerId).toBe('r_pinky');
    expect(rightVisible[0]?.tone).toBe('shift');
    expect(rightVisible[0]?.ringStyle).toBe('dashed');

    // Idle fingers emit zero visible fingertip smudges
    for (const tip of bp.leftHand.fingertips.filter((t) => t.fingerId !== 'l_pinky')) {
      expect(tip.isVisible).toBe(false);
      expect(tip.tone).toBeNull();
    }
  });

  it('resolves solid mini-keycap fingerbase labels respecting handGuideLegendStyle and geometric glyphs', () => {
    const visualState = makeIdleVisualState(' ');
    const pose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState,
      nextExpectedChar: ' ',
    });
    const bpDynamic = computeHandSpriteBlueprint({
      pose,
      visualState,
      handGuideLegendStyle: 'dynamic',
    });
    const thumb = bpDynamic.rightHand.baseLabels.find((l) => l.role === 'thumb');
    expect(thumb?.visible).toBe(true);
    expect(thumb?.glyphKind).toBe('spacebar');
    expect(thumb?.bevelDepthU).toBeGreaterThan(0);

    const bpFingerName = resolveSpriteFingerBaseLabels({
      hand: pose.leftHand,
      poseId: 'rest_home',
      spriteBox: bpDynamic.leftHand.sprite,
      visualState,
      handGuideLegendStyle: 'finger_name',
    });
    expect(bpFingerName.map((l) => l.text)).toEqual(['P', 'R', 'M', 'I', 'T']);

    const bpBlank = resolveSpriteFingerBaseLabels({
      hand: pose.leftHand,
      poseId: 'rest_home',
      spriteBox: bpDynamic.leftHand.sprite,
      visualState,
      handGuideLegendStyle: 'blank',
    });
    expect(bpBlank.every((l) => !l.visible)).toBe(true);
  });

  it('strips residual cyan/teal halo pixels while preserving warm skin tones in cleaner stage', () => {
    expect(isNeutralSpriteBackdropPixel(140, 195, 200)).toBe(true);
    expect(isNeutralSpriteBackdropPixel(250, 197, 160)).toBe(false);
  });

  it('keeps the 3744x2080 compact 2x HD sprite sheet asset valid and non-empty', () => {
    const assetPath = path.join(ROOT_DIR, 'static/assets/learning/hand-guide-spritesheet.png');
    const buf = fs.readFileSync(assetPath);
    expect(buf.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(buf.readUInt32BE(16)).toBe(SPRITE_SHEET_PIXEL_WIDTH);
    expect(buf.readUInt32BE(20)).toBe(SPRITE_SHEET_PIXEL_HEIGHT);
  });

  it('renders decoupled reach/strike SVG layers without idle tip smudges or AI slop', () => {
    const visualState = makeIdleVisualState('f');
    const pose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'alice',
      showKeys: 'minimal_numrow',
      visualState,
      nextExpectedChar: 'f',
    });

    const { container } = render(LearningHandOverlay, {
      props: {
        pose,
        visualState,
        layout: DEFAULT_KEYBOARD_LAYOUT,
        targetChar: 'f',
        showFingertipGlow: true,
        showFingerLabels: true,
      },
    });

    expect(container.querySelectorAll('.lho-hand-reach')).toHaveLength(2);
    expect(container.querySelectorAll('.lho-hand-strike')).toHaveLength(2);
    expect(container.querySelectorAll('[data-fingertip-state="idle"]')).toHaveLength(0);
    expect(container.querySelectorAll('[data-fingertip-state="target"]')).toHaveLength(1);
    expect(container.querySelectorAll('.lho-base-label-bevel').length).toBe(10);
  });

  it('enforces CSS/SVG anti-slop & strict Classic-isolation invariants', () => {
    const overlayCss = readRepoFile('src/lib/modules/modes/learning/components/LearningHandOverlay.css');
    const overlaySvelte = readRepoFile('src/lib/modules/modes/learning/components/LearningHandOverlay.svelte');
    const tipLayer = readRepoFile('src/lib/modules/modes/learning/components/hand-guide/HandFingertipGlowLayer.svelte');
    const labelLayer = readRepoFile('src/lib/modules/modes/learning/components/hand-guide/HandFingerBaseLabelsLayer.svelte');
    const quickSettings = readRepoFile('src/lib/modules/modes/learning/components/LearningDeckQuickSettings.svelte');
    const settingsSection = readRepoFile('src/lib/modules/modes/learning/components/settings/LearningHandGuideSettingsSection.svelte');
    const sessionController = readRepoFile('src/lib/modules/modes/learning/controllers/learning-session.controller.svelte.ts');

    const tokensCss = readRepoFile('src/lib/shared/styles/tokens.css');

    expect(overlayCss).not.toContain('will-change: transform');
    expect(overlayCss).not.toContain('font-size: 0.245px');
    expect(overlayCss).not.toContain('font-size: 0.185px');
    expect(overlaySvelte).not.toContain('Math.random');
    expect(tipLayer).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(labelLayer).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    expect(labelLayer).not.toContain('dominant-baseline="central"');
    expect(labelLayer).toContain('FINGER_BASE_LABEL_SPEC.glyphCoordinateScale');
    expect(labelLayer).toContain('scale(${invScaleAttr})');
    expect(labelLayer).toContain('dy={`${FINGER_BASE_LABEL_SPEC.capHeightCenterDyEm}em`}');
    expect(tokensCss).toMatch(/--tt-lhand-label-idle-bg:\s*rgba\(/);
    expect(sessionController).not.toContain('modes/classic');

    for (const [name, src] of [
      ['LearningDeckQuickSettings.svelte', quickSettings],
      ['LearningHandGuideSettingsSection.svelte', settingsSection],
    ] as const) {
      expect(src, name).not.toContain('text-2xs');
      expect(src, name).not.toContain('text-3xs');
      expect(src, name).not.toContain('uppercase tracking-wider');
      expect(src, name).not.toContain('transition-all');
      expect(src, name).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    }
  });

  it('sizes fingerbase keycap labels adaptively across all 7 geometries without overlap and yields over active keys', () => {
    const visualState = makeIdleVisualState('c');
    for (const style of ALL_STYLES) {
      const pose = computeHandOverlayPose({
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style,
        showKeys: 'full',
        visualState,
        nextExpectedChar: 'c',
      });
      const bp = computeHandSpriteBlueprint({ pose, visualState });

      for (const handBp of [bp.leftHand, bp.rightHand]) {
        const fingers = handBp.baseLabels.slice(0, 4);
        for (const node of fingers) {
          expect(node.widthU, `${style}/${node.fingerId}`).toBeGreaterThanOrEqual(0.35);
          expect(node.widthU, `${style}/${node.fingerId}`).toBeLessThanOrEqual(0.48);
          expect(node.glyphFontSizeU * FINGER_BASE_LABEL_SPEC.glyphCoordinateScale).toBeGreaterThan(10);
        }
        for (let i = 0; i < fingers.length - 1; i++) {
          const left = fingers[i]!;
          const right = fingers[i + 1]!;
          const centerDist = Math.abs(right.worldXU - left.worldXU);
          const halfSum = (left.widthU + right.widthU) * 0.5;
          expect(centerDist - halfSum, `${style}/${left.fingerId}-${right.fingerId}`).toBeGreaterThan(0.18);
        }
      }
    }

    // Active-key occlusion dimming check: placing an active key coordinate directly behind idle l_ring yields true
    const basePose = computeHandOverlayPose({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      style: 'staggered',
      showKeys: 'full',
      visualState: makeIdleVisualState('f'),
      nextExpectedChar: 'f',
    });
    const baseBp = computeHandSpriteBlueprint({ pose: basePose, visualState: makeIdleVisualState('f') });
    const lRing = baseBp.leftHand.baseLabels.find((l) => l.fingerId === 'l_ring')!;
    const yieldLabels = resolveSpriteFingerBaseLabels({
      hand: basePose.leftHand,
      poseId: baseBp.leftHand.sprite.poseId,
      spriteBox: baseBp.leftHand.sprite,
      visualState: makeIdleVisualState('f'),
      activeKeyTargets: [{ xU: lRing.worldXU, yU: lRing.worldYU }],
    });
    expect(yieldLabels.find((l) => l.fingerId === 'l_ring')?.isOccludingActiveKey).toBe(true);
    expect(yieldLabels.find((l) => l.fingerId === 'l_index')?.isOccludingActiveKey).toBe(false); // emphasized active finger never dims
  });
});
