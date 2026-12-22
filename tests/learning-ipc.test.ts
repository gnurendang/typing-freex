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

import { beforeEach, describe, expect, it } from 'vitest';
import { learningApi, profileApi, resetMockStore } from '../src/core/ipc/client';

describe('Learning Mode Per-Profile IPC Isolation', () => {
  beforeEach(() => {
    resetMockStore();
  });

  it('isolates learning progress, key mastery, and certificates per user profile', async () => {
    const profiles = await profileApi.list();
    const profileA = profiles[0]!;
    const profileB = await profileApi.create('Learner Two');

    await profileApi.switch(profileA.uuid);
    await learningApi.saveProgress({
      language: 'en',
      chapter_id: 'ch01_home_row',
      level_id: 'ch01_lv01_fj_anchor',
      stars: 3,
      wpm: 32,
      accuracy: 99,
      consistency: 92,
      duration_seconds: 15,
      passed: true,
    });
    await learningApi.saveKeyMastery('en', [
      { key_char: 'f', attempts: 20, correct: 20, latency_ms: 2400 },
    ]);
    await learningApi.saveCertificate({
      language: 'en',
      chapter_id: 'ch01_home_row',
      tier: 'distinction',
      wpm: 48,
      accuracy: 99,
      consistency: 93,
    });

    // Switch to Profile B -> must have completely clean progress
    await profileApi.switch(profileB.uuid);
    expect(await learningApi.listProgress('en')).toHaveLength(0);
    expect(await learningApi.listKeyMastery('en')).toHaveLength(0);
    expect(await learningApi.listCertificates('en')).toHaveLength(0);

    // Switch back to Profile A -> records are intact
    await profileApi.switch(profileA.uuid);
    const progA = await learningApi.listProgress('en');
    expect(progA).toHaveLength(1);
    expect(progA[0]?.stars).toBe(3);
    expect(await learningApi.listCertificates('en')).toHaveLength(1);
  });

  it('preserves highest star rating and best WPM on repeated level attempts', async () => {
    await learningApi.saveProgress({
      language: 'id',
      chapter_id: 'ch01_home_row',
      level_id: 'ch01_lv01_fj_anchor',
      stars: 3,
      wpm: 35,
      accuracy: 99,
      consistency: 91,
      duration_seconds: 12,
      passed: true,
    });

    const updated = await learningApi.saveProgress({
      language: 'id',
      chapter_id: 'ch01_home_row',
      level_id: 'ch01_lv01_fj_anchor',
      stars: 1,
      wpm: 16,
      accuracy: 94,
      consistency: 80,
      duration_seconds: 20,
      passed: true,
    });

    expect(updated.stars).toBe(3);
    expect(updated.best_wpm).toBe(35);
    expect(updated.attempts_count).toBe(2);
    expect(updated.completed_count).toBe(2);
    expect(updated.total_time_seconds).toBe(32);
  });

  it('preserves Tier I silver and Tier II gold certificates alongside Tier III distinction', async () => {
    const silver = await learningApi.saveCertificate({
      language: 'en',
      chapter_id: 'ch01_home_row',
      tier: 'silver',
      wpm: 30,
      accuracy: 95,
      consistency: 88,
      earned_stars: 6,
      max_stars: 18,
    });
    const gold = await learningApi.saveCertificate({
      language: 'en',
      chapter_id: 'ch01_home_row',
      tier: 'gold',
      wpm: 45,
      accuracy: 97,
      consistency: 91,
      earned_stars: 11,
      max_stars: 18,
    });
    const dist = await learningApi.saveCertificate({
      language: 'en',
      chapter_id: 'ch01_home_row',
      tier: 'distinction',
      wpm: 60,
      accuracy: 99,
      consistency: 95,
      earned_stars: 18,
      max_stars: 18,
    });

    expect(silver.certificate_id).not.toBe(gold.certificate_id);
    expect(gold.certificate_id).not.toBe(dist.certificate_id);

    // Worse retry of silver must not clobber original snapshot
    const silverRetry = await learningApi.saveCertificate({
      language: 'en',
      chapter_id: 'ch01_home_row',
      tier: 'silver',
      wpm: 20,
      accuracy: 90,
      consistency: 80,
      earned_stars: 5,
      max_stars: 18,
    });
    expect(silverRetry.wpm).toBe(30);
    expect(silverRetry.earned_stars).toBe(6);

    const all = await learningApi.listCertificates('en');
    expect(all).toHaveLength(3);
    expect(all.map((c) => c.tier).sort()).toEqual(['distinction', 'gold', 'silver']);
  });
});

