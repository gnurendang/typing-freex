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
 * Event-Driven, Data-Saving Update Controller (Stage 4c of Update UNIX Pipeline).
 * Zero polling timers: triggers only on idle boot, browser `'online'` connectivity event,
 * or explicit user click from the Header Menu.
 */

import { APP_VERSION } from '$core/app/app-version';
import {
  OFFICIAL_DOWNLOAD_URL,
  resolveAllowedExternalUrl,
} from '$core/external';
import { externalApi, settingsApi, updateApi } from '@/core/ipc/client';
import type { ReleaseAssetDto, RuntimeDistributionDto } from '@/core/ipc/contracts';
import {
  ALL_UPDATE_SETTING_KEYS,
  UPDATE_SETTING_KEYS,
  isNewerVersion,
  isUpdateAvailable,
  normalizeSemver,
  parseCachedReleaseJson,
  serializeCachedReleaseJson,
  shouldTriggerAutoCheck,
} from '$core/update';
import { playMenuClick, playMenuConfirm } from '#lib/shared/audio/menu-sfx.js';
import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
import type { UpdateLaunchState, UpdateUiStatus } from '../types/update-ui.types.js';

const IDLE_DEFER_FALLBACK_MS = 1800;
const STATUS_RESET_MS = 3500;

class UpdateController {
  status = $state<UpdateUiStatus>('idle');
  latestTag = $state<string | null>(null);
  publishedAt = $state<string | null>(null);
  assets = $state<readonly ReleaseAssetDto[]>([]);
  distribution = $state<RuntimeDistributionDto | null>(null);
  autoCheckEnabled = $state<boolean>(true);
  skippedVersion = $state<string | null>(null);
  lastCheckedAtMs = $state<number>(0);
  etag = $state<string | null>(null);
  errorMessage = $state<string | null>(null);
  launchState = $state<UpdateLaunchState>('idle');

  readonly hasAvailableUpdate = $derived(
    isUpdateAvailable(APP_VERSION, this.latestTag, this.skippedVersion),
  );

  private initialized = false;
  private disposed = false;
  private lifecycleEpoch = 0;
  private inFlightCheck: Promise<void> | null = null;
  private launchResetTimer: ReturnType<typeof setTimeout> | null = null;
  private idleHandle: number | null = null;
  private idleUsingRafFallback = false;
  private pendingCheckAfterTyping = false;
  private onlineListenerAttached = false;

  private readonly handleOnline = () => {
    if (this.disposed) return;
    if (typingActivity.isTyping) {
      this.pendingCheckAfterTyping = true;
      return;
    }
    this.scheduleIdleAutoCheck();
  };

  private readonly handleOffline = () => {
    if (this.disposed) return;
    if (this.status === 'idle') {
      this.status = 'offline';
    }
  };

  /**
   * Loads persisted global update state & OS distribution info and registers
   * event-driven connectivity listeners without blocking initial boot paint.
   */
  init(): () => void {
    this.disposed = false;
    if (!this.initialized) {
      this.initialized = true;
      void this.hydrateAndMaybeAutoCheck();
    }

    if (typeof window !== 'undefined' && !this.onlineListenerAttached) {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
      this.onlineListenerAttached = true;
    }

    return () => {
      this.dispose();
    };
  }

  /**
   * Notifies controller when typing finishes so a deferred `'online'` auto-check
   * can proceed safely without interfering with active keystrokes.
   */
  flushDeferredCheckIfIdle(): void {
    if (this.disposed || !this.pendingCheckAfterTyping || typingActivity.isTyping) return;
    this.pendingCheckAfterTyping = false;
    this.scheduleIdleAutoCheck();
  }

