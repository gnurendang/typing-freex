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
 * Pure Update Module UI Contracts (Stage 4a of Update UNIX Pipeline).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import type {
  InAppUpdateCapabilityDto,
  ReleaseAssetDto,
  RuntimeDistributionDto,
  UpdateErrorCode,
  UpdateInstallPhase,
} from '@/core/ipc/contracts';

export type UpdateUiStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'offline'
  | 'error';

export type UpdateLaunchState = 'idle' | 'opening' | 'opened' | 'error';

export interface UpdateDialogViewInput {
  readonly status: UpdateUiStatus;
  readonly currentVersion: string;
  readonly latestTag: string | null;
  readonly publishedAt: string | null;
  readonly distribution: RuntimeDistributionDto | null;
  readonly assets: readonly ReleaseAssetDto[];
  readonly autoCheckEnabled: boolean;
  readonly isSkipped: boolean;
  readonly lastCheckedAtMs: number;
  readonly launchState: UpdateLaunchState;
  readonly errorMessage: string | null;
  readonly capability?: InAppUpdateCapabilityDto | null;
  readonly installPhase?: UpdateInstallPhase;
  readonly downloadedBytes?: number;
  readonly totalBytes?: number | null;
  readonly installErrorCode?: UpdateErrorCode | string | null;
  readonly installErrorMessage?: string | null;
  readonly isTypingBlocked?: boolean;
}

export interface UpdateSpecRow {
  readonly id: 'installed' | 'latest' | 'system' | 'package' | 'published';
  readonly labelKey: string;
  readonly value: string;
  readonly tabular?: boolean;
}

export interface UpdateProgressViewModel {
  readonly visible: boolean;
  readonly phase: UpdateInstallPhase;
  readonly statusLabelKey: string;
  readonly statusTone: 'primary' | 'success' | 'neutral' | 'error';
  readonly percent: number | null;
  readonly percentText: string | null;
  readonly scaleX: number;
  readonly isIndeterminate: boolean;
  readonly sizeText: string | null;
  readonly canCancel: boolean;
  readonly errorMessageKey: string | null;
  readonly errorDetail: string | null;
}

export interface UpdateDialogViewModel {
  readonly status: UpdateUiStatus;
  readonly isChecking: boolean;
  readonly hasUpdate: boolean;
  readonly isLaunching: boolean;
  readonly isInstallActive: boolean;
  readonly showInAppUpdateButton: boolean;
  readonly showRestartButton: boolean;
  readonly showRetryUpdateButton: boolean;
  readonly capabilityNoteKey: string | null;
  readonly progress: UpdateProgressViewModel;
  readonly heroTitleKey: string;
  readonly heroSubtitleKey: string;
  readonly heroVersionParam: string;
  readonly statusTone: 'primary' | 'success' | 'neutral' | 'warning';
  readonly specRows: readonly UpdateSpecRow[];
  readonly recommendedAssetName: string | null;
  readonly autoCheckEnabled: boolean;
  readonly canSkipVersion: boolean;
  readonly feedback: {
    readonly tone: 'success' | 'error';
    readonly messageKey: string;
  } | null;
}
