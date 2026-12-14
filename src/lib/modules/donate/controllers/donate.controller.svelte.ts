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

import {
  DONATE_TRAKTEER_URL,
  resolveAllowedExternalUrl,
  type DonateCopyState,
  type DonateLaunchState,
} from '$core/donate';
import { externalApi } from '@/core/ipc/client';
import { playMenuClick, playMenuConfirm } from '#lib/shared/audio/menu-sfx.js';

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

/**
 * Isolated Donate / Support modal controller (Stage 4 of Donate UNIX Pipeline).
 * Uses a monotonic `lifecycleEpoch` so closing/reopening mid-flight never leaks stale async results.
 */
export function createDonateController() {
  let launchState = $state<DonateLaunchState>('idle');
  let copyState = $state<DonateCopyState>('idle');
  let qrZoomed = $state(false);
  let qrLoadFailed = $state(false);

  let copyResetTimer: ReturnType<typeof setTimeout> | null = null;
  let openResetTimer: ReturnType<typeof setTimeout> | null = null;
  let lifecycleEpoch = 0;
  let disposed = false;

  function clearTimers() {
    if (copyResetTimer !== null) {
      clearTimeout(copyResetTimer);
      copyResetTimer = null;
    }
    if (openResetTimer !== null) {
      clearTimeout(openResetTimer);
      openResetTimer = null;
    }
  }

  async function openTrakteer(): Promise<void> {
    if (disposed || launchState === 'opening') return;
    const safeUrl = resolveAllowedExternalUrl(DONATE_TRAKTEER_URL);
    if (!safeUrl) {
      launchState = 'error';
      return;
    }

    const epoch = lifecycleEpoch;
    playMenuConfirm();
    launchState = 'opening';
    if (openResetTimer !== null) {
      clearTimeout(openResetTimer);
      openResetTimer = null;
    }

    try {
      await externalApi.openUrl(safeUrl);
      if (disposed || epoch !== lifecycleEpoch) return;
      launchState = 'opened';
      openResetTimer = setTimeout(() => {
        openResetTimer = null;
        if (!disposed && epoch === lifecycleEpoch && launchState === 'opened') {
          launchState = 'idle';
        }
      }, STATUS_RESET_MS);
    } catch {
      if (disposed || epoch !== lifecycleEpoch) return;
      launchState = 'error';
    }
  }

  async function copyLink(): Promise<boolean> {
    if (disposed) return false;
    const safeUrl = resolveAllowedExternalUrl(DONATE_TRAKTEER_URL);
    if (!safeUrl) {
      copyState = 'error';
      return false;
    }

    const epoch = lifecycleEpoch;
    playMenuClick();
    const ok = await writeTextToClipboard(safeUrl);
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

  function toggleQrZoom(): void {
    if (disposed) return;
    playMenuClick();
    qrZoomed = !qrZoomed;
  }

  function markQrLoadFailed(): void {
    if (disposed) return;
    qrLoadFailed = true;
  }

  function resetTransientState(): void {
    lifecycleEpoch += 1;
    clearTimers();
    launchState = 'idle';
    copyState = 'idle';
    qrZoomed = false;
    qrLoadFailed = false;
  }

  function dispose(): void {
    lifecycleEpoch += 1;
    disposed = true;
    clearTimers();
  }

  return {
    get launchState() {
      return launchState;
    },
    get copyState() {
      return copyState;
    },
    get copied() {
      return copyState === 'copied';
    },
    get qrZoomed() {
      return qrZoomed;
    },
    get qrLoadFailed() {
      return qrLoadFailed;
    },
    openTrakteer,
    copyLink,
    toggleQrZoom,
    markQrLoadFailed,
    resetTransientState,
    dispose,
  };
}
