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
 * Pure Headless Donate Modal Presenter (`donate-presenter.ts`).
 * Maps transient launch/copy/zoom states and verified 3-step Trakteer donation guidance
 * into declarative UI descriptors with zero Svelte, DOM, store, or Tauri dependencies.
 */

import {
  resolveDonateQrDimensionClass,
  type DonateLaunchState,
} from '$core/donate';

export interface DonateGuideStep {
  readonly number: '1' | '2' | '3';
  readonly titleKey: string;
  readonly descriptionKey: string;
}

export interface DonateDialogViewInput {
  readonly launchState: DonateLaunchState;
  readonly copied: boolean;
  readonly qrZoomed: boolean;
}

export type DonateStatusKind = 'opened' | 'error' | null;

export interface DonateDialogViewModel {
  readonly isLaunching: boolean;
  readonly primaryCtaKey: 'donate.openingBrowser' | 'donate.openTrakteerCta';
  readonly copyActionKey: 'donate.copied' | 'donate.copyLink';
  readonly zoomActionKey: 'donate.compactQr' | 'donate.zoomQr';
  readonly statusKind: DonateStatusKind;
  readonly qrSizeClass: string;
  readonly steps: readonly DonateGuideStep[];
}

export const DONATE_GUIDE_STEPS: readonly DonateGuideStep[] = [
  {
    number: '1',
    titleKey: 'donate.guideStep1Title',
    descriptionKey: 'donate.guideStep1Desc',
  },
  {
    number: '2',
    titleKey: 'donate.guideStep2Title',
    descriptionKey: 'donate.guideStep2Desc',
  },
  {
    number: '3',
    titleKey: 'donate.guideStep3Title',
    descriptionKey: 'donate.guideStep3Desc',
  },
] as const;

/**
 * Computes pure presentation descriptors for `DonateDialog` and its `$props()` child sections.
 */
export function buildDonateDialogViewModel(input: DonateDialogViewInput): DonateDialogViewModel {
  const isLaunching = input.launchState === 'opening';
  const statusKind: DonateStatusKind =
    input.launchState === 'opened' || input.launchState === 'error'
      ? input.launchState
      : null;

  return {
    isLaunching,
    primaryCtaKey: isLaunching ? 'donate.openingBrowser' : 'donate.openTrakteerCta',
    copyActionKey: input.copied ? 'donate.copied' : 'donate.copyLink',
    zoomActionKey: input.qrZoomed ? 'donate.compactQr' : 'donate.zoomQr',
    statusKind,
    qrSizeClass: resolveDonateQrDimensionClass(input.qrZoomed),
    steps: DONATE_GUIDE_STEPS,
  };
}
