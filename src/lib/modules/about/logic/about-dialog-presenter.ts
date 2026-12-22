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
 * Pure Headless Global About Dialog Presenter (Stage 3 of About Dialog UNIX Pipeline).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import {
  ABOUT_CONTRIBUTORS_LABEL,
  ABOUT_CREDITS_STACK,
  ABOUT_DIALOG_ARCHITECTURE_STACK,
  ABOUT_LICENSE_COPYRIGHT,
} from '$core/app/about-info';
import { formatAppVersionTag, normalizeAppVersion } from '$core/app/app-version';
import { GITHUB_RELEASES_URL, OFFICIAL_DOWNLOAD_URL } from '$core/external';
import type { RuntimeDistributionDto } from '@/core/ipc/contracts';
import type {
  AboutDetailRow,
  AboutDialogViewInput,
  AboutDialogViewModel,
  AboutOverviewGroup,
  AboutSubViewId,
} from '../types/about-ui.types.js';
import { buildAboutWhatsNewViewModel } from './about-whats-new-presenter.js';

export type {
  AboutCopyState,
  AboutCreditView,
  AboutDetailRow,
  AboutDialogViewInput,
  AboutDialogViewModel,
  AboutLaunchState,
  AboutOverviewGroup,
  AboutOverviewRow,
  AboutSubViewId,
  AboutWhatsNewViewModel,
} from '../types/about-ui.types.js';

const SUB_VIEW_TITLE_KEYS: Record<Exclude<AboutSubViewId, 'overview'>, string> = {
  'whats-new': 'aboutDialog.whatsNew',
  details: 'aboutDialog.details',
  legal: 'aboutDialog.legal',
  credits: 'aboutDialog.credits',
};

export const ABOUT_OVERVIEW_GROUPS: readonly AboutOverviewGroup[] = [
  {
    id: 'release',
    rows: [
      {
        id: 'whats-new',
        labelKey: 'aboutDialog.whatsNew',
        action: { kind: 'subview', target: 'whats-new' },
      },
      {
        id: 'details',
        labelKey: 'aboutDialog.details',
        action: { kind: 'subview', target: 'details' },
      },
    ],
  },
  {
    id: 'links',
    rows: [
      {
        id: 'official-website',
        labelKey: 'aboutDialog.officialWebsite',
        action: { kind: 'external', url: OFFICIAL_DOWNLOAD_URL },
      },
      {
        id: 'github-releases',
        labelKey: 'aboutDialog.githubReleases',
        action: { kind: 'external', url: GITHUB_RELEASES_URL },
      },
    ],
  },
  {
    id: 'governance',
    rows: [
      {
        id: 'legal',
        labelKey: 'aboutDialog.legal',
        action: { kind: 'subview', target: 'legal' },
      },
      {
        id: 'credits',
        labelKey: 'aboutDialog.credits',
        action: { kind: 'subview', target: 'credits' },
      },
    ],
  },
] as const;

/**
 * Resolves a concise English package format label for plain-text diagnostics.
 */
export function resolveAboutPackageLabel(dist: RuntimeDistributionDto | null): string {
  if (!dist) return 'Desktop Native';
  switch (dist.package_format) {
    case 'flatpak':
      return 'Flatpak';
    case 'appimage':
      return 'AppImage';
    case 'deb':
      return '.deb Package';
    case 'exe':
      return 'Windows Installer';
    case 'msi':
      return 'Windows MSI';
    case 'dmg':
      return 'macOS App';
    default:
      return 'Desktop Native';
  }
}

/**
 * Resolves a localized i18n key for the UI package format display label.
 */
export function resolveAboutPackageLabelKey(dist: RuntimeDistributionDto | null): string {
  if (!dist) return 'aboutDialog.detailPackageDesktopNative';
  switch (dist.package_format) {
    case 'flatpak':
      return 'aboutDialog.detailPackageFlatpak';
    case 'appimage':
      return 'aboutDialog.detailPackageAppImage';
    case 'deb':
      return 'aboutDialog.detailPackageDeb';
    case 'exe':
      return 'aboutDialog.detailPackageWindowsInstaller';
    case 'msi':
      return 'aboutDialog.detailPackageWindowsMsi';
    case 'dmg':
      return 'aboutDialog.detailPackageMacos';
    default:
      return 'aboutDialog.detailPackageDesktopNative';
  }
}

/**
 * Formats a clean system summary line without guessing unverified fields.
 */
