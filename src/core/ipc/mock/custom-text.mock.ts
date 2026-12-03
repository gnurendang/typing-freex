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
    CustomTextDetail,
    CustomTextSummary,
    DiffLineDto,
    ExportFileResult,
    RevisionDiffResult,
    TextRevision,
} from '../contracts';
import {
    countWords,
    getMockStore,
    nowIso,
    readArg,
    requireText,
    type MockHandler,
} from './store';

function computeMockLineDiff(
    oldText: string,
    newText: string,
): {
    lines: DiffLineDto[];
    additions: number;
    deletions: number;
    equal: number;
} {
    const oldLines = oldText.length === 0 ? [] : oldText.split('\n');
    const newLines = newText.length === 0 ? [] : newText.split('\n');
    const m = oldLines.length;
    const n = newLines.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
    for (let i = 0; i < m; i++) {
        const rowPrev = dp[i]!;
        const rowCurr = dp[i + 1]!;
        for (let j = 0; j < n; j++) {
            rowCurr[j + 1] =
                oldLines[i] === newLines[j]
                    ? (rowPrev[j] ?? 0) + 1
                    : Math.max(rowPrev[j + 1] ?? 0, rowCurr[j] ?? 0);
        }
    }

    const ops: Array<{ tag: 'equal' | 'insert' | 'delete'; text: string }> = [];
    let i = m;
    let j = n;
    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
            ops.push({ tag: 'equal', text: oldLines[i - 1] ?? '' });
            i--;
            j--;
        } else if (j > 0 && (i === 0 || (dp[i]?.[j - 1] ?? 0) >= (dp[i - 1]?.[j] ?? 0))) {
            ops.push({ tag: 'insert', text: newLines[j - 1] ?? '' });
            j--;
        } else {
            ops.push({ tag: 'delete', text: oldLines[i - 1] ?? '' });
            i--;
        }
    }
    ops.reverse();

    let oldNum = 1;
    let newNum = 1;
    let additions = 0;
    let deletions = 0;
    let equal = 0;
    const lines: DiffLineDto[] = ops.map((op) => {
        if (op.tag === 'equal') {
            equal++;
            return { tag: 'equal', old_line_num: oldNum++, new_line_num: newNum++, text: op.text };
        }
        if (op.tag === 'insert') {
            additions++;
            return { tag: 'insert', old_line_num: null, new_line_num: newNum++, text: op.text };
        }
        deletions++;
        return { tag: 'delete', old_line_num: oldNum++, new_line_num: null, text: op.text };
    });

    return { lines, additions, deletions, equal };
}

function formatMockUnifiedDiff(
    title: string,
    baseRev: number,
    targetRev: number,
    lines: DiffLineDto[],
): string {
    const header = `--- a/${title} (rev ${baseRev})\n+++ b/${title} (rev ${targetRev})\n`;
    const body = lines
        .map((l) => `${l.tag === 'insert' ? '+' : l.tag === 'delete' ? '-' : ' '}${l.text}`)
        .join('\n');
    return body
        ? `${header}@@ -${baseRev === 0 ? 0 : 1},${lines.filter((l) => l.tag !== 'insert').length} +1,${lines.filter((l) => l.tag !== 'delete').length} @@\n${body}\n`
        : header;
}

