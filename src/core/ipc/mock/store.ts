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
    AchievementDto,
    AdvancementDto,
    CustomTextDetail,
    LearningCertificateDto,
    LearningKeyMasteryDto,
    LearningProgressDto,
    ProfileDto,
    TestResultDto,
    TrackingStateEntry,
    TrophyShowcaseDto,
} from '../contracts';

export type Args = Record<string, unknown> | undefined;
export type MockHandler = (args: Args) => unknown;

export interface ProfileLearningBucket {
    progress: Map<string, LearningProgressDto>;
    keyMastery: Map<string, LearningKeyMasteryDto>;
    certificates: Map<string, LearningCertificateDto>;
}

export interface MockRevisionSnapshot {
    revision_number: number;
    body: string;
    created_at: string;
}

export interface MockStore {
    profiles: ProfileDto[];
    results: TestResultDto[];
    customTexts: CustomTextDetail[];
    customTextRevisions: Map<string, MockRevisionSnapshot[]>;
    globalSettings: Record<string, string>;
    settingsByProfile: Map<string, Record<string, string>>;
    readonly settings: Record<string, string>;
    achievements: Map<string, AchievementDto>;
    advancements: Map<string, AdvancementDto>;
    trackingState: Map<string, TrackingStateEntry>;
    trophyShowcase: Map<number, TrophyShowcaseDto>;
    learningByProfile: Map<string, ProfileLearningBucket>;
    openedExternalUrls: string[];
}

export const nowIso = (): string => new Date().toISOString();

export const uid = (prefix: string): string =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const round1 = (n: number): number => Math.round(n * 10) / 10;

export const countWords = (text: string): number => text.split(/\s+/).filter(Boolean).length;

export const clone = <T>(value: T): T =>
    typeof structuredClone === 'function' ? structuredClone(value) : value;

/** Reads an arg that may be passed as camelCase or snake_case. */
export function readArg<T>(args: Args, camel: string, snake: string, fallback: T): T {
    return (args?.[camel] ?? args?.[snake] ?? fallback) as T;
}

function slugify(name: string): string {
    return (
        name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '') || 'profile'
    );
}

function uniqueSlug(profiles: readonly ProfileDto[], name: string): string {
    const base = slugify(name);
    const taken = new Set(profiles.map((p) => p.slug));
    let slug = base;
    for (let n = 2; taken.has(slug); n++) {
        slug = `${base}-${n}`;
    }
    return slug;
}

export function createProfile(
    profiles: readonly ProfileDto[],
    uuid: string,
    name: string,
): ProfileDto {
    const ts = nowIso();
    return {
        uuid,
        name,
        slug: uniqueSlug(profiles, name),
        created_at: ts,
        last_active_at: ts,
        is_active: false,
    };
}

function createDefaultProfileSettings(): Record<string, string> {
    return {
        'ui.theme': 'dark',
        'ui.locale': 'en',
        'test.speed_unit': 'wpm',
        'ui.hand_guide.enabled': 'true',
        'history.filter.enabled': 'false',
        'history.filter.min_speed': '0',
        'history.filter.min_accuracy': '0',
    };
}

function createInitialStore(): MockStore {
    const ts = nowIso();
    const defaultProfileUuid = 'mock-profile-default';
    const settingsByProfile = new Map<string, Record<string, string>>([
        [defaultProfileUuid, createDefaultProfileSettings()],
    ]);
    const globalSettings: Record<string, string> = {
        'app.first_run_done': 'true',
        'ui.theme': 'dark',
        'ui.locale': 'en',
    };

    return {
        profiles: [
            {
                uuid: defaultProfileUuid,
                name: 'Default',
                slug: 'default',
                created_at: ts,
                last_active_at: ts,
                is_active: true,
            },
        ],
        results: [],
        customTexts: [
            {
                id: 'mock-text-1',
                title: 'The Quick Brown Fox',
                body: 'The quick brown fox jumps over the lazy dog.',
                word_count: 9,
                char_count: 44,
                language: 'en',
                source: 'Default Library',
                created_at: ts,
                updated_at: ts,
                revision: 1,
            },
        ],
        customTextRevisions: new Map([
            [
                'mock-text-1',
                [
                    {
                        revision_number: 1,
                        body: 'The quick brown fox jumps over the lazy dog.',
                        created_at: ts,
                    },
                ],
            ],
        ]),
        globalSettings,
        settingsByProfile,
        get settings() {
            return getActiveProfileSettings();
        },
        achievements: new Map(),
        advancements: new Map(),
        trackingState: new Map(),
        trophyShowcase: new Map(
            [1, 2, 3, 4, 5, 6, 7].map((s) => [
                s,
                { slot: s, item_id: null, item_type: null, pinned_at: null },
            ]),
        ),
        learningByProfile: new Map(),
        openedExternalUrls: [],
    };
}

let store: MockStore = createInitialStore();

export function getMockStore(): MockStore {
    return store;
}

export function resetMockStore(): void {
    store = createInitialStore();
}

export function requireText(id: unknown): CustomTextDetail {
    const found = store.customTexts.find((t) => t.id === id);
    if (!found) throw new Error('Text not found');
    return found;
}

export function getActiveProfileSettings(): Record<string, string> {
    const active = store.profiles.find((p) => p.is_active) ?? store.profiles[0];
    const key = active?.uuid ?? 'mock-profile-default';
    let profileSettings = store.settingsByProfile.get(key);
    if (!profileSettings) {
        profileSettings = {};
        store.settingsByProfile.set(key, profileSettings);
    }
    return profileSettings;
}

export function getActiveLearningBucket(): ProfileLearningBucket {
    const active = store.profiles.find((p) => p.is_active) ?? store.profiles[0];
    const key = active?.uuid ?? 'mock-profile-default';
    let bucket = store.learningByProfile.get(key);
    if (!bucket) {
        bucket = {
            progress: new Map(),
            keyMastery: new Map(),
            certificates: new Map(),
        };
        store.learningByProfile.set(key, bucket);
    }
    return bucket;
}
