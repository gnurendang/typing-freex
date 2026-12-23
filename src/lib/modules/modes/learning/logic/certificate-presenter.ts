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
 * Backward-Compatible Facade Barrel for the Learning Certificate Pipeline.
 * Keeps all external callers stable while isolating pure responsibilities under
 * `./certificate/{certificate-tier-registry,certificate-seal-geometry,certificate-view-model}.ts`.
 */

export {
  ORDERED_CERTIFICATE_TIERS,
  resolveCertificateDocumentKind,
  resolveCertificateTierTheme,
  type CertificateBadgeVariant,
  type CertificateTierTheme,
} from './certificate/certificate-tier-registry.js';

export {
  buildLaurelLeafPairs,
  buildRadialTickSegments,
  buildScallopedMedallionPath,
  buildSealSpec,
  buildStarPolygonPoints,
  type SealLaurelLeaf,
  type SealLineSegment,
  type SealSpec,
  type SealStarSpec,
} from './certificate/certificate-seal-geometry.js';

export {
  buildCertificateChapterGroups,
  buildCertificateDocumentViewModel,
  buildCertificateGalleryStats,
  buildCertificateLegendViewModels,
  buildCertificateMiniCardViewModel,
  formatCertificateIssuedDate,
  formatCertificateSerial,
  resolveCertificateSnapshotStars,
  resolveCertificateUpgradeGuidance,
  resolveRecipientScaleClass,
  resolveSupersedingCertificateTier,
  sortCertificatesByChapterOrder,
  type CertificateGalleryStats,
} from './certificate/certificate-view-model.js';
