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
 * Pure Update Version Comparison, OS/Distro/Format Artifact Matching,
 * & Event-Driven Auto-Check Gate Policy (Stage 1 of Update UNIX Pipeline).
 * Zero Svelte, DOM, or Tauri runtime dependencies.
 */

import type { ReleaseAssetDto, RuntimeDistributionDto } from '../ipc/contracts';
import { UPDATE_CHECK_COOLDOWN_MS } from './update-config';

export interface ParsedSemver {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly (number | string)[];
}

export interface CachedReleaseSnapshot {
  readonly tagName: string;
  readonly publishedAt: string | null;
  readonly assets: readonly ReleaseAssetDto[];
}

export interface AutoCheckGateInput {
  readonly autoCheckEnabled: boolean;
  readonly isOnline: boolean;
  readonly isTyping: boolean;
  readonly isChecking: boolean;
  readonly lastCheckedAtMs: number;
  readonly nowMs: number;
  readonly cooldownMs?: number;
}

const DEBIAN_FAMILY_IDS = new Set([
  'debian',
  'ubuntu',
  'linuxmint',
  'pop',
  'elementary',
  'zorin',
  'kali',
  'neon',
  'mx',
  'antix',
  'raspbian',
]);

/**
 * Strips leading `v`, whitespace, and build metadata (`+...`) into a clean version string.
 */
export function normalizeSemver(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '0.0.0';
  const cleaned = raw.trim().replace(/^v+/i, '').split('+')[0]?.trim() ?? '';
  return cleaned.length > 0 ? cleaned : '0.0.0';
}

/**
 * Parses a semantic version string into numeric core + prerelease identifiers.
 * Returns `null` when core `MAJOR.MINOR.PATCH` is malformed.
 */
export function parseSemver(raw: string | null | undefined): ParsedSemver | null {
  const normalized = normalizeSemver(raw);
  const dashIdx = normalized.indexOf('-');
  const corePart = dashIdx >= 0 ? normalized.slice(0, dashIdx) : normalized;
  const prePart = dashIdx >= 0 ? normalized.slice(dashIdx + 1) : '';

  const coreSegments = corePart.split('.');
  if (coreSegments.length !== 3) return null;

  const nums = coreSegments.map((seg) => {
    if (!/^\d+$/.test(seg)) return NaN;
    return Number.parseInt(seg, 10);
  });

  const [major, minor, patch] = nums;
  if (
    major === undefined ||
    minor === undefined ||
    patch === undefined ||
    !Number.isFinite(major) ||
    !Number.isFinite(minor) ||
    !Number.isFinite(patch) ||
    major < 0 ||
    minor < 0 ||
    patch < 0
  ) {
    return null;
  }

  const prerelease: (number | string)[] = prePart
    ? prePart
        .split('.')
        .filter((s) => s.length > 0)
        .map((s) => (/^\d+$/.test(s) ? Number.parseInt(s, 10) : s.toLowerCase()))
    : [];

  return {
    major,
    minor,
    patch,
    prerelease,
  };
}

/**
 * Compares two semantic versions according to SemVer 2.0.0 precedence.
 * Returns `1` if `a > b`, `-1` if `a < b`, or `0` if equal/unparseable.
 */
export function compareSemver(a: string | null | undefined, b: string | null | undefined): -1 | 0 | 1 {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;

  const aPre = pa.prerelease;
  const bPre = pb.prerelease;
  if (aPre.length === 0 && bPre.length === 0) return 0;
  if (aPre.length === 0) return 1;
  if (bPre.length === 0) return -1;

  const len = Math.max(aPre.length, bPre.length);
  for (let i = 0; i < len; i++) {
    const ai = aPre[i];
    const bi = bPre[i];
    if (ai === undefined) return -1;
    if (bi === undefined) return 1;
    if (ai === bi) continue;

    const aNum = typeof ai === 'number';
    const bNum = typeof bi === 'number';
    if (aNum && bNum) return ai > bi ? 1 : -1;
    if (aNum) return -1;
    if (bNum) return 1;
    return ai > bi ? 1 : -1;
  }

  return 0;
}

/**
 * Pure check whether `latestTag` is strictly newer than `currentVersion`.
 */
export function isNewerVersion(
  currentVersion: string,
  latestTag: string | null | undefined,
): boolean {
  if (!latestTag) return false;
  return compareSemver(latestTag, currentVersion) > 0;
}

/**
 * Returns true if `latestTag` is newer than `currentVersion` and was not explicitly skipped.
 */
export function isUpdateAvailable(
  currentVersion: string,
  latestTag: string | null | undefined,
  skippedVersion?: string | null,
): boolean {
  if (!isNewerVersion(currentVersion, latestTag)) return false;
  if (skippedVersion && compareSemver(latestTag, skippedVersion) === 0) {
    return false;
  }
  return true;
}

function isDebianLikeDistro(distroId: string): boolean {
  const id = distroId.trim().toLowerCase();
  if (!id) return false;
  if (DEBIAN_FAMILY_IDS.has(id)) return true;
  return id.split(/[\s,]+/).some((part) => DEBIAN_FAMILY_IDS.has(part));
}

/**
 * Resolves ordered canonical artifact filenames matching `scripts/ci/rename-artifacts.sh`
 * for the active OS, CPU architecture, Linux distribution, and package format.
 */
