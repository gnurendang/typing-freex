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
 * Pure Headless Update Dialog Presenter (Stage 4b of Update UNIX Pipeline).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import { formatAppVersionTag } from '$core/app/app-version';
import {
  canOfferInAppUpdate,
  isNewerVersion,
  resolvePreferredArtifactNames,
  selectRecommendedAsset,
} from '$core/update';
import type { RuntimeDistributionDto } from '@/core/ipc/contracts';
import type {
  UpdateDialogViewInput,
  UpdateDialogViewModel,
  UpdateSpecRow,
} from '../types/update-ui.types.js';
import {
  buildUpdateProgressViewModel,
  resolveCapabilityNoteKey,
} from './update-progress-presenter.js';

export type {
  UpdateDialogViewInput,
  UpdateDialogViewModel,
  UpdateLaunchState,
  UpdateProgressViewModel,
  UpdateSpecRow,
  UpdateUiStatus,
} from '../types/update-ui.types.js';

/**
 * Formats byte count into a clean human-readable MB/KB/B label without locale surprises.
 */
export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}

/**
 * Formats the detected OS, Linux distro, architecture, and package format cleanly.
 */
export function formatDistributionSummary(dist: RuntimeDistributionDto | null): string {
  if (!dist) return 'Desktop';
  const formatLabel =
    dist.package_format === 'flatpak'
      ? 'Flatpak'
      : dist.package_format === 'appimage'
        ? 'AppImage'
        : dist.package_format === 'deb'
          ? '.deb'
          : dist.package_format === 'msi'
            ? '.msi'
            : dist.package_format === 'exe'
              ? 'Setup .exe'
              : dist.package_format === 'dmg'
                ? '.dmg'
                : 'Portable';

  const archLabel = dist.arch === 'arm64' ? 'arm64' : dist.arch;
  const baseOs =
    dist.distro_name && dist.distro_name !== 'Unknown'
      ? dist.distro_name
      : dist.os === 'linux'
        ? 'GNU/Linux'
        : dist.os === 'windows'
          ? 'Windows'
          : dist.os === 'macos'
            ? 'macOS'
            : 'Desktop';

  return `${baseOs} (${archLabel}, ${formatLabel})`;
}

function formatPublishedDate(iso: string | null): string | null {
  if (!iso || typeof iso !== 'string') return null;
  const datePart = iso.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : null;
}

/**
 * Computes pure declarative ViewModel for `UpdateCheckDialog.svelte`.
 */