  private async hydrateAndMaybeAutoCheck(): Promise<void> {
    const epoch = this.lifecycleEpoch;
    try {
      const [settingsMap, distInfo] = await Promise.all([
        settingsApi.get([...ALL_UPDATE_SETTING_KEYS]).catch(() => ({}) as Record<string, string>),
        updateApi.getDistributionInfo().catch(() => null),
      ]);
      if (this.disposed || epoch !== this.lifecycleEpoch) return;

      if (distInfo) {
        this.distribution = distInfo;
      }

      const rawAuto = settingsMap[UPDATE_SETTING_KEYS.autoCheck];
      this.autoCheckEnabled = rawAuto !== 'false';

      const rawEtag = settingsMap[UPDATE_SETTING_KEYS.etag];
      this.etag = rawEtag && rawEtag.trim().length > 0 ? rawEtag.trim() : null;

      const rawLast = settingsMap[UPDATE_SETTING_KEYS.lastCheckedAt];
      const parsedLast = rawLast ? Number.parseInt(rawLast, 10) : 0;
      this.lastCheckedAtMs = Number.isFinite(parsedLast) && parsedLast > 0 ? parsedLast : 0;

      const rawSkip = settingsMap[UPDATE_SETTING_KEYS.skippedVersion];
      this.skippedVersion = rawSkip && rawSkip.trim().length > 0 ? rawSkip.trim() : null;

      const cached = parseCachedReleaseJson(settingsMap[UPDATE_SETTING_KEYS.cachedReleaseJson]);
      if (cached) {
        this.latestTag = cached.tagName;
        this.publishedAt = cached.publishedAt;
        this.assets = cached.assets;
        this.status = isNewerVersion(APP_VERSION, cached.tagName) ? 'available' : 'up-to-date';
      }

      this.scheduleIdleAutoCheck();
    } catch {
      // Keep safe defaults in offline/test mode
    }
  }

