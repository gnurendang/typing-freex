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
    BackupExportResult,
    DailyActivity,
    ImportPickSummary,
    IntegrityCheckReport,
    KeyHeatmapEntry,
    PersonalBest,
    ResultSummaryDto,
    SaveResultResponse,
    StatPoint,
    StatsSummary,
    TestResultDto,
} from '../contracts';
import {
    createProfile,
    getMockStore,
    nowIso,
    round1,
    uid,
    type MockHandler,
} from './store';

export const profileResultsHandlers: Record<string, MockHandler> = {
    // Profile
    profile_list: () => getMockStore().profiles,

    profile_get_active: () => {
        const store = getMockStore();
        return store.profiles.find((p) => p.is_active) ?? store.profiles[0] ?? null;
    },

    profile_create: (args) => {
        const store = getMockStore();
        const profile = createProfile(
            store.profiles,
            uid('mock'),
            (args?.name as string) || 'New Profile',
        );
        store.profiles.push(profile);
        return profile;
    },

    profile_switch: (args) => {
        const store = getMockStore();
        const uuid = args?.uuid;
        store.profiles.forEach((p) => {
            p.is_active = p.uuid === uuid;
        });
        return store.profiles.find((p) => p.uuid === uuid);
    },

    profile_rename: (args) => {
        const profile = getMockStore().profiles.find((p) => p.uuid === args?.uuid);
        if (profile) profile.name = args?.newName as string;
    },

    profile_delete: (args) => {
        const store = getMockStore();
        store.profiles = store.profiles.filter((p) => p.uuid !== args?.uuid);
    },

    // Results
    result_save: (args) => {
        const store = getMockStore();
        const result = args?.result as TestResultDto;
        if (!result.is_completed || result.mode === 'zen') {
            return {
                id: 0,
                uuid: result.uuid,
                is_personal_best: false,
            };
        }
        store.results.unshift(result);
        const response: SaveResultResponse = {
            id: store.results.length,
            uuid: result.uuid,
            is_personal_best: true,
        };
        return response;
    },

    result_list: (args) => {
        const store = getMockStore();
        const mode = args?.mode as string | undefined;
        const offset = (args?.offset as number | undefined) ?? 0;
        const limit = args?.limit as number | undefined;

        const summaries: ResultSummaryDto[] = store.results
            .filter((r) => r.is_completed !== false && r.mode !== 'zen')
            .map((r, i) => ({
                id: i + 1,
                uuid: r.uuid,
                mode: r.mode,
                mode_variant: r.mode_variant,
                language: r.language,
                wpm: r.wpm,
                raw_wpm: r.raw_wpm,
                accuracy: r.accuracy,
                consistency: r.consistency ?? null,
                duration_seconds: r.duration_seconds,
                completed_at: r.completed_at,
            }))
            .filter((r) => !mode || r.mode === mode);

        return summaries.slice(offset, limit === undefined ? undefined : offset + limit);
    },

    result_get: (args) => getMockStore().results.find((r) => r.uuid === args?.uuid) ?? null,

    result_delete: (args) => {
        const store = getMockStore();
        const uuids = new Set((args?.uuids as string[] | undefined) ?? []);
        store.results = store.results.filter((r) => !uuids.has(r.uuid));
    },

    // Stats
    stats_summary: () => {
        const validResults = getMockStore().results.filter(
            (r) => r.is_completed !== false && r.mode !== 'zen' && r.mode !== 'custom',
        );
        const total = validResults.length;
        if (total === 0) {
            const empty: StatsSummary = {
                total_tests: 0,
                total_time_seconds: 0,
                avg_wpm: 0,
                highest_wpm: 0,
                avg_accuracy: 0,
                avg_consistency: null,
                total_words: 0,
            };
            return empty;
        }

        let time = 0;
        let wpm = 0;
        let accuracy = 0;
        let words = 0;
        let highest = -Infinity;
        for (const r of validResults) {
            time += r.duration_seconds;
            wpm += r.wpm;
            accuracy += r.accuracy;
            words += Math.floor(r.character_count / 5);
            if (r.wpm > highest) highest = r.wpm;
        }

        const summary: StatsSummary = {
            total_tests: total,
            total_time_seconds: round1(time),
            avg_wpm: round1(wpm / total),
            highest_wpm: round1(highest),
            avg_accuracy: round1(accuracy / total),
            avg_consistency: 90,
            total_words: words,
        };
        return summary;
    },

    stats_series: () => {
        const points: StatPoint[] = getMockStore().results
            .filter((r) => r.is_completed !== false && r.mode !== 'zen' && r.mode !== 'custom')
            .map((r) => ({
                timestamp: r.completed_at,
                wpm: r.wpm,
                raw_wpm: r.raw_wpm,
                accuracy: r.accuracy,
                consistency: r.consistency ?? null,
                cpm: r.wpm * 5,
                raw_cpm: r.raw_wpm * 5,
            }));
        return points;
    },

    stats_key_heatmap: () => {
        const sample: KeyHeatmapEntry[] = [
            { key: 'e', total_presses: 120, errors: 4, error_rate: 3.3, avg_latency_ms: 125 },
            { key: 't', total_presses: 95, errors: 2, error_rate: 2.1, avg_latency_ms: 130 },
            { key: 'a', total_presses: 80, errors: 5, error_rate: 6.2, avg_latency_ms: 145 },
        ];
        return sample;
    },

    stats_personal_bests: () => {
        const pbs: PersonalBest[] = [
            {
                mode: 'time',
                mode_variant: '15',
                language: 'en',
                wpm: 85,
                cpm: 425,
                accuracy: 98,
                achieved_at: nowIso(),
                result_uuid: 'mock-pb-1',
            },
        ];
        return pbs;
    },

    stats_daily_activity: (args) => {
        const modeFilter =
            typeof args?.mode === 'string' && args.mode !== 'all' ? args.mode : undefined;
        const toLocalKey = (iso: string): string => {
            const d = new Date(iso);
            if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };
        const byDate = new Map<
            string,
            {
                tests: number;
                time: number;
                words: number;
                bestWpm: number;
                sumWpm: number;
                sumAccuracy: number;
            }
        >();
        for (const r of getMockStore().results) {
            if (r.mode === 'zen' || r.mode === 'custom' || r.is_completed === false) continue;
            if (modeFilter && r.mode !== modeFilter) continue;
            const date = toLocalKey(r.completed_at);
            const entry = byDate.get(date) ?? {
                tests: 0,
                time: 0,
                words: 0,
                bestWpm: 0,
                sumWpm: 0,
                sumAccuracy: 0,
            };
            entry.tests += 1;
            entry.time += r.duration_seconds;
            entry.words += Math.floor(r.character_count / 5);
            if (r.wpm > entry.bestWpm) entry.bestWpm = r.wpm;
            entry.sumWpm += r.wpm;
            entry.sumAccuracy += r.accuracy;
            byDate.set(date, entry);
        }

        const list: DailyActivity[] = [];
        for (const [date, data] of byDate.entries()) {
            list.push({
                date,
                tests_completed: data.tests,
                time_spent_seconds: round1(data.time),
                words_typed: data.words,
                best_wpm: round1(data.bestWpm),
                avg_wpm: round1(data.sumWpm / data.tests),
                avg_accuracy: round1(data.sumAccuracy / data.tests),
            });
        }
        list.sort((a, b) => a.date.localeCompare(b.date));
        return list;
    },

    // Database & Backup
    db_backup_export: (args) => {
        const destinationPath = args?.destinationPath as string | undefined;
        const fileName = destinationPath
            ? destinationPath.split(/[\\/]/).pop() || 'backup.db'
            : `typing_freex_backup_mock_${Date.now()}.db`;
        const result: BackupExportResult = {
            success: true,
            file_name: fileName,
            destination_path: destinationPath || `/mock/storage/${fileName}`,
            file_size: 10240,
            sha256_hash: 'a'.repeat(64),
            sidecar_created: true,
        };
        return result;
    },

    db_import_pick: () => {
        const summary: ImportPickSummary = {
            staging_token: 'mock-import-token',
            original_filename: 'sample_backup.db',
            profile_name: 'Imported User',
            test_count: 42,
            custom_text_count: 5,
            date_range: '2026-01-01 to 2026-03-30',
            sha256_hash: 'b'.repeat(64),
            warnings: [],
        };
        return summary;
    },

    db_import_commit: (args) => {
        const store = getMockStore();
        const displayName = (args?.displayName as string) || 'Restored Profile';
        const profile = createProfile(store.profiles, uid('mock-imported'), displayName);
        store.profiles.push(profile);
        return profile;
    },

    db_integrity_check: () => {
        const report: IntegrityCheckReport = { ok: true, errors: [] };
        return report;
    },
};
