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

import { describe, expect, it } from 'vitest';
import type { LearningKeyMasteryDto } from '../../ipc/contracts';
import { getCurriculumChapters } from '../curriculum-loader';
import {
  buildCurriculumKeyBridgeMap,
  buildTypingMeterKeyboardRows,
  buildTypingMeterSnapshot,
  computeKeyEffectiveWpm,
  FINGER_GROUP_ORDER,
  formatTypingMeterCellBadge,
  MAX_EFFECTIVE_WPM,
  resolveCurriculumBridgeForChar,
  resolveFingerGroupForChar,
  resolveKeyRowZone,
  resolveTypingMeterCellStyle,
  ROW_ZONE_ORDER,
} from '../typing-meter';

function makeMasteryDto(
  keyChar: string,
  attempts: number,
  correct: number,
  totalLatencyMs: number,
  masteryScore: number,
): LearningKeyMasteryDto {
  return {
    language: 'en',
    key_char: keyChar,
    total_attempts: attempts,
    correct_attempts: correct,
    total_latency_ms: totalLatencyMs,
    mastery_score: masteryScore,
    updated_at: '2026-11-26T00:00:00Z',
  };
}

describe('typing-meter 6-stage UNIX pipeline', () => {
  it('handles cold-start empty telemetry safely without NaN or fabricated numbers', () => {
    const snap = buildTypingMeterSnapshot({});

    expect(snap.hasData).toBe(false);
    expect(snap.overview.totalTrackedKeys).toBe(48);
    expect(snap.overview.testedCount).toBe(0);
    expect(snap.overview.masteredCount).toBe(0);
    expect(snap.overview.untestedCount).toBe(48);
    expect(snap.overview.avgLatencyMs).toBeNull();
    expect(snap.overview.effectiveWpm).toBeNull();
    expect(snap.overview.overallAccuracyPct).toBeNull();
    expect(snap.overview.handBalance.dominantSide).toBe('insufficient_data');
    expect(snap.overview.handBalance.balanceScorePct).toBeNull();
    expect(snap.fingers).toHaveLength(9);
    expect(snap.fingers.map((f) => f.fingerGroup)).toEqual([...FINGER_GROUP_ORDER]);
    expect(snap.rowZones.map((r) => r.zone)).toEqual([...ROW_ZONE_ORDER]);
  });

  it('computes canonical single-key WPM from latency with safe clamping', () => {
    expect(computeKeyEffectiveWpm(0)).toBeNull();
    expect(computeKeyEffectiveWpm(-50)).toBeNull();
    expect(computeKeyEffectiveWpm(Number.NaN)).toBeNull();
    expect(computeKeyEffectiveWpm(200)).toBe(60);
    expect(computeKeyEffectiveWpm(120)).toBe(100);
    expect(computeKeyEffectiveWpm(10)).toBe(MAX_EFFECTIVE_WPM);
  });

  it('aggregates 9-slot anatomical fingers (merging thumbs on Space) and 4 ergonomic row zones', () => {
    expect(resolveFingerGroupForChar(' ')).toBe('thumbs');
    expect(resolveFingerGroupForChar('f')).toBe('l_index');
    expect(resolveFingerGroupForChar('j')).toBe('r_index');

    expect(resolveKeyRowZone('a')).toBe('home');
    expect(resolveKeyRowZone('A')).toBe('home');
    expect(resolveKeyRowZone('q')).toBe('top');
    expect(resolveKeyRowZone('{')).toBe('top');
    expect(resolveKeyRowZone('z')).toBe('bottom');
    expect(resolveKeyRowZone('?')).toBe('bottom');
    expect(resolveKeyRowZone('1')).toBe('number');
    expect(resolveKeyRowZone('!')).toBe('number');
    expect(resolveKeyRowZone(' ')).toBe('space');

    const snap = buildTypingMeterSnapshot({
      f: makeMasteryDto('f', 20, 20, 2400, 96), // 120ms avg
      j: makeMasteryDto('j', 20, 18, 4000, 82), // 200ms avg
      ' ': makeMasteryDto(' ', 30, 30, 3000, 98), // 100ms avg
      q: makeMasteryDto('q', 10, 7, 4000, 48), // 400ms avg
    });

    expect(snap.hasData).toBe(true);
    expect(snap.overview.totalAttempts).toBe(80);
    expect(snap.overview.testedCount).toBe(4);
    expect(snap.overview.masteredCount).toBe(3);
    expect(snap.overview.weakCount).toBe(1);

    const thumbs = snap.fingers.find((f) => f.fingerGroup === 'thumbs')!;
    expect(thumbs.hand).toBe('thumbs');
    expect(thumbs.totalAttempts).toBe(30);
    expect(thumbs.avgLatencyMs).toBe(100);
    expect(thumbs.accuracyPct).toBe(100);

    const leftIndex = snap.fingers.find((f) => f.fingerGroup === 'l_index')!;
    expect(leftIndex.totalAttempts).toBe(20);
    expect(leftIndex.avgLatencyMs).toBe(120);
    expect(leftIndex.effectiveWpm).toBe(100);

    const homeZone = snap.rowZones.find((r) => r.zone === 'home')!;
    expect(homeZone.totalAttempts).toBe(40);
    expect(homeZone.testedKeyCount).toBe(2);
    expect(homeZone.avgLatencyMs).toBe(160);
  });

  it('evaluates Left vs Right hand balance symmetry and guards insufficient samples', () => {
    const insufficient = buildTypingMeterSnapshot({
      f: makeMasteryDto('f', 4, 4, 480, 90),
      j: makeMasteryDto('j', 10, 10, 1400, 94),
    });
    expect(insufficient.overview.handBalance.dominantSide).toBe('insufficient_data');
    expect(insufficient.overview.handBalance.balanceScorePct).toBeNull();

    const leftFaster = buildTypingMeterSnapshot({
      f: makeMasteryDto('f', 20, 20, 2200, 96), // 110ms
      j: makeMasteryDto('j', 20, 19, 4400, 86), // 220ms
    });
    expect(leftFaster.overview.handBalance.dominantSide).toBe('left_faster');
    expect(leftFaster.overview.handBalance.balanceScorePct).toBeLessThan(85);

    const balanced = buildTypingMeterSnapshot({
      f: makeMasteryDto('f', 20, 20, 2800, 95), // 140ms
      j: makeMasteryDto('j', 20, 20, 2840, 95), // 142ms
    });
    expect(balanced.overview.handBalance.dominantSide).toBe('balanced');
    expect(balanced.overview.handBalance.balanceScorePct).toBeGreaterThanOrEqual(98);
  });

  it('bridges printable keys to their canonical official Curriculum lessons and lock status', () => {
    const chapters = getCurriculumChapters();
    const unlockMap: Record<string, boolean> = {
      ch01_lv01_fj_anchor: true,
      ch02_lv01_ei_vowels: false,
      ch05_lv01_right_shift_left_hand: false,
    };

    const bridgeMap = buildCurriculumKeyBridgeMap(chapters, unlockMap, false);
    const bridgeF = resolveCurriculumBridgeForChar(bridgeMap, 'f');
    expect(bridgeF).not.toBeNull();
    expect(bridgeF?.level.id).toBe('ch01_lv01_fj_anchor');
    expect(bridgeF?.isUnlocked).toBe(true);

    // Lowercase 'e' maps to Top Row Core Vowels; explicit uppercase 'E' maps to Chapter 5 Shift
    const bridgeELower = resolveCurriculumBridgeForChar(bridgeMap, 'e');
    expect(bridgeELower?.level.id).toBe('ch02_lv01_ei_vowels');
    expect(bridgeELower?.isUnlocked).toBe(false);

    const bridgeEUpper = resolveCurriculumBridgeForChar(bridgeMap, 'E');
    expect(bridgeEUpper).not.toBeNull();
    expect(bridgeEUpper?.level.id).toBe('ch05_lv01_right_shift_left_hand');
    expect(bridgeEUpper?.isUnlocked).toBe(false);

    // Uppercase letter falls back cleanly to lowercase lesson when no explicit uppercase drill exists
    expect(resolveCurriculumBridgeForChar({ f: bridgeF! }, 'F')?.level.id).toBe(
      'ch01_lv01_fj_anchor',
    );

    // Free Explore unlocks all bridged lessons
    const freeMap = buildCurriculumKeyBridgeMap(chapters, unlockMap, true);
    expect(resolveCurriculumBridgeForChar(freeMap, 'e')?.isUnlocked).toBe(true);
  });

  it('renders 3-lens 60-column mechanical keyboard matrix with Shift toggle and semantic tokens', () => {
    const snap = buildTypingMeterSnapshot({
      f: makeMasteryDto('f', 20, 20, 2400, 94), // mastery 94 (good), err 0% (good), lat 120ms (good)
      q: makeMasteryDto('q', 20, 15, 7200, 50), // mastery 50 (bad), err 25% (bad), lat 360ms (bad)
      '!': makeMasteryDto('!', 10, 9, 2500, 76), // shifted '1': mastery 76 (warn), err 10% (warn), lat 250ms (warn)
    });

    const masteryRows = buildTypingMeterKeyboardRows(snap.recordsByChar, 'mastery', false);
    expect(masteryRows).toHaveLength(5);

    const fCell = masteryRows[2]!.find((c) => c.id === 'f')!;
    expect(fCell.style.tone).toBe('good');
    expect(fCell.badgeText).toBe('94');
    expect(fCell.style.bg).not.toContain('ios-');

    const qCell = masteryRows[1]!.find((c) => c.id === 'q')!;
    expect(qCell.style.tone).toBe('bad');
    expect(formatTypingMeterCellBadge(snap.recordsByChar['q'], 'error_rate')).toBe('25%');
    expect(formatTypingMeterCellBadge(snap.recordsByChar['q'], 'latency')).toBe('360ms');
    expect(resolveTypingMeterCellStyle(snap.recordsByChar['q'], 'latency').tone).toBe('bad');

    // Shift toggle exposes '!' telemetry on the '1' physical keycap
    const shiftedLatencyRows = buildTypingMeterKeyboardRows(snap.recordsByChar, 'latency', true);
    const bangCell = shiftedLatencyRows[0]!.find((c) => c.id === '1')!;
    expect(bangCell.activeChar).toBe('!');
    expect(bangCell.style.tone).toBe('warn');
    expect(bangCell.badgeText).toBe('250ms');
  });
});
