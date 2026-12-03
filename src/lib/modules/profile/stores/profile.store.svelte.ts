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

import { profileApi } from '@/core/ipc/client';
import type { ProfileDto } from '@/core/ipc/contracts';
import { loadAchievements } from './achievement.store.svelte';
import {
  loadSettings,
  setSettingsProfileScope,
} from '@/lib/modules/settings/stores/settings.store.svelte';
import { resetAnalyticsState } from '@/lib/modules/analytics/stores/analytics.store.svelte';
import { emitAnalyticsInvalidated } from '@/lib/modules/analytics/logic/analytics-events';

async function syncLearningProfile(uuid: string | null, reload: boolean): Promise<void> {
  const { syncLearningProfileScope } = await import(
    '@/lib/modules/modes/learning/stores/learning.store.svelte'
  );
  await syncLearningProfileScope(uuid, reload);
}

let profiles = $state<ProfileDto[]>([]);
let activeProfile = $state<ProfileDto | null>(null);
let isLoading = $state<boolean>(false);
let hasActiveSession = $state<boolean>(false);

export async function loadProfiles(): Promise<void> {
  isLoading = true;
  try {
    const list = await profileApi.list();
    profiles = list;
    activeProfile = list.find((p) => p.is_active) ?? list[0] ?? null;
    setSettingsProfileScope(activeProfile?.uuid ?? null);
  } finally {
    isLoading = false;
  }
}

export async function createProfile(name: string): Promise<ProfileDto> {
  isLoading = true;
  try {
    const created = await profileApi.create(name);
    await loadProfiles();
    return created;
  } finally {
    isLoading = false;
  }
}

export async function switchProfile(uuid: string): Promise<ProfileDto> {
  isLoading = true;
  try {
    const switched = await profileApi.switch(uuid);
    activeProfile = switched;
    setSettingsProfileScope(switched.uuid);
    resetAnalyticsState();
    await loadProfiles();
    await Promise.all([
      loadSettings(),
      loadAchievements(true),
      syncLearningProfile(switched.uuid, true),
    ]);
    emitAnalyticsInvalidated('profile-switched');
    return switched;
  } finally {
    isLoading = false;
  }
}

export async function renameProfile(uuid: string, newName: string): Promise<void> {
  isLoading = true;
  try {
    await profileApi.rename(uuid, newName);
    await loadProfiles();
  } finally {
    isLoading = false;
  }
}

export async function deleteProfile(uuid: string): Promise<void> {
  isLoading = true;
  try {
    await profileApi.delete(uuid);
    resetAnalyticsState();
    await loadProfiles();
    await Promise.all([
      loadSettings(),
      loadAchievements(true),
      syncLearningProfile(activeProfile?.uuid ?? null, true),
    ]);
    emitAnalyticsInvalidated('profile-deleted');
  } finally {
    isLoading = false;
  }
}

export async function enterSession(uuid: string): Promise<ProfileDto> {
  const switched = await switchProfile(uuid);
  hasActiveSession = true;
  return switched;
}

export function exitSession(): void {
  hasActiveSession = false;
}

export function useProfileStore() {
  return {
    get profiles() {
      return profiles;
    },
    set profiles(v: ProfileDto[]) {
      profiles = v;
    },
    get activeProfile() {
      return activeProfile;
    },
    set activeProfile(v: ProfileDto | null) {
      activeProfile = v;
    },
    get isLoading() {
      return isLoading;
    },
    set isLoading(v: boolean) {
      isLoading = v;
    },
    get hasActiveSession() {
      return hasActiveSession;
    },
    set hasActiveSession(v: boolean) {
      hasActiveSession = v;
    },
    loadProfiles,
    fetchProfiles: loadProfiles,
    createProfile,
    switchProfile,
    enterSession,
    exitSession,
    renameProfile,
    deleteProfile,
  };
}

export const profileStore = useProfileStore();

