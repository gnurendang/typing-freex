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
 * Pure headless single-version CHANGELOG.md parser (Keep a Changelog format).
 * Zero imports: safe across Vite build, Vitest, ESLint `core`, and `svelte-check`.
 * Emits typed inline segments (`text` | `strong` | `code`) so UI renders declaratively
 * without `{@html}` or `innerHTML`.
 */

export type ChangelogInlineSegment =
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'strong'; readonly text: string }
  | { readonly kind: 'code'; readonly text: string };

export interface ChangelogEntryItem {
  readonly segments: readonly ChangelogInlineSegment[];
  readonly children: readonly ChangelogEntryItem[];
}

export interface ChangelogSectionGroup {
  readonly heading: string;
  readonly items: readonly ChangelogEntryItem[];
}

export type ChangelogSectionSource = 'version' | 'unreleased' | 'empty';

export interface CurrentChangelogPayload {
  readonly requestedVersion: string;
  readonly resolvedHeading: string;
  readonly source: ChangelogSectionSource;
  readonly date: string | null;
  readonly groups: readonly ChangelogSectionGroup[];
}

export interface RawChangelogSection {
  readonly resolvedHeading: string;
  readonly source: ChangelogSectionSource;
  readonly date: string | null;
  readonly body: string;
}

const SECTION_HEADING_RE = /^## \[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?\s*$/;
const SUBSECTION_HEADING_RE = /^###\s+(.+?)\s*$/;
const BULLET_LINE_RE = /^(\s*)[-*]\s+(.*)$/;

function normalizeVersionToken(raw: string): string {
  return raw.trim().replace(/^v+/i, '');
}

function stripHtmlComments(input: string): string {
  return input.replace(/<!--[\s\S]*?-->/g, '');
}

function findSectionByHeading(
  lines: readonly string[],
  targetHeading: string,
  caseInsensitive: boolean,
): { heading: string; date: string | null; body: string } | null {
  const normalizedTarget = caseInsensitive ? targetHeading.toLowerCase() : targetHeading;
  let foundIndex = -1;
  let resolvedHeading = '';
  let resolvedDate: string | null = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const match = SECTION_HEADING_RE.exec(line);
    if (!match) continue;
    const rawHeading = (match[1] ?? '').trim();
    const candidate = caseInsensitive ? rawHeading.toLowerCase() : rawHeading;
    if (candidate === normalizedTarget) {
      foundIndex = i;
      resolvedHeading = rawHeading;
      resolvedDate = match[2] ?? null;
      break;
    }
  }

  if (foundIndex < 0) return null;

  const bodyLines: string[] = [];
  for (let i = foundIndex + 1; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (SECTION_HEADING_RE.test(line)) break;
    bodyLines.push(line);
  }

  const body = bodyLines.join('\n').trim();
  if (body.length === 0) return null;

  return { heading: resolvedHeading, date: resolvedDate, body };
}

/**
 * Extracts the raw Markdown body for the requested SemVer version from `CHANGELOG.md`.
 * Mirrors `scripts/ci/extract-changelog.sh`: exact `## [X.Y.Z]` match first, then
 * falls back to `## [Unreleased]`, or returns `source: 'empty'`.
 */
export function extractChangelogSectionRaw(
  markdown: string,
  rawVersion: string,
): RawChangelogSection {
  const normalizedVersion = normalizeVersionToken(rawVersion);
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');

  if (normalizedVersion.length > 0) {
    const exact = findSectionByHeading(lines, normalizedVersion, false);
    if (exact) {
      return {
        resolvedHeading: exact.heading,
        source: 'version',
        date: exact.date,
        body: exact.body,
      };
    }
  }

  const unreleased = findSectionByHeading(lines, 'Unreleased', true);
  if (unreleased) {
    return {
      resolvedHeading: unreleased.heading,
      source: 'unreleased',
      date: null,
      body: unreleased.body,
    };
  }

  return {
    resolvedHeading: '',
    source: 'empty',
    date: null,
    body: '',
  };
}

function pushTextSegment(target: ChangelogInlineSegment[], text: string): void {
  if (text.length === 0) return;
  const last = target[target.length - 1];
  if (last && last.kind === 'text') {
    target[target.length - 1] = { kind: 'text', text: last.text + text };
    return;
  }
  target.push({ kind: 'text', text });
}

/**
 * Linear O(n) inline tokenizer supporting `` `code` `` and `**strong**`.
 * Unclosed delimiters and raw HTML tags stay literal plain text.
 */
