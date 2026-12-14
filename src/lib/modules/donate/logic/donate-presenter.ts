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
 * Pure Headless Donate Modal Presenter (Stage 3 of Donate UNIX Pipeline).
 * Maps transient launch/copy/zoom states and verified 3-step Trakteer donation guidance
 * into declarative UI descriptors with zero Svelte, DOM, store, or Tauri dependencies.
 */

import {
  DONATE_LICENSE_LABEL,
  resolveDonateQrDimensionClass,
} from '$core/donate';
import type {
  DonateDialogViewInput,
  DonateDialogViewModel,
  DonateFeedbackBanner,
  DonateGuideStep,
  DonateHeroModel,
  DonateTrustFooterModel,
} from '../types/donate-ui.types.js';

export type {
  DonateDialogViewInput,
  DonateDialogViewModel,
  DonateFeedbackBanner,
  DonateFeedbackTone,
  DonateGuideStep,
  DonateHeroModel,
  DonateTrustFooterModel,
} from '../types/donate-ui.types.js';

export const DONATE_HERO_MODEL: DonateHeroModel = {
  titleKey: 'donate.heroTitle',
  subtitleKey: 'donate.heroSubtitle',
} as const;

export const DONATE_TRUST_FOOTER_MODEL: DonateTrustFooterModel = {
  titleKey: 'donate.offlineTitle',
  descriptionKey: 'donate.offlineDesc',
  licenseLabel: DONATE_LICENSE_LABEL,
} as const;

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

function resolveFeedbackBanner(input: DonateDialogViewInput): DonateFeedbackBanner | null {
  if (input.launchState === 'error') {
    return { tone: 'error', messageKey: 'donate.launchError' };
  }
  if (input.copyState === 'error') {
    return { tone: 'error', messageKey: 'donate.copyError' };
  }
  if (input.launchState === 'opened') {
    return { tone: 'success', messageKey: 'donate.openedStatus' };
  }
  if (input.copyState === 'copied') {
    return { tone: 'success', messageKey: 'donate.copiedStatus' };
  }
  return null;
}

/**
 * Computes pure presentation descriptors for `DonateDialog` and its `$props()` child sections.
 */
export function buildDonateDialogViewModel(input: DonateDialogViewInput): DonateDialogViewModel {
  const isLaunching = input.launchState === 'opening';
  const isCopied = input.copyState === 'copied';

  return {
    isLaunching,
    isCopied,
    isQrZoomed: input.qrZoomed,
    primaryCtaKey: isLaunching ? 'donate.openingBrowser' : 'donate.openTrakteerCta',
    copyActionKey: isCopied ? 'donate.copied' : 'donate.copyLink',
    zoomActionKey: input.qrZoomed ? 'donate.compactQr' : 'donate.zoomQr',
    feedback: resolveFeedbackBanner(input),
    qrSizeClass: resolveDonateQrDimensionClass(input.qrZoomed),
    hero: DONATE_HERO_MODEL,
    steps: DONATE_GUIDE_STEPS,
    trustFooter: DONATE_TRUST_FOOTER_MODEL,
  };
}
