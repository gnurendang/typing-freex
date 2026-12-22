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

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  extractChangelogSectionRaw,
  parseCurrentChangelog,
  parseInlineChangelogSegments,
} from '../../src/core/app/changelog-parser.js';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

const SAMPLE_CHANGELOG = `# Changelog

## [Unreleased]

### Added
- **Draft Feature**:
  - Pending \`alpha\` item.

## [0.1.40] - 2026-12-30

### Changed
- Should never match version 0.1.4.

## [0.1.4] - 2026-12-23

### Added
- **Single-Version Notes**:
  - Reads \`CHANGELOG.md\` directly.
  - Neutralizes <script>alert(1)</script> as plain text.

### Fixed
- Handles CRLF & unclosed **bold or \`code safely.
`;

describe('Single-Version CHANGELOG.md Parser', () => {
  it('extracts only the exact matching SemVer section without prefix collisions', () => {
    const payload = parseCurrentChangelog(SAMPLE_CHANGELOG, 'v0.1.4');

    expect(payload.requestedVersion).toBe('0.1.4');
    expect(payload.resolvedHeading).toBe('0.1.4');
    expect(payload.source).toBe('version');
    expect(payload.date).toBe('2026-12-23');
    expect(payload.groups.map((g) => g.heading)).toEqual(['Added', 'Fixed']);

    const addedRoot = payload.groups[0]?.items[0];
    expect(addedRoot?.segments).toEqual([
      { kind: 'strong', text: 'Single-Version Notes' },
      { kind: 'text', text: ':' },
    ]);
    expect(addedRoot?.children).toHaveLength(2);
    expect(addedRoot?.children[0]?.segments).toEqual([
      { kind: 'text', text: 'Reads ' },
      { kind: 'code', text: 'CHANGELOG.md' },
      { kind: 'text', text: ' directly.' },
    ]);
    // Raw HTML tags stay literal plain text nodes (zero XSS surface)
    expect(addedRoot?.children[1]?.segments).toEqual([
      { kind: 'text', text: 'Neutralizes <script>alert(1)</script> as plain text.' },
    ]);
  });

  it('falls back to [Unreleased] when the requested version heading is absent', () => {
    const payload = parseCurrentChangelog(SAMPLE_CHANGELOG, '0.9.9');

    expect(payload.requestedVersion).toBe('0.9.9');
    expect(payload.resolvedHeading).toBe('Unreleased');
    expect(payload.source).toBe('unreleased');
    expect(payload.date).toBeNull();
    expect(payload.groups.map((g) => g.heading)).toEqual(['Added']);
  });

  it('returns source="empty" when neither the version nor [Unreleased] exists', () => {
    const raw = extractChangelogSectionRaw('# Changelog\n\n## [0.1.0] - 2026-09-30\n\n- Old\n', '2.0.0');
    expect(raw.source).toBe('empty');
    expect(raw.body).toBe('');

    const payload = parseCurrentChangelog('# Changelog\n', '2.0.0');
    expect(payload.source).toBe('empty');
    expect(payload.groups).toEqual([]);
  });

  it('handles CRLF line endings, nested depth >= 2, and unclosed inline delimiters', () => {
    const crlf = SAMPLE_CHANGELOG.replace(/\n/g, '\r\n');
    const payload = parseCurrentChangelog(crlf, '0.1.4');
    expect(payload.source).toBe('version');
    expect(payload.groups).toHaveLength(2);

    const segments = parseInlineChangelogSegments('Unclosed **bold and `code marker');
    expect(segments).toEqual([{ kind: 'text', text: 'Unclosed **bold and `code marker' }]);
  });

  it('parses the repository CHANGELOG.md cleanly for the current package.json version', () => {
    const pkg = JSON.parse(readFileSync(resolve(ROOT_DIR, 'package.json'), 'utf8')) as {
      version: string;
    };
    const changelogMd = readFileSync(resolve(ROOT_DIR, 'CHANGELOG.md'), 'utf8');
    const payload = parseCurrentChangelog(changelogMd, pkg.version);

    expect(payload.requestedVersion).toBe(pkg.version);
    expect(['version', 'unreleased']).toContain(payload.source);
    expect(payload.groups.length).toBeGreaterThan(0);
    // Ensure parser never bundles multiple historical version sections together
    if (payload.source === 'version') {
      expect(payload.resolvedHeading).toBe(pkg.version);
    } else {
      expect(payload.resolvedHeading.toLowerCase()).toBe('unreleased');
    }
  });
});