export function formatAboutSystemSummary(dist: RuntimeDistributionDto | null): string {
  if (!dist) return 'Desktop Native';
  const osName =
    dist.distro_name && dist.distro_name !== 'Unknown'
      ? dist.distro_name
      : dist.os === 'linux'
        ? 'GNU/Linux'
        : dist.os === 'windows'
          ? 'Windows'
          : dist.os === 'macos'
            ? 'macOS'
            : 'Desktop';
  return `${osName} (${dist.arch})`;
}

/**
 * Builds the plain-text diagnostic summary copied when clicking the version pill.
 * Kept in canonical ASCII/English so users can paste it directly into issue reports.
 */
export function buildAboutDiagnosticText(
  rawVersion: string,
  dist: RuntimeDistributionDto | null,
): string {
  const versionTag = formatAppVersionTag(rawVersion);
  const pkg = resolveAboutPackageLabel(dist);
  const sys = formatAboutSystemSummary(dist);
  return `Typing FreeX ${versionTag} (${pkg} · ${sys})`;
}

/**
 * Projects pure ViewModel data for `AboutDialog.svelte` and its `$props()` child views.
 */
export function buildAboutDialogViewModel(input: AboutDialogViewInput): AboutDialogViewModel {
  const cleanVersion = normalizeAppVersion(input.currentVersion);
  const versionTag = formatAppVersionTag(cleanVersion);
  const packageFormatLabel = resolveAboutPackageLabel(input.distribution);
  const packageFormatKey = resolveAboutPackageLabelKey(input.distribution);
  const diagnosticSummary = buildAboutDiagnosticText(cleanVersion, input.distribution);

  const systemRow: AboutDetailRow = input.distribution
    ? {
        id: 'system',
        labelKey: 'aboutDialog.detailSystemLabel',
        value: formatAboutSystemSummary(input.distribution),
      }
    : {
        id: 'system',
        labelKey: 'aboutDialog.detailSystemLabel',
        valueKey: 'aboutDialog.detailPackageDesktopNative',
      };

  const detailRows: AboutDetailRow[] = [
    {
      id: 'version',
      labelKey: 'settings.aboutVersionLabel',
      value: versionTag,
      tabular: true,
    },
    {
      id: 'package',
      labelKey: 'aboutDialog.detailPackageLabel',
      valueKey: packageFormatKey,
    },
    systemRow,
    {
      id: 'architecture',
      labelKey: 'settings.aboutArchitectureTitle',
      value: ABOUT_DIALOG_ARCHITECTURE_STACK,
    },
    {
      id: 'privacy',
      labelKey: 'settings.aboutRuntimeLabel',
      valueKey: 'aboutDialog.detailPrivacyValue',
    },
    {
      id: 'license',
      labelKey: 'settings.aboutLicenseTitle',
      value: 'AGPL-3.0-only',
    },
  ];

  let feedback: AboutDialogViewModel['feedback'] = null;
  if (input.launchState === 'error') {
    feedback = { tone: 'error', messageKey: 'aboutDialog.launchError' };
  } else if (input.copyState === 'error') {
    feedback = { tone: 'error', messageKey: 'aboutDialog.copyError' };
  } else if (input.launchState === 'opened') {
    feedback = { tone: 'success', messageKey: 'aboutDialog.openedStatus' };
  } else if (input.copyState === 'copied') {
    feedback = { tone: 'success', messageKey: 'aboutDialog.copiedStatus' };
  }

  return {
    activeView: input.activeView,
    isOverview: input.activeView === 'overview',
    subViewTitleKey:
      input.activeView === 'overview' ? null : SUB_VIEW_TITLE_KEYS[input.activeView],
    brandName: 'Typing FreeX',
    contributorsLabel: ABOUT_CONTRIBUTORS_LABEL,
    versionTag,
    versionPillText: `${versionTag} (${packageFormatLabel})`,
    packageFormatLabel,
    packageFormatKey,
    isVersionCopied: input.copyState === 'copied',
    copyVersionTooltipKey: 'aboutDialog.copyVersionTooltip',
    copyVersionAriaParams: { summary: diagnosticSummary },
    groups: ABOUT_OVERVIEW_GROUPS,
    detailRows,
    whatsNew: buildAboutWhatsNewViewModel(cleanVersion, input.currentChangelog),
    credits: ABOUT_CREDITS_STACK,
    licenseCopyright: ABOUT_LICENSE_COPYRIGHT,
    feedback,
  };
}
