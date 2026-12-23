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

/**
 * Pure Certificate Tier & Document Kind Registry (UNIX Rule of Representation).
 * Single Source of Truth for certificate tier ranks, Roman numerals, star counts,
 * badge variants, and i18n keys. Zero Svelte, DOM, or reactive store dependencies.
 */

import type { CertificateTier } from '@/core/learning';
import type { CertificateDocumentKind } from '../../types/learning-ui.types.js';

export type CertificateBadgeVariant = 'muted' | 'warning' | 'success';

export interface CertificateTierTheme {
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly cssTierAttr: CertificateTier;
  readonly badgeVariant: CertificateBadgeVariant;
  readonly titleKey: string;
  readonly taglineKey: string;
  readonly criteriaShortKey: string;
  readonly criteriaFullKey: string;
  readonly sealSubtitleKey: string;
  readonly nextTier: CertificateTier | null;
}

export const ORDERED_CERTIFICATE_TIERS: readonly CertificateTier[] = Object.freeze([
  'silver',
  'gold',
  'distinction',
]);

const CERTIFICATE_TIER_THEMES: Readonly<Record<CertificateTier, CertificateTierTheme>> =
  Object.freeze({
    silver: Object.freeze({
      tier: 'silver',
      romanRank: 'I',
      filledStars: 1,
      cssTierAttr: 'silver',
      badgeVariant: 'muted',
      titleKey: 'learning.certificates.tiers.silver',
      taglineKey: 'learning.certificates.tierTaglines.silver',
      criteriaShortKey: 'learning.certificates.tierCriteriaShort.silver',
      criteriaFullKey: 'learning.certificates.tierCriteria.silver',
      sealSubtitleKey: 'learning.certificates.sealSubtitles.silver',
      nextTier: 'gold',
    }),
    gold: Object.freeze({
      tier: 'gold',
      romanRank: 'II',
      filledStars: 2,
      cssTierAttr: 'gold',
      badgeVariant: 'warning',
      titleKey: 'learning.certificates.tiers.gold',
      taglineKey: 'learning.certificates.tierTaglines.gold',
      criteriaShortKey: 'learning.certificates.tierCriteriaShort.gold',
      criteriaFullKey: 'learning.certificates.tierCriteria.gold',
      sealSubtitleKey: 'learning.certificates.sealSubtitles.gold',
      nextTier: 'distinction',
    }),
    distinction: Object.freeze({
      tier: 'distinction',
      romanRank: 'III',
      filledStars: 3,
      cssTierAttr: 'distinction',
      badgeVariant: 'success',
      titleKey: 'learning.certificates.tiers.distinction',
      taglineKey: 'learning.certificates.tierTaglines.distinction',
      criteriaShortKey: 'learning.certificates.tierCriteriaShort.distinction',
      criteriaFullKey: 'learning.certificates.tierCriteria.distinction',
      sealSubtitleKey: 'learning.certificates.sealSubtitles.distinction',
      nextTier: null,
    }),
  });

export function resolveCertificateTierTheme(tier: CertificateTier): CertificateTierTheme {
  return CERTIFICATE_TIER_THEMES[tier] ?? CERTIFICATE_TIER_THEMES.silver;
}

export function resolveCertificateDocumentKind(isHistorical: boolean): CertificateDocumentKind {
  return isHistorical ? 'chapter_historical' : 'chapter';
}
