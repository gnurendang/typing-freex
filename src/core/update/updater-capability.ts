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
 * Pure In-App Updater Capability Helpers & Download Progress Math.
 * Zero Svelte, DOM, or Tauri runtime dependencies (UNIX Rule of Separation).
 */

import type { InAppUpdateCapabilityDto, RuntimeDistributionDto } from '../ipc/contracts';

export type UpdateUnsupportedReason =
  | 'ok'
  | 'updater_unconfigured'
  | 'managed_by_flatpak'
  | 'unsupported_format'
  | 'macos_adhoc_unsigned'
  | 'missing_polkit_or_dpkg'
  | 'appimage_not_writable';

/**
 * Computes clamped integer download percentage in `[0, 100]`,
 * or `null` when total size is unavailable or zero.
 */
export function computeProgressPercent(
  downloadedBytes: number,
  totalBytes: number | null | undefined,
): number | null {
  if (
    typeof totalBytes !== 'number' ||
    !Number.isFinite(totalBytes) ||
    totalBytes <= 0 ||
    !Number.isFinite(downloadedBytes) ||
    downloadedBytes < 0
  ) {
    return null;
  }
  const clamped = Math.min(downloadedBytes, totalBytes);
  return Math.max(0, Math.min(100, Math.round((clamped / totalBytes) * 100)));
}

/**
 * Resolves the canonical lightweight updater target key matching `latest.json`.
 * Windows NSIS always maps to `windows-x86_64-nsis` (the ~11 MB `embedBootstrapper`
 * setup package, never the ~295 MB `offlineInstaller`).
 */
export function resolveExpectedUpdaterTargetKey(
  dist: RuntimeDistributionDto | null,
): string | null {
  if (!dist) return null;
  const arch = dist.arch === 'arm64' || dist.arch === 'aarch64' ? 'aarch64' : 'x86_64';
  if (dist.os === 'windows') {
    return dist.package_format === 'msi'
      ? `windows-${arch}-msi`
      : `windows-${arch}-nsis`;
  }
  if (dist.os === 'linux') {
    if (dist.package_format === 'appimage') return `linux-${arch}-appimage`;
    if (dist.package_format === 'deb') return `linux-${arch}-deb`;
  }
  return null;
}

/**
 * Pure check indicating whether an in-app update button should be offered.
 */
export function canOfferInAppUpdate(
  capability: InAppUpdateCapabilityDto | null | undefined,
): boolean {
  return Boolean(capability?.supported && capability.target_key);
}
