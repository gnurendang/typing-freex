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
    LearningCertificateDto,
    LearningCertificateSaveDto,
    LearningKeyMasteryUpdateDto,
    LearningProgressDto,
    LearningProgressSaveDto,
} from '../contracts';
import { getActiveLearningBucket, nowIso, uid, type MockHandler } from './store';

export const learningSystemHandlers: Record<string, MockHandler> = {
    // Audio
    audio_register_sample: () => null,
    audio_play: () => null,
    audio_set_volume: () => null,
    audio_clear: () => null,
    audio_status: () => ({ healthy: true, sample_rate: 48000, loaded_samples: 0 }),
    audio_rebuild_stream: () => ({ healthy: true, sample_rate: 48000, loaded_samples: 0 }),

    // Content fallback for browser dev
    content_list_languages: () => [
        { code: 'en', name: 'English', wordlist_available: true, quotes_available: true },
        {
            code: 'id',
            name: 'Bahasa Indonesia',
            wordlist_available: true,
            quotes_available: true,
        },
    ],
    content_get_wordlist: () => [],

    // Learning Mode (Per-Profile Isolated)
    learning_progress_list: (args) => {
        const lang = (args?.language as string | null)?.trim() || null;
        const bucket = getActiveLearningBucket();
        const items = Array.from(bucket.progress.values());
        return lang ? items.filter((p) => p.language === lang) : items;
    },

    learning_progress_save: (args) => {
        const entry = args?.entry as LearningProgressSaveDto;
        const bucket = getActiveLearningBucket();
        const key = `${entry.language}::${entry.chapter_id}::${entry.level_id}`;
        const existing = bucket.progress.get(key);
        const now = nowIso();
        const stars = entry.passed
            ? Math.max(1, Math.min(3, entry.stars))
            : Math.max(0, Math.min(3, entry.stars));

        const updated: LearningProgressDto = existing
            ? {
                  language: entry.language,
                  chapter_id: entry.chapter_id,
                  level_id: entry.level_id,
                  stars: Math.max(existing.stars, stars),
                  best_wpm: Math.max(existing.best_wpm, entry.wpm),
                  best_accuracy: Math.max(existing.best_accuracy, entry.accuracy),
                  best_consistency:
                      entry.consistency === null
                          ? existing.best_consistency
                          : existing.best_consistency === null
                            ? entry.consistency
                            : Math.max(existing.best_consistency, entry.consistency),
                  attempts_count: existing.attempts_count + 1,
                  completed_count: existing.completed_count + (entry.passed ? 1 : 0),
                  total_time_seconds: existing.total_time_seconds + entry.duration_seconds,
                  first_completed_at: existing.first_completed_at ?? (entry.passed ? now : null),
                  last_played_at: now,
              }
            : {
                  language: entry.language,
                  chapter_id: entry.chapter_id,
                  level_id: entry.level_id,
                  stars,
                  best_wpm: entry.wpm,
                  best_accuracy: entry.accuracy,
                  best_consistency: entry.consistency,
                  attempts_count: 1,
                  completed_count: entry.passed ? 1 : 0,
                  total_time_seconds: entry.duration_seconds,
                  first_completed_at: entry.passed ? now : null,
                  last_played_at: now,
              };
        bucket.progress.set(key, updated);
        return updated;
    },

    learning_key_mastery_list: (args) => {
        const lang = (args?.language as string | null)?.trim() || null;
        const bucket = getActiveLearningBucket();
        const items = Array.from(bucket.keyMastery.values());
        return lang ? items.filter((k) => k.language === lang) : items;
    },

    learning_key_mastery_save: (args) => {
        const language = (args?.language as string) || 'en';
        const entries = (args?.entries as LearningKeyMasteryUpdateDto[]) ?? [];
        const bucket = getActiveLearningBucket();
        const now = nowIso();
        for (const item of entries) {
            if (!item.key_char || item.attempts <= 0) continue;
            const k = `${language}::${item.key_char}`;
            const prev = bucket.keyMastery.get(k);
            const total_attempts = (prev?.total_attempts ?? 0) + item.attempts;
            const correct_attempts =
                (prev?.correct_attempts ?? 0) + Math.min(item.attempts, Math.max(0, item.correct));
            const total_latency_ms =
                (prev?.total_latency_ms ?? 0) + Math.max(0, item.latency_ms);
            const accRatio = correct_attempts / total_attempts;
            const avgLatency = total_latency_ms / total_attempts;
            const speedFactor = Math.max(
                0.35,
                Math.min(1, 1 - Math.max(0, avgLatency - 180) / 1100),
            );
            const confidence = Math.max(0.25, Math.min(1, total_attempts / 25));
            const score =
                Math.round(
                    (accRatio * 82 + speedFactor * 18) * (0.4 + 0.6 * confidence) * 10,
                ) / 10;
            bucket.keyMastery.set(k, {
                language,
                key_char: item.key_char,
                total_attempts,
                correct_attempts,
                total_latency_ms,
                mastery_score: score,
                updated_at: now,
            });
        }
    },

    learning_certificate_list: (args) => {
        const lang = (args?.language as string | null)?.trim() || null;
        const bucket = getActiveLearningBucket();
        const items = Array.from(bucket.certificates.values());
        return lang ? items.filter((c) => c.language === lang) : items;
    },

    learning_certificate_save: (args) => {
        const cert = args?.cert as LearningCertificateSaveDto;
        const bucket = getActiveLearningBucket();
        const k = `${cert.language}::${cert.chapter_id}::${cert.tier}`;
        const now = nowIso();
        const prev = bucket.certificates.get(k);
        const incomingStars = cert.earned_stars ?? -1;
        const prevStars = prev?.earned_stars ?? -1;
        if (prev && prev.wpm >= cert.wpm && prevStars >= incomingStars) {
            return prev;
        }
        const saved: LearningCertificateDto = {
            certificate_id: prev?.certificate_id ?? uid('cert'),
            language: cert.language,
            chapter_id: cert.chapter_id,
            tier: cert.tier,
            wpm: cert.wpm,
            accuracy: cert.accuracy,
            consistency: cert.consistency,
            issued_at: now,
            earned_stars: cert.earned_stars ?? null,
            max_stars: cert.max_stars ?? null,
        };
        bucket.certificates.set(k, saved);
        return saved;
    },

    learning_progress_reset: (args) => {
        const lang = (args?.language as string | null)?.trim() || null;
        const bucket = getActiveLearningBucket();
        if (!lang) {
            bucket.progress.clear();
            bucket.keyMastery.clear();
            bucket.certificates.clear();
        } else {
            for (const [k, v] of bucket.progress.entries()) {
                if (v.language === lang) bucket.progress.delete(k);
            }
            for (const [k, v] of bucket.keyMastery.entries()) {
                if (v.language === lang) bucket.keyMastery.delete(k);
            }
            for (const [k, v] of bucket.certificates.entries()) {
                if (v.language === lang) bucket.certificates.delete(k);
            }
        }
    },

    // Window Chrome
    window_reveal_main: () => undefined,
    window_set_compact: () => undefined,
    window_get_chrome_info: () => ({
        platform: 'linux',
        desktop_env: 'mock',
        session_type: 'wayland',
        uses_custom_titlebar: true,
        control_alignment: 'right',
        supports_edge_resize: true,
    }),
};
