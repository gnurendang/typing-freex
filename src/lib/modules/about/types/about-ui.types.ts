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
 * Pure Global About Dialog UI Contracts (UNIX Rule of Separation).
 * Zero Svelte, DOM, store, or Tauri dependencies.
 */

import type {
  ChangelogSectionGroup,
  ChangelogSectionSource,
  CurrentChangelogPayload,
} from '$core/app/changelog-parser';
import type { AllowedExternalUrl } from '$core/external';
import type { RuntimeDistributionDto } from '@/core/ipc/contracts';

export type AboutSubViewId = 'overview' | 'whats-new' | 'details' | 'legal' | 'credits';

export type AboutCopyState = 'idle' | 'copied' | 'error';
export type AboutLaunchState = 'idle' | 'opening' | 'opened' | 'error';

export type AboutOverviewRowAction =
  | { readonly kind: 'subview'; readonly target: Exclude<AboutSubViewId, 'overview'> }
  | { readonly kind: 'external'; readonly url: AllowedExternalUrl };

export interface AboutOverviewRow {
  readonly id: string;
  readonly labelKey: string;
  readonly action: AboutOverviewRowAction;
}

export interface AboutOverviewGroup {
  readonly id: 'release' | 'links' | 'governance';
  readonly rows: readonly AboutOverviewRow[];
}

export interface AboutDetailRow {
  readonly id: string;
  readonly labelKey: string;
  readonly value?: string;
  readonly valueKey?: string;
  readonly valueParams?: Readonly<Record<string, string>>;
  readonly tabular?: boolean;
}

export interface AboutWhatsNewViewModel {
  readonly versionTag: string;
  readonly date: string | null;
  readonly source: ChangelogSectionSource;
  readonly statusLabelKey: string | null;
  readonly sourceNoteKey: string;
  readonly sourceNoteParams: Readonly<Record<string, string>>;
  readonly groups: readonly ChangelogSectionGroup[];
  readonly emptyMessageKey: string | null;
  readonly footerKey: 'aboutDialog.whatsNewFooter';
}

export interface AboutCreditView {
  readonly id: string;
  readonly name: string;
  readonly roleKey: string;
  readonly detailKey: string;
}

export interface AboutDialogViewInput {
  readonly activeView: AboutSubViewId;
  readonly currentVersion: string;
  readonly currentChangelog: CurrentChangelogPayload;
  readonly distribution: RuntimeDistributionDto | null;
  readonly copyState: AboutCopyState;
  readonly launchState: AboutLaunchState;
}

export interface AboutDialogViewModel {
  readonly activeView: AboutSubViewId;
  readonly isOverview: boolean;
  readonly subViewTitleKey: string | null;
  readonly brandName: 'Typing FreeX';
  readonly contributorsLabel: string;
  readonly versionTag: string;
  readonly versionPillText: string;
  readonly packageFormatLabel: string;
  readonly packageFormatKey: string;
  readonly isVersionCopied: boolean;
  readonly copyVersionTooltipKey: string;
  readonly copyVersionAriaParams: Readonly<Record<string, string>>;
  readonly groups: readonly AboutOverviewGroup[];
  readonly detailRows: readonly AboutDetailRow[];
  readonly whatsNew: AboutWhatsNewViewModel;
  readonly credits: readonly AboutCreditView[];
  readonly licenseCopyright: string;
  readonly feedback: {
    readonly tone: 'success' | 'error';
    readonly messageKey: string;
  } | null;
}
