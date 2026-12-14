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
 * Pure Donate Module UI Contracts (Stage 2 of Donate UNIX Pipeline).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import type { DonateCopyState, DonateLaunchState } from '$core/donate';

export interface DonateGuideStep {
  readonly number: '1' | '2' | '3';
  readonly titleKey: string;
  readonly descriptionKey: string;
}

export type DonateFeedbackTone = 'success' | 'error';

export interface DonateFeedbackBanner {
  readonly tone: DonateFeedbackTone;
  readonly messageKey:
    | 'donate.openedStatus'
    | 'donate.launchError'
    | 'donate.copiedStatus'
    | 'donate.copyError';
}

export interface DonateDialogViewInput {
  readonly launchState: DonateLaunchState;
  readonly copyState: DonateCopyState;
  readonly qrZoomed: boolean;
}

export interface DonateHeroModel {
  readonly titleKey: 'donate.heroTitle';
  readonly subtitleKey: 'donate.heroSubtitle';
}

export interface DonateTrustFooterModel {
  readonly titleKey: 'donate.offlineTitle';
  readonly descriptionKey: 'donate.offlineDesc';
  readonly licenseLabel: string;
}

export interface DonateDialogViewModel {
  readonly isLaunching: boolean;
  readonly isCopied: boolean;
  readonly isQrZoomed: boolean;
  readonly primaryCtaKey: 'donate.openingBrowser' | 'donate.openTrakteerCta';
  readonly copyActionKey: 'donate.copied' | 'donate.copyLink';
  readonly zoomActionKey: 'donate.compactQr' | 'donate.zoomQr';
  readonly feedback: DonateFeedbackBanner | null;
  readonly qrSizeClass: string;
  readonly hero: DonateHeroModel;
  readonly steps: readonly DonateGuideStep[];
  readonly trustFooter: DonateTrustFooterModel;
}
