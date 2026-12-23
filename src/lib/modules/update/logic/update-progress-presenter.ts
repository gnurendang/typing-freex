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
 * Pure In-App Update Progress Presenter (Stage 4b-i of Update UNIX Pipeline).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import { computeProgressPercent } from '$core/update';
import type {
  InAppUpdateCapabilityDto,
  UpdateErrorCode,
  UpdateInstallPhase,
} from '@/core/ipc/contracts';
import type { UpdateProgressViewModel } from '../types/update-ui.types.js';

export interface BuildUpdateProgressInput {
  readonly phase: UpdateInstallPhase;
  readonly downloadedBytes: number;
  readonly totalBytes: number | null;
  readonly errorCode: UpdateErrorCode | string | null;
  readonly errorMessage: string | null;
  readonly formatBytes: (bytes: number) => string;
}

/**
 * Maps backend stable updater error codes to localized EN/ID copy keys.
 */
export function mapUpdateErrorCodeToKey(code: UpdateErrorCode | string | null | undefined): string {
  switch (code) {
    case 'network_error':
      return 'update.errNetwork';
    case 'signature_invalid':
      return 'update.errSignatureInvalid';
    case 'version_mismatch':
      return 'update.errVersionMismatch';
    case 'target_not_found':
      return 'update.errTargetNotFound';
    case 'disk_full':
      return 'update.errDiskFull';
    case 'permission_denied':
      return 'update.errPermissionDenied';
    case 'user_cancelled':
      return 'update.phaseCancelled';
    default:
      return 'update.errInstallFailed';
  }
}

/**
 * Maps runtime capability DTO to a single concise, honest explanatory note key (or null).
 */
export function resolveCapabilityNoteKey(
  capability: InAppUpdateCapabilityDto | null | undefined,
  hasUpdate: boolean,
): string | null {
  if (!capability) return null;
  if (capability.supported) {
    if (!hasUpdate) return null;
    if (capability.reuses_webview2) return 'update.windowsWebview2ReuseNote';
    if (capability.requires_admin_prompt) return 'update.linuxDebAdminNote';
    return null;
  }

  switch (capability.reason) {
    case 'managed_by_flatpak':
      return 'update.flatpakManagedNote';
    case 'macos_adhoc_unsigned':
      return 'update.macosManualNote';
    case 'missing_polkit_or_dpkg':
      return 'update.linuxPolkitMissingNote';
    case 'appimage_not_writable':
      return 'update.appImageReadOnlyNote';
    default:
      return null;
  }
}

/**
 * Builds pure declarative progress bar state with real byte counts and clamped percentage.
 * Never fabricates progress percentages when total size is unavailable.
 */
export function buildUpdateProgressViewModel(
  input: BuildUpdateProgressInput,
): UpdateProgressViewModel {
  const { phase, downloadedBytes, totalBytes, errorCode, errorMessage, formatBytes } = input;
  const safeDownloaded = Number.isFinite(downloadedBytes) && downloadedBytes > 0 ? downloadedBytes : 0;
  const safeTotal =
    typeof totalBytes === 'number' && Number.isFinite(totalBytes) && totalBytes > 0
      ? totalBytes
      : null;

  if (phase === 'idle') {
    return {
      visible: false,
      phase,
      statusLabelKey: 'update.phaseStarting',
      statusTone: 'neutral',
      percent: null,
      percentText: null,
      scaleX: 0,
      isIndeterminate: false,
      sizeText: null,
      canCancel: false,
      errorMessageKey: null,
      errorDetail: null,
    };
  }

  const computedPercent =
    phase === 'verifying' || phase === 'installing' || phase === 'ready_to_restart'
      ? 100
      : computeProgressPercent(safeDownloaded, safeTotal);

  const isIndeterminate =
    phase === 'starting' || (phase === 'downloading' && computedPercent === null);

  let sizeText: string | null = null;
  if (safeDownloaded > 0 || safeTotal !== null) {
    const dlLabel = formatBytes(safeDownloaded) || '0 B';
    if (safeTotal !== null) {
      const totalLabel = formatBytes(safeTotal);
      sizeText = totalLabel ? `${dlLabel} / ${totalLabel}` : dlLabel;
    } else if (safeDownloaded > 0) {
      sizeText = dlLabel;
    }
  }

  let statusLabelKey = 'update.phaseStarting';
  let statusTone: UpdateProgressViewModel['statusTone'] = 'primary';

  switch (phase) {
    case 'starting':
      statusLabelKey = 'update.phaseStarting';
      break;
    case 'downloading':
      statusLabelKey = 'update.phaseDownloading';
      break;
    case 'verifying':
      statusLabelKey = 'update.phaseVerifying';
      break;
    case 'installing':
      statusLabelKey = 'update.phaseInstalling';
      break;
    case 'ready_to_restart':
      statusLabelKey = 'update.phaseReadyToRestart';
      statusTone = 'success';
      break;
    case 'cancelled':
      statusLabelKey = 'update.phaseCancelled';
      statusTone = 'neutral';
      break;
    case 'error':
      statusLabelKey = mapUpdateErrorCodeToKey(errorCode);
      statusTone = 'error';
      break;
  }

  const errorMessageKey = phase === 'error' ? mapUpdateErrorCodeToKey(errorCode) : null;
  const trimmedDetail =
    phase === 'error' && typeof errorMessage === 'string' && errorMessage.trim().length > 0
      ? errorMessage.trim().slice(0, 180)
      : null;

  return {
    visible: true,
    phase,
    statusLabelKey,
    statusTone,
    percent: computedPercent,
    percentText: computedPercent !== null ? `${computedPercent}%` : null,
    scaleX: computedPercent !== null ? computedPercent / 100 : 0,
    isIndeterminate,
    sizeText,
    canCancel: phase === 'starting' || phase === 'downloading',
    errorMessageKey,
    errorDetail: trimmedDetail,
  };
}