export function resolvePreferredArtifactNames(
  dist: RuntimeDistributionDto,
  latestTag: string,
): readonly string[] {
  const version = normalizeSemver(latestTag);
  const arch = dist.arch === 'arm64' || dist.arch === 'aarch64' ? 'arm64' : 'x86_64';

  if (dist.os === 'linux') {
    const appImage = `TypingFreeX-${version}-gnu-linux-${arch}.AppImage`;
    const deb = `TypingFreeX-${version}-gnu-linux-${arch}.deb`;
    const flatpak = `TypingFreeX-${version}-gnu-linux-${arch}.flatpak`;

    switch (dist.package_format) {
      case 'flatpak':
        return [flatpak, appImage, deb];
      case 'appimage':
        return [appImage, flatpak, deb];
      case 'deb':
        return [deb, appImage, flatpak];
      default:
        return isDebianLikeDistro(dist.distro_id)
          ? [deb, appImage, flatpak]
          : [appImage, flatpak, deb];
    }
  }

  if (dist.os === 'windows') {
    const setupExe = `TypingFreeX-${version}-windows-${arch}-setup.exe`;
    const msi = `TypingFreeX-${version}-windows-${arch}.msi`;
    return dist.package_format === 'msi' ? [msi, setupExe] : [setupExe, msi];
  }

  if (dist.os === 'macos') {
    const archDmg = `TypingFreeX-${version}-macos-${arch}.dmg`;
    const universalDmg = `TypingFreeX-${version}-macos-universal.dmg`;
    return [archDmg, universalDmg];
  }

  return [];
}

/**
 * Selects the best matching release asset for the active runtime environment,
 * falling back to suffix matching if upstream names differ slightly.
 */
export function selectRecommendedAsset(
  assets: readonly ReleaseAssetDto[],
  dist: RuntimeDistributionDto,
  latestTag: string,
): ReleaseAssetDto | null {
  if (!Array.isArray(assets) || assets.length === 0) return null;

  const preferred = resolvePreferredArtifactNames(dist, latestTag);
  for (const candidateName of preferred) {
    const exact = assets.find((a) => a.name === candidateName);
    if (exact) return exact;
  }

  // Safe secondary extension fallback scoped strictly to the detected OS
  const extCandidates: readonly string[] =
    dist.os === 'linux'
      ? dist.package_format === 'flatpak'
        ? ['.flatpak', '.AppImage', '.deb']
        : dist.package_format === 'deb'
          ? ['.deb', '.AppImage', '.flatpak']
          : ['.AppImage', '.flatpak', '.deb']
      : dist.os === 'windows'
        ? dist.package_format === 'msi'
          ? ['.msi', '-setup.exe']
          : ['-setup.exe', '.msi']
        : dist.os === 'macos'
          ? ['.dmg']
          : [];

  for (const ext of extCandidates) {
    const match = assets.find((a) => a.name.endsWith(ext));
    if (match) return match;
  }

  return null;
}

/**
 * Event-driven gate ensuring zero redundant network calls, zero checks during active typing,
 * and strict adherence to the optional auto-check toggle and cooldown window.
 */
export function shouldTriggerAutoCheck(input: AutoCheckGateInput): boolean {
  if (!input.autoCheckEnabled) return false;
  if (!input.isOnline) return false;
  if (input.isTyping) return false;
  if (input.isChecking) return false;

  const cooldown = input.cooldownMs ?? UPDATE_CHECK_COOLDOWN_MS;
  if (!Number.isFinite(input.lastCheckedAtMs) || input.lastCheckedAtMs <= 0) {
    return true;
  }
  const elapsed = input.nowMs - input.lastCheckedAtMs;
  return elapsed < 0 || elapsed >= cooldown;
}

/**
 * Safely parses cached release metadata from `app.update.cached_release_json`.
 */
export function parseCachedReleaseJson(raw: string | null | undefined): CachedReleaseSnapshot | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.tagName !== 'string' || obj.tagName.trim().length === 0) return null;

    const publishedAt = typeof obj.publishedAt === 'string' ? obj.publishedAt : null;
    const rawAssets = Array.isArray(obj.assets) ? obj.assets : [];
    const assets: ReleaseAssetDto[] = [];
    for (const item of rawAssets) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).name === 'string' &&
        typeof (item as Record<string, unknown>).size_bytes === 'number'
      ) {
        assets.push({
          name: (item as Record<string, unknown>).name as string,
          size_bytes: Math.max(0, Math.floor((item as Record<string, unknown>).size_bytes as number)),
        });
      }
    }

    return {
      tagName: obj.tagName,
      publishedAt,
      assets,
    };
  } catch {
    return null;
  }
}

/**
 * Serializes release metadata compactly within the `app.update.cached_release_json` 8 KiB DB limit.
 */
export function serializeCachedReleaseJson(snapshot: CachedReleaseSnapshot): string {
  const compactAssets = snapshot.assets.slice(0, 16).map((a) => ({
    name: a.name.slice(0, 160),
    size_bytes: Math.max(0, Math.floor(a.size_bytes)),
  }));
  const payload = JSON.stringify({
    tagName: snapshot.tagName.slice(0, 64),
    publishedAt: snapshot.publishedAt ? snapshot.publishedAt.slice(0, 48) : null,
    assets: compactAssets,
  });
  if (payload.length <= 8000) return payload;
  return JSON.stringify({
    tagName: snapshot.tagName.slice(0, 64),
    publishedAt: snapshot.publishedAt ? snapshot.publishedAt.slice(0, 48) : null,
    assets: [],
  });
}
