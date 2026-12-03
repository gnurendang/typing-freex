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

import { describe, it, expect, beforeEach } from 'vitest';
import { useProfileStore } from './profile.store.svelte';
import { resetMockStore } from '@/core/ipc/client';

describe('profile.store (Svelte 5 Runes)', () => {
  beforeEach(() => {
    resetMockStore();
  });

  it('loads profiles and sets active profile', async () => {
    const store = useProfileStore();
    await store.loadProfiles();

    expect(store.profiles.length).toBeGreaterThan(0);
    expect(store.activeProfile).not.toBeNull();
  });

  it('creates new profile and adds to list', async () => {
    const store = useProfileStore();
    await store.loadProfiles();
    const countBefore = store.profiles.length;

    const created = await store.createProfile('Test User');
    expect(created.name).toBe('Test User');
    expect(store.profiles.length).toBe(countBefore + 1);
  });

  it('switches active profile cleanly', async () => {
    const store = useProfileStore();
    await store.loadProfiles();

    const created = await store.createProfile('Switch Target');
    const switched = await store.switchProfile(created.uuid);

    expect(switched.uuid).toBe(created.uuid);
    expect(store.activeProfile?.uuid).toBe(created.uuid);
  });

  it('renames profile', async () => {
    const store = useProfileStore();
    await store.loadProfiles();

    const created = await store.createProfile('Old Name');
    await store.renameProfile(created.uuid, 'Renamed Name');

    const found = store.profiles.find((p) => p.uuid === created.uuid);
    expect(found?.name).toBe('Renamed Name');
  });

  it('deletes profile', async () => {
    const store = useProfileStore();
    await store.loadProfiles();

    const created = await store.createProfile('To Delete');
    const count = store.profiles.length;

    await store.deleteProfile(created.uuid);
    expect(store.profiles.length).toBe(count - 1);
    expect(store.profiles.find((p) => p.uuid === created.uuid)).toBeUndefined();
  });

  it('manages active session state on enterSession and exitSession', async () => {
    const store = useProfileStore();
    await store.loadProfiles();

    expect(store.hasActiveSession).toBe(false);
    const created = await store.createProfile('Session Player');

    await store.enterSession(created.uuid);
    expect(store.hasActiveSession).toBe(true);
    expect(store.activeProfile?.uuid).toBe(created.uuid);

    store.exitSession();
    expect(store.hasActiveSession).toBe(false);
  });
});
