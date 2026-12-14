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
 * Isolated Global About Dialog Controller (Stage 3 of About Dialog UNIX Pipeline).
 * Manages sub-view drilldown, runtime distribution hydration, diagnostic clipboard copy,
 * and allowlisted external link launching with monotonic `lifecycleEpoch` protection.
 */

import { APP_VERSION } from '$core/app/app-version';
import { resolveAllowedExternalUrl } from '$core/external';
import { externalApi, updateApi } from '@/core/ipc/client';
import type { RuntimeDistributionDto } from '@/core/ipc/contracts';
import { playMenuCancel, playMenuClick, playMenuConfirm } from '#lib/shared/audio/menu-sfx.js';
import { buildAboutDiagnosticText } from '../logic/about-dialog-presenter.js';
import type {
  AboutCopyState,
  AboutLaunchState,
  AboutSubViewId,
} from '../types/about-ui.types.js';

const COPIED_RESET_MS = 2200;
const STATUS_RESET_MS = 3500;

async function writeTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = typeof document.execCommand === 'function' && document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

export function createAboutController() {
  let activeView = $state<AboutSubViewId>('overview');
  let copyState = $state<AboutCopyState>('idle');
  let launchState = $state<AboutLaunchState>('idle');
  let distribution = $state<RuntimeDistributionDto | null>(null);

  let copyResetTimer: ReturnType<typeof setTimeout> | null = null;
  let launchResetTimer: ReturnType<typeof setTimeout> | null = null;
  let distributionLoaded = false;
  let lifecycleEpoch = 0;
  let disposed = false;

  function clearTimers() {
    if (copyResetTimer !== null) {
      clearTimeout(copyResetTimer);
      copyResetTimer = null;
    }
    if (launchResetTimer !== null) {
      clearTimeout(launchResetTimer);
      launchResetTimer = null;
    }
  }

  async function ensureDistributionLoaded(): Promise<void> {
    if (disposed || distributionLoaded) return;
    distributionLoaded = true;
    const epoch = lifecycleEpoch;
    try {
      const info = await updateApi.getDistributionInfo();
      if (!disposed && epoch === lifecycleEpoch && info) {
        distribution = info;
      }
    } catch {
      // Keep graceful Desktop Native fallback
    }
  }

  function navigateTo(view: AboutSubViewId): void {
    if (disposed) return;
    playMenuClick();
    activeView = view;
  }

  function goBack(): void {
    if (disposed || activeView === 'overview') return;
    playMenuCancel();
    activeView = 'overview';
  }

  async function copyDiagnosticSummary(): Promise<boolean> {
    if (disposed) return false;
    const epoch = lifecycleEpoch;
    playMenuClick();
    const payload = buildAboutDiagnosticText(APP_VERSION, distribution);
    const ok = await writeTextToClipboard(payload);
    if (disposed || epoch !== lifecycleEpoch) return false;

    if (copyResetTimer !== null) {
      clearTimeout(copyResetTimer);
      copyResetTimer = null;
    }

    if (!ok) {
      copyState = 'error';
      copyResetTimer = setTimeout(() => {
        copyResetTimer = null;
        if (!disposed && epoch === lifecycleEpoch && copyState === 'error') {
          copyState = 'idle';
        }
      }, STATUS_RESET_MS);
      return false;
    }

    copyState = 'copied';
    copyResetTimer = setTimeout(() => {
      copyResetTimer = null;
      if (!disposed && epoch === lifecycleEpoch && copyState === 'copied') {
        copyState = 'idle';
      }
    }, COPIED_RESET_MS);
    return true;
  }

  async function openExternalLink(rawUrl: string): Promise<void> {
    if (disposed || launchState === 'opening') return;
    const safeUrl = resolveAllowedExternalUrl(rawUrl);
    if (!safeUrl) {
      launchState = 'error';
      return;
    }

    const epoch = lifecycleEpoch;
    playMenuConfirm();
    launchState = 'opening';
    if (launchResetTimer !== null) {
      clearTimeout(launchResetTimer);
      launchResetTimer = null;
    }

    try {
      await externalApi.openUrl(safeUrl);
      if (disposed || epoch !== lifecycleEpoch) return;
      launchState = 'opened';
      launchResetTimer = setTimeout(() => {
        launchResetTimer = null;
        if (!disposed && epoch === lifecycleEpoch && launchState === 'opened') {
          launchState = 'idle';
        }
      }, STATUS_RESET_MS);
    } catch {
      if (disposed || epoch !== lifecycleEpoch) return;
      launchState = 'error';
    }
  }

  function resetTransientState(): void {
    lifecycleEpoch += 1;
    clearTimers();
    activeView = 'overview';
    copyState = 'idle';
    launchState = 'idle';
  }

  function dispose(): void {
    lifecycleEpoch += 1;
    disposed = true;
    clearTimers();
  }

  return {
    get activeView() {
      return activeView;
    },
    get copyState() {
      return copyState;
    },
    get launchState() {
      return launchState;
    },
    get distribution() {
      return distribution;
    },
    ensureDistributionLoaded,
    navigateTo,
    goBack,
    copyDiagnosticSummary,
    openExternalLink,
    resetTransientState,
    dispose,
  };
}