export function buildUpdateDialogViewModel(input: UpdateDialogViewInput): UpdateDialogViewModel {
  const installedTag = formatAppVersionTag(input.currentVersion);
  const latestFormatted = input.latestTag ? formatAppVersionTag(input.latestTag) : null;
  const hasNewer = isNewerVersion(input.currentVersion, input.latestTag);
  const isChecking = input.status === 'checking';
  const hasUpdate = input.status === 'available' || (hasNewer && input.status !== 'offline');

  const targetTagForAsset = latestFormatted ?? installedTag;
  const matchedAsset =
    input.distribution && input.assets.length > 0
      ? selectRecommendedAsset(input.assets, input.distribution, targetTagForAsset)
      : null;

  const fallbackPreferredName =
    input.distribution && hasUpdate
      ? (resolvePreferredArtifactNames(input.distribution, targetTagForAsset)[0] ?? null)
      : null;

  const recommendedAssetName = matchedAsset?.name ?? fallbackPreferredName;
  const recommendedPackageValue = matchedAsset
    ? matchedAsset.size_bytes > 0
      ? `${matchedAsset.name} (${formatByteSize(matchedAsset.size_bytes)})`
      : matchedAsset.name
    : recommendedAssetName;

  const specRows: UpdateSpecRow[] = [
    {
      id: 'installed',
      labelKey: 'update.installedVersionLabel',
      value: installedTag,
      tabular: true,
    },
    {
      id: 'latest',
      labelKey: 'update.latestVersionLabel',
      value: latestFormatted ?? installedTag,
      tabular: true,
    },
    {
      id: 'system',
      labelKey: 'update.detectedSystemLabel',
      value: formatDistributionSummary(input.distribution),
    },
  ];

  if (recommendedPackageValue) {
    specRows.push({
      id: 'package',
      labelKey: 'update.recommendedPackageLabel',
      value: recommendedPackageValue,
      tabular: true,
    });
  }

  const publishedDate = formatPublishedDate(input.publishedAt);
  if (publishedDate) {
    specRows.push({
      id: 'published',
      labelKey: 'update.publishedAtLabel',
      value: publishedDate,
      tabular: true,
    });
  }

  const installPhase = input.installPhase ?? 'idle';
  const isInstallActive =
    installPhase === 'starting' ||
    installPhase === 'downloading' ||
    installPhase === 'verifying' ||
    installPhase === 'installing';
  const showRestartButton = installPhase === 'ready_to_restart';
  const canInApp = canOfferInAppUpdate(input.capability);
  const showRetryUpdateButton =
    canInApp && hasUpdate && (installPhase === 'cancelled' || installPhase === 'error');
  const showInAppUpdateButton = canInApp && hasUpdate && installPhase === 'idle';

  const progress = buildUpdateProgressViewModel({
    phase: installPhase,
    downloadedBytes: input.downloadedBytes ?? 0,
    totalBytes: input.totalBytes ?? null,
    errorCode: input.installErrorCode ?? null,
    errorMessage: input.installErrorMessage ?? null,
    formatBytes: formatByteSize,
  });

  const capabilityNoteKey = resolveCapabilityNoteKey(input.capability, hasUpdate);

  let heroTitleKey = 'update.idleTitle';
  let heroSubtitleKey = 'update.idleSubtitle';
  let statusTone: UpdateDialogViewModel['statusTone'] = 'neutral';

  if (isChecking) {
    heroTitleKey = 'update.checkingTitle';
    heroSubtitleKey = 'update.checkingSubtitle';
    statusTone = 'primary';
  } else if (showRestartButton) {
    heroTitleKey = 'update.phaseReadyToRestart';
    heroSubtitleKey = 'update.safetyNote';
    statusTone = 'success';
  } else if (hasUpdate) {
    heroTitleKey = 'update.availableTitle';
    heroSubtitleKey = canInApp
      ? 'update.availableInAppSubtitle'
      : 'update.availableSubtitle';
    statusTone = 'primary';
  } else if (input.status === 'up-to-date') {
    heroTitleKey = 'update.upToDateTitle';
    heroSubtitleKey = 'update.upToDateSubtitle';
    statusTone = 'success';
  } else if (input.status === 'offline') {
    heroTitleKey = 'update.offlineTitle';
    heroSubtitleKey = 'update.offlineSubtitle';
    statusTone = 'warning';
  } else if (input.status === 'error') {
    heroTitleKey = 'update.errorTitle';
    heroSubtitleKey = 'update.errorSubtitle';
    statusTone = 'warning';
  }

  let feedback: UpdateDialogViewModel['feedback'] = null;
  if (input.isTypingBlocked) {
    feedback = { tone: 'error', messageKey: 'update.typingBlockedError' };
  } else if (input.launchState === 'error') {
    feedback = { tone: 'error', messageKey: 'update.launchError' };
  } else if (input.launchState === 'opened') {
    feedback = { tone: 'success', messageKey: 'update.openedStatus' };
  }

  return {
    status: input.status,
    isChecking,
    hasUpdate,
    isLaunching: input.launchState === 'opening',
    isInstallActive,
    showInAppUpdateButton,
    showRestartButton,
    showRetryUpdateButton,
    capabilityNoteKey,
    progress,
    heroTitleKey,
    heroSubtitleKey,
    heroVersionParam: latestFormatted ?? installedTag,
    statusTone,
    specRows,
    recommendedAssetName,
    autoCheckEnabled: input.autoCheckEnabled,
    canSkipVersion:
      hasUpdate && !input.isSkipped && !isInstallActive && !showRestartButton && Boolean(latestFormatted),
    feedback,
  };
}
