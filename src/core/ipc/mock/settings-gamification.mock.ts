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

import type {
    AchievementSeedDto,
    AchievementUpdateDto,
    AdvancementSeedDto,
    AdvancementUpdateDto,
    TrackingStateUpdateDto,
} from '../contracts';
import {
    getActiveProfileSettings,
    getMockStore,
    nowIso,
    readArg,
    type MockHandler,
} from './store';

export const settingsGamificationHandlers: Record<string, MockHandler> = {
    // Settings (mirrors src-tauri/src/db/settings_repo.rs dual-DB scoping)
    settings_get: (args) => {
        const store = getMockStore();
        const profileSettings = getActiveProfileSettings();
        const result: Record<string, string> = {};
        for (const key of (args?.keys as string[] | undefined) ?? []) {
            if (key.startsWith('app.')) {
                const value = store.globalSettings[key];
                if (value !== undefined) result[key] = value;
            } else {
                const profileVal = profileSettings[key];
                if (profileVal !== undefined) {
                    result[key] = profileVal;
                } else if (key === 'ui.theme' || key === 'ui.locale') {
                    const globalVal = store.globalSettings[key];
                    if (globalVal !== undefined) result[key] = globalVal;
                }
            }
        }
        return result;
    },

    settings_set: (args) => {
        const store = getMockStore();
        const profileSettings = getActiveProfileSettings();
        const entries = (args?.entries as Record<string, string> | undefined) ?? {};
        for (const [key, value] of Object.entries(entries)) {
            if (key.startsWith('app.') || key === 'ui.theme' || key === 'ui.locale') {
                store.globalSettings[key] = value;
            }
            if (!key.startsWith('app.')) {
                profileSettings[key] = value;
            }
        }
    },

    // Achievements & Trophies
    achievement_list: () => Array.from(getMockStore().achievements.values()),

    achievement_batch_upsert: (args) => {
        const achievements = getMockStore().achievements;
        const updates = (args?.updates as AchievementUpdateDto[]) ?? [];
        const now = nowIso();
        for (const u of updates) {
            const existing = achievements.get(u.achievement_id);
            if (existing) {
                existing.current_value = u.current_value;
                existing.target_value = u.target_value;
                existing.unlocked = u.unlocked;
                existing.unlocked_at = u.unlocked_at;
                existing.tier = u.tier;
                existing.updated_at = now;
            } else {
                achievements.set(u.achievement_id, {
                    achievement_id: u.achievement_id,
                    category: 'speed',
                    current_value: u.current_value,
                    target_value: u.target_value,
                    tier: u.tier,
                    unlocked: u.unlocked,
                    unlocked_at: u.unlocked_at,
                    updated_at: now,
                });
            }
        }
    },

    achievement_seed: (args) => {
        const achievements = getMockStore().achievements;
        const defs = (args?.definitions as AchievementSeedDto[]) ?? [];
        const now = nowIso();
        for (const d of defs) {
            if (!achievements.has(d.achievement_id)) {
                achievements.set(d.achievement_id, {
                    achievement_id: d.achievement_id,
                    category: d.category,
                    current_value: 0,
                    target_value: d.target_value,
                    tier: d.tier,
                    unlocked: false,
                    unlocked_at: null,
                    updated_at: now,
                });
            }
        }
    },

    advancement_list: () => Array.from(getMockStore().advancements.values()),

    advancement_batch_upsert: (args) => {
        const advancements = getMockStore().advancements;
        const updates = (args?.updates as AdvancementUpdateDto[]) ?? [];
        const now = nowIso();
        for (const u of updates) {
            const existing = advancements.get(u.advancement_id);
            if (existing) {
                existing.unlocked = u.unlocked;
                existing.unlocked_at = u.unlocked_at;
                existing.updated_at = now;
            } else {
                advancements.set(u.advancement_id, {
                    advancement_id: u.advancement_id,
                    category: 'speed',
                    rank: 1,
                    unlocked: u.unlocked,
                    unlocked_at: u.unlocked_at,
                    updated_at: now,
                });
            }
        }
    },

    advancement_seed: (args) => {
        const advancements = getMockStore().advancements;
        const defs = (args?.definitions as AdvancementSeedDto[]) ?? [];
        const now = nowIso();
        for (const d of defs) {
            if (!advancements.has(d.advancement_id)) {
                advancements.set(d.advancement_id, {
                    advancement_id: d.advancement_id,
                    category: d.category,
                    rank: d.rank,
                    unlocked: false,
                    unlocked_at: null,
                    updated_at: now,
                });
            }
        }
    },

    tracking_state_load: () => Array.from(getMockStore().trackingState.values()),

    tracking_state_save: (args) => {
        const trackingState = getMockStore().trackingState;
        const entries = (args?.entries as TrackingStateUpdateDto[]) ?? [];
        const now = nowIso();
        for (const item of entries) {
            trackingState.set(item.key, {
                key: item.key,
                value: item.value,
                updated_at: now,
            });
        }
    },

    trophy_showcase_get: () => {
        const showcase = getMockStore().trophyShowcase;
        return [1, 2, 3, 4, 5, 6, 7].map(
            (s) =>
                showcase.get(s) ?? {
                    slot: s,
                    item_id: null,
                    item_type: null,
                    pinned_at: null,
                },
        );
    },

    trophy_showcase_set: (args) => {
        const store = getMockStore();
        const slot = readArg(args, 'slot', 'slot', 1);
        const itemId = readArg<string | null>(args, 'itemId', 'item_id', null);
        const itemType = readArg<'achievement' | 'advancement' | null>(
            args,
            'itemType',
            'item_type',
            null,
        );
        if (itemId && itemType) {
            if (itemType === 'achievement') {
                const ach = store.achievements.get(itemId);
                if (ach && !ach.unlocked && ach.tier <= 0) {
                    throw new Error('Cannot pin a locked trophy to showcase');
                }
            } else if (itemType === 'advancement') {
                const adv = store.advancements.get(itemId);
                if (adv && !adv.unlocked) {
                    throw new Error('Cannot pin a locked trophy to showcase');
                }
            }
        }
        const now = nowIso();
        for (const [s, data] of store.trophyShowcase.entries()) {
            if (itemId && data.item_id === itemId && s !== slot) {
                data.item_id = null;
                data.item_type = null;
                data.pinned_at = null;
            }
        }
        store.trophyShowcase.set(slot, {
            slot,
            item_id: itemId,
            item_type: itemId ? itemType : null,
            pinned_at: itemId ? now : null,
        });
    },
};