  private scheduleIdleAutoCheck(): void {
    if (this.disposed || typeof window === 'undefined') return;
    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    if (
      !shouldTriggerAutoCheck({
        autoCheckEnabled: this.autoCheckEnabled,
        isOnline,
        isTyping: Boolean(typingActivity.isTyping),
        isChecking: this.inFlightCheck !== null,
        lastCheckedAtMs: this.lastCheckedAtMs,
        nowMs: Date.now(),
      })
    ) {
      return;
    }

    this.cancelScheduledIdle();

    const runCheck = () => {
      this.idleHandle = null;
      if (this.disposed) return;
      if (typingActivity.isTyping) {
        this.pendingCheckAfterTyping = true;
        return;
      }
      void this.checkNow({ manual: false });
    };

    const winWithIdle = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof winWithIdle.requestIdleCallback === 'function') {
      this.idleUsingRafFallback = false;
      this.idleHandle = winWithIdle.requestIdleCallback(runCheck, { timeout: IDLE_DEFER_FALLBACK_MS });
    } else {
      this.idleUsingRafFallback = true;
      this.idleHandle = window.setTimeout(runCheck, IDLE_DEFER_FALLBACK_MS);
    }
  }

  private cancelScheduledIdle(): void {
    if (this.idleHandle === null || typeof window === 'undefined') return;
    const winWithIdle = window as unknown as {
      cancelIdleCallback?: (id: number) => void;
    };
    if (!this.idleUsingRafFallback && typeof winWithIdle.cancelIdleCallback === 'function') {
      winWithIdle.cancelIdleCallback(this.idleHandle);
    } else {
      window.clearTimeout(this.idleHandle);
    }
    this.idleHandle = null;
  }

  /**
   * Performs a singleflight, ETag-conditional release check.
   */
  async checkNow(options: { manual: boolean }): Promise<void> {
    if (this.disposed) return;
    if (this.inFlightCheck) {
      return this.inFlightCheck;
    }

    const isOnline = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    if (!options.manual) {
      const allowed = shouldTriggerAutoCheck({
        autoCheckEnabled: this.autoCheckEnabled,
        isOnline,
        isTyping: Boolean(typingActivity.isTyping),
        isChecking: false,
        lastCheckedAtMs: this.lastCheckedAtMs,
        nowMs: Date.now(),
      });
      if (!allowed) return;
    } else {
      playMenuClick();
      if (!isOnline) {
        this.status = 'offline';
        this.errorMessage = null;
        return;
      }
    }

    const epoch = this.lifecycleEpoch;
    const prevStatus = this.status;
    if (options.manual || this.status === 'idle') {
      this.status = 'checking';
    }
    this.errorMessage = null;

    const task = (async () => {
      try {
        const [distInfo, response] = await Promise.all([
          this.distribution ? Promise.resolve(this.distribution) : updateApi.getDistributionInfo().catch(() => null),
          updateApi.checkLatest(this.etag),
        ]);

        if (this.disposed || epoch !== this.lifecycleEpoch) return;
        if (distInfo) {
          this.distribution = distInfo;
        }

        const nowMs = Date.now();
        if (response.status === 'not_modified') {
          this.lastCheckedAtMs = nowMs;
          if (response.etag) {
            this.etag = response.etag;
          }
          this.status = isNewerVersion(APP_VERSION, this.latestTag) ? 'available' : 'up-to-date';
          await this.persistEntries({
            [UPDATE_SETTING_KEYS.lastCheckedAt]: String(nowMs),
            ...(this.etag ? { [UPDATE_SETTING_KEYS.etag]: this.etag } : {}),
          });
          return;
        }

        if (response.status === 'ok' && response.tag_name) {
          this.lastCheckedAtMs = nowMs;
          this.latestTag = response.tag_name;
          this.publishedAt = response.published_at;
          this.assets = response.assets;
          if (response.etag) {
            this.etag = response.etag;
          }
          this.status = isNewerVersion(APP_VERSION, response.tag_name) ? 'available' : 'up-to-date';

          const serialized = serializeCachedReleaseJson({
            tagName: response.tag_name,
            publishedAt: response.published_at,
            assets: response.assets,
          });

          await this.persistEntries({
            [UPDATE_SETTING_KEYS.lastCheckedAt]: String(nowMs),
            [UPDATE_SETTING_KEYS.cachedReleaseJson]: serialized,
            ...(this.etag ? { [UPDATE_SETTING_KEYS.etag]: this.etag } : {}),
          });
          return;
        }

        if (response.status === 'offline') {
          if (options.manual || prevStatus === 'idle') {
            this.status = 'offline';
          } else {
            this.status = prevStatus;
          }
          this.errorMessage = response.error_message ?? null;
          return;
        }

        if (options.manual) {
          this.status = 'error';
          this.errorMessage = response.error_message ?? null;
        } else {
          this.status = prevStatus;
        }
      } catch (err) {
        if (this.disposed || epoch !== this.lifecycleEpoch) return;
        if (options.manual) {
          this.status = 'error';
          this.errorMessage = err instanceof Error ? err.message : String(err);
        } else {
          this.status = prevStatus;
        }
      } finally {
        this.inFlightCheck = null;
      }
    })();

    this.inFlightCheck = task;
    return task;
  }

  async setAutoCheckEnabled(enabled: boolean): Promise<void> {
    if (this.disposed) return;
    playMenuClick();
    this.autoCheckEnabled = enabled;
    await this.persistEntries({
      [UPDATE_SETTING_KEYS.autoCheck]: enabled ? 'true' : 'false',
    });
    if (enabled) {
      this.scheduleIdleAutoCheck();
    }
  }

  async skipAvailableVersion(): Promise<void> {
    if (this.disposed || !this.latestTag) return;
    playMenuClick();
    const normalized = normalizeSemver(this.latestTag);
    this.skippedVersion = normalized;
    await this.persistEntries({
      [UPDATE_SETTING_KEYS.skippedVersion]: normalized,
    });
  }

  async openOfficialDownload(): Promise<void> {
    await this.openAllowlistedExternalUrl(OFFICIAL_DOWNLOAD_URL);
  }

  resetTransientDialogState(): void {
    if (this.launchResetTimer !== null) {
      clearTimeout(this.launchResetTimer);
      this.launchResetTimer = null;
    }
    this.launchState = 'idle';
  }

  private async openAllowlistedExternalUrl(rawUrl: string): Promise<void> {
    if (this.disposed || this.launchState === 'opening') return;
    const safeUrl = resolveAllowedExternalUrl(rawUrl);
    if (!safeUrl) {
      this.launchState = 'error';
      return;
    }

    const epoch = this.lifecycleEpoch;
    playMenuConfirm();
    this.launchState = 'opening';
    if (this.launchResetTimer !== null) {
      clearTimeout(this.launchResetTimer);
      this.launchResetTimer = null;
    }

    try {
      await externalApi.openUrl(safeUrl);
      if (this.disposed || epoch !== this.lifecycleEpoch) return;
      this.launchState = 'opened';
      this.launchResetTimer = setTimeout(() => {
        this.launchResetTimer = null;
        if (!this.disposed && epoch === this.lifecycleEpoch && this.launchState === 'opened') {
          this.launchState = 'idle';
        }
      }, STATUS_RESET_MS);
    } catch {
      if (this.disposed || epoch !== this.lifecycleEpoch) return;
      this.launchState = 'error';
    }
  }

  private async persistEntries(entries: Record<string, string>): Promise<void> {
    try {
      await settingsApi.set(entries);
    } catch {
      // Ignore storage persistence errors when offline/headless
    }
  }

  dispose(): void {
    this.disposed = true;
    this.lifecycleEpoch += 1;
    this.cancelScheduledIdle();
    if (this.launchResetTimer !== null) {
      clearTimeout(this.launchResetTimer);
      this.launchResetTimer = null;
    }
    if (typeof window !== 'undefined' && this.onlineListenerAttached) {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
      this.onlineListenerAttached = false;
    }
  }
}

export const updateController = new UpdateController();