export function parseInlineChangelogSegments(raw: string): ChangelogInlineSegment[] {
  const segments: ChangelogInlineSegment[] = [];
  let cursor = 0;

  while (cursor < raw.length) {
    const ch = raw[cursor];

    if (ch === '`') {
      const end = raw.indexOf('`', cursor + 1);
      if (end > cursor + 1) {
        segments.push({ kind: 'code', text: raw.slice(cursor + 1, end) });
        cursor = end + 1;
        continue;
      }
    }

    if (ch === '*' && raw[cursor + 1] === '*') {
      const end = raw.indexOf('**', cursor + 2);
      if (end > cursor + 2) {
        segments.push({ kind: 'strong', text: raw.slice(cursor + 2, end) });
        cursor = end + 2;
        continue;
      }
    }

    const nextTick = raw.indexOf('`', cursor + 1);
    const nextBold = raw.indexOf('**', cursor + 1);
    let nextSpecial = raw.length;
    if (nextTick >= 0 && nextTick < nextSpecial) nextSpecial = nextTick;
    if (nextBold >= 0 && nextBold < nextSpecial) nextSpecial = nextBold;

    pushTextSegment(segments, raw.slice(cursor, nextSpecial));
    cursor = nextSpecial;
  }

  return segments;
}

interface MutableEntryNode {
  segments: ChangelogInlineSegment[];
  children: MutableEntryNode[];
}

function freezeEntryNode(node: MutableEntryNode): ChangelogEntryItem {
  return {
    segments: node.segments,
    children: node.children.map(freezeEntryNode),
  };
}

function measureIndentWidth(ws: string): number {
  let width = 0;
  for (let i = 0; i < ws.length; i += 1) {
    width += ws[i] === '\t' ? 2 : 1;
  }
  return width;
}

/**
 * Parses a single version section body into `### Heading` groups with nested bullet trees.
 */
export function parseChangelogBodyGroups(body: string): ChangelogSectionGroup[] {
  const cleaned = stripHtmlComments(body).replace(/\r\n?/g, '\n');
  const lines = cleaned.split('\n');

  const groups: ChangelogSectionGroup[] = [];
  let currentHeading = '';
  let rootItems: MutableEntryNode[] = [];
  let stack: Array<{ indent: number; node: MutableEntryNode }> = [];

  const flushGroup = () => {
    if (rootItems.length > 0) {
      groups.push({
        heading: currentHeading,
        items: rootItems.map(freezeEntryNode),
      });
    }
    rootItems = [];
    stack = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.length === 0) continue;

    const subMatch = SUBSECTION_HEADING_RE.exec(trimmed);
    if (subMatch) {
      flushGroup();
      currentHeading = (subMatch[1] ?? '').trim();
      continue;
    }

    const bulletMatch = BULLET_LINE_RE.exec(rawLine);
    if (bulletMatch) {
      const indent = measureIndentWidth(bulletMatch[1] ?? '');
      const text = (bulletMatch[2] ?? '').trim();
      if (text.length === 0) continue;

      const node: MutableEntryNode = {
        segments: parseInlineChangelogSegments(text),
        children: [],
      };

      while (stack.length > 0 && (stack[stack.length - 1]?.indent ?? 0) >= indent) {
        stack.pop();
      }

      const parent = stack[stack.length - 1]?.node;
      if (parent) {
        parent.children.push(node);
      } else {
        rootItems.push(node);
      }
      stack.push({ indent, node });
      continue;
    }

    // Continuation line or standalone prose inside a section
    const active = stack[stack.length - 1]?.node;
    if (active) {
      const tailSegments = parseInlineChangelogSegments(` ${trimmed}`);
      for (const seg of tailSegments) {
        if (seg.kind === 'text') {
          pushTextSegment(active.segments, seg.text);
        } else {
          active.segments.push(seg);
        }
      }
    } else {
      const proseNode: MutableEntryNode = {
        segments: parseInlineChangelogSegments(trimmed),
        children: [],
      };
      rootItems.push(proseNode);
    }
  }

  flushGroup();
  return groups;
}

/**
 * Extracts and parses only the active version's changelog section from `CHANGELOG.md`.
 */
export function parseCurrentChangelog(
  markdown: string,
  rawVersion: string,
): CurrentChangelogPayload {
  const requestedVersion = normalizeVersionToken(rawVersion) || '0.0.0';
  const section = extractChangelogSectionRaw(markdown, requestedVersion);

  if (section.source === 'empty') {
    return {
      requestedVersion,
      resolvedHeading: '',
      source: 'empty',
      date: null,
      groups: [],
    };
  }

  const groups = parseChangelogBodyGroups(section.body);
  if (groups.length === 0) {
    return {
      requestedVersion,
      resolvedHeading: '',
      source: 'empty',
      date: null,
      groups: [],
    };
  }

  return {
    requestedVersion,
    resolvedHeading: section.resolvedHeading,
    source: section.source,
    date: section.date,
    groups,
  };
}
