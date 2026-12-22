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
import type { LearningCertificateDto } from '@/core/ipc/contracts';
import { getCurriculumChapters } from '@/core/learning';
import {
  buildCertificateGalleryStats,
  formatCertificateSerial,
  resolveCertificateTierTheme,
  sortCertificatesByChapterOrder,
} from './certificate-presenter.js';

function makeCert(
  id: string,
  chapterId: string,
  tier: 'silver' | 'gold' | 'distinction',
  issuedAt = '2026-11-24T00:00:00Z',
): LearningCertificateDto {
  return {
    certificate_id: id,
    language: 'en',
    chapter_id: chapterId,
    tier,
    wpm: 55,
    accuracy: 98,
    consistency: 92,
    issued_at: issuedAt,
  };
}

describe('certificate-presenter', () => {
  it('maps each certificate tier to distinct WCAG non-color ranks and star counts', () => {
    const silver = resolveCertificateTierTheme('silver');
    const gold = resolveCertificateTierTheme('gold');
    const distinction = resolveCertificateTierTheme('distinction');

    expect(silver).toMatchObject({ romanRank: 'I', filledStars: 1, badgeVariant: 'muted', nextTier: 'gold' });
    expect(gold).toMatchObject({ romanRank: 'II', filledStars: 2, badgeVariant: 'warning', nextTier: 'distinction' });
    expect(distinction).toMatchObject({ romanRank: 'III', filledStars: 3, badgeVariant: 'success', nextTier: null });
  });

  it('formats formal certificate serial IDs deterministically', () => {
    expect(formatCertificateSerial('a1b2c3d4-5678-90ef')).toBe('TFX-A1B2-C3D4');
    expect(formatCertificateSerial('ab')).toBe('TFX-AB00-0000');
  });

  it('aggregates gallery tier stats and sorts certificates by chapter order then highest tier', () => {
    const chapters = getCurriculumChapters();
    const certs = [
      makeCert('c1', 'ch03_bottom_row_core', 'silver'),
      makeCert('c2', 'ch01_home_row', 'gold'),
      makeCert('c3', 'ch01_home_row', 'distinction'),
      makeCert('c4', 'ch02_top_row_core', 'silver'),
    ];

    expect(buildCertificateGalleryStats(certs)).toEqual({
      totalCount: 4,
      certifiedChapterCount: 3,
      silverCount: 2,
      goldCount: 1,
      distinctionCount: 1,
    });

    const sorted = sortCertificatesByChapterOrder(certs, chapters);
    expect(sorted.map((c) => c.certificate_id)).toEqual(['c3', 'c2', 'c4', 'c1']);
  });
});