export const customTextHandlers: Record<string, MockHandler> = {
    custom_text_list: (args) => {
        const query = (args?.query as string | undefined)?.trim()?.toLowerCase();
        const sort = args?.sort as string | undefined;

        let list = getMockStore().customTexts;
        if (query) {
            list = list.filter((t) => t.title.toLowerCase().includes(query));
        }

        const summaries: CustomTextSummary[] = list.map((t) => ({
            id: t.id,
            title: t.title,
            word_count: t.word_count,
            char_count: t.char_count,
            language: t.language,
            source: t.source ?? null,
            created_at: t.created_at,
            updated_at: t.updated_at,
            revision: t.revision,
        }));

        if (sort === 'title') {
            summaries.sort((a, b) =>
                a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }),
            );
        } else if (sort === 'word_count') {
            summaries.sort((a, b) => b.word_count - a.word_count);
        } else {
            summaries.sort((a, b) => {
                const diff = new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
                if (diff !== 0) return diff;
                return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
            });
        }

        return summaries;
    },

    custom_text_get: (args) => getMockStore().customTexts.find((t) => t.id === args?.id) ?? null,

    custom_text_create: (args) => {
        const store = getMockStore();
        const body = args?.body as string;
        const ts = nowIso();
        const created: CustomTextDetail = {
            id: `mock-ct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: args?.title as string,
            body,
            word_count: countWords(body),
            char_count: body.length,
            language: (args?.language as string) || 'en',
            source: (args?.source as string) || null,
            created_at: ts,
            updated_at: ts,
            revision: 1,
        };
        store.customTexts.unshift(created);
        store.customTextRevisions.set(created.id, [
            { revision_number: 1, body, created_at: ts },
        ]);
        return created;
    },

    custom_text_update: (args) => {
        const store = getMockStore();
        const text = requireText(args?.id);
        const baseRev = readArg<number>(args, 'baseRevision', 'base_revision', text.revision);
        if (baseRev !== text.revision) {
            throw new Error(
                `Edit conflict: current revision is ${text.revision}, but base revision was ${baseRev}`,
            );
        }
        const body = args?.body as string;
        const ts = nowIso();
        const bodyChanged = text.body !== body;
        text.title = args?.title as string;
        text.body = body;
        text.word_count = countWords(body);
        text.char_count = body.length;
        text.updated_at = ts;
        if (bodyChanged) {
            text.revision += 1;
            const list = store.customTextRevisions.get(text.id) ?? [];
            list.push({ revision_number: text.revision, body, created_at: ts });
            store.customTextRevisions.set(text.id, list);
        }
        return text;
    },

    custom_text_delete: (args) => {
        const store = getMockStore();
        const id = args?.id as string;
        store.customTexts = store.customTexts.filter((t) => t.id !== id);
        store.customTextRevisions.delete(id);
    },

    custom_text_duplicate: (args) => {
        const store = getMockStore();
        const existing = requireText(args?.id);
        const ts = nowIso();
        const copy: CustomTextDetail = {
            ...existing,
            id: `mock-ct-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: `${existing.title} (copy)`,
            created_at: ts,
            updated_at: ts,
            revision: 1,
        };
        store.customTexts.unshift(copy);
        store.customTextRevisions.set(copy.id, [
            { revision_number: 1, body: copy.body, created_at: ts },
        ]);
        return copy;
    },

    custom_text_revisions: (args) => {
        const store = getMockStore();
        const id = args?.id as string;
        const text = store.customTexts.find((t) => t.id === id);
        const snapshots =
            store.customTextRevisions.get(id) ??
            (text ? [{ revision_number: text.revision, body: text.body, created_at: text.updated_at }] : []);
        const list: TextRevision[] = [];
        let prevBody: string | null = null;
        for (const snap of snapshots) {
            const diff = prevBody === null ? null : computeMockLineDiff(prevBody, snap.body);
            list.push({
                revision_number: snap.revision_number,
                created_at: snap.created_at,
                word_count: countWords(snap.body),
                char_count: snap.body.length,
                preview: snap.body.slice(0, 100),
                additions: diff ? diff.additions : snap.body ? snap.body.split('\n').length : 0,
                deletions: diff ? diff.deletions : 0,
            });
            prevBody = snap.body;
        }
        list.reverse();
        return list.slice(0, 20);
    },

    custom_text_revision_diff: (args) => {
        const store = getMockStore();
        const id = args?.id as string;
        const targetRev = readArg(args, 'targetRevision', 'target_revision', 1);
        const rawBase = readArg<number | null>(args, 'baseRevision', 'base_revision', null);
        const baseRev = rawBase ?? Math.max(0, targetRev - 1);
        const text = store.customTexts.find((t) => t.id === id);
        const snapshots =
            store.customTextRevisions.get(id) ??
            (text ? [{ revision_number: text.revision, body: text.body, created_at: text.updated_at }] : []);
        const targetBody =
            snapshots.find((s) => s.revision_number === targetRev)?.body ?? text?.body ?? '';
        const baseBody =
            baseRev === 0
                ? ''
                : baseRev === targetRev
                  ? targetBody
                  : (snapshots.find((s) => s.revision_number === baseRev)?.body ?? '');
        const { lines, additions, deletions, equal } = computeMockLineDiff(baseBody, targetBody);
        const diff: RevisionDiffResult = {
            target_revision: targetRev,
            base_revision: baseRev,
            additions,
            deletions,
            equal,
            lines,
            raw_diff: formatMockUnifiedDiff(text?.title ?? id, baseRev, targetRev, lines),
        };
        return diff;
    },

    custom_text_restore: (args) => {
        const store = getMockStore();
        const text = requireText(args?.id);
        const revNum = readArg(args, 'revisionNumber', 'revision_number', 1);
        const snapshots = store.customTextRevisions.get(text.id) ?? [];
        const targetBody = snapshots.find((s) => s.revision_number === revNum)?.body ?? text.body;
        if (targetBody !== text.body) {
            const ts = nowIso();
            text.body = targetBody;
            text.word_count = countWords(targetBody);
            text.char_count = targetBody.length;
            text.revision += 1;
            text.updated_at = ts;
            snapshots.push({ revision_number: text.revision, body: targetBody, created_at: ts });
            store.customTextRevisions.set(text.id, snapshots);
        }
        return text;
    },

    custom_text_mark_used: () => undefined,

    custom_text_export: (args) =>
        getMockStore().customTexts.find((t) => t.id === args?.id)?.body ?? '',

    custom_text_export_to_file: (args) => {
        const result: ExportFileResult = {
            success: true,
            path: readArg(args, 'destinationPath', 'destination_path', 'mock_export.txt'),
        };
        return result;
    },
};
