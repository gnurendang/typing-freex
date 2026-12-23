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

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  findReusablePermissionEscalations,
  parseWorkflowPermissions,
} from '../../scripts/ci/lib/workflow-permissions.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');

describe('lib/workflow-permissions.mjs (GitHub Actions static permission validator)', () => {
  it('catches the exact Run 51360189140 escalation (nested contents: write inside callee called with contents: read)', () => {
    const workflows = new Map([
      [
        '.github/workflows/release.yml',
        `
name: Release
permissions:
  contents: read
jobs:
  macos-release:
    permissions:
      contents: read
      actions: write
    uses: ./.github/workflows/macos-release.yml
`,
      ],
      [
        '.github/workflows/macos-release.yml',
        `
name: macOS Release
permissions:
  contents: read
  actions: write
jobs:
  resolve-and-build-macos:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
      actions: write
    steps: []
  attach-macos-assets:
    if: github.event_name == 'workflow_dispatch'
    runs-on: ubuntu-24.04
    permissions:
      contents: write
    steps: []
`,
      ],
    ]);

    const violations = findReusablePermissionEscalations(workflows);
    expect(violations).toHaveLength(1);
    expect(violations[0]).toMatchObject({
      callerPath: '.github/workflows/release.yml',
      callerJobId: 'macos-release',
      calleePath: '.github/workflows/macos-release.yml',
      nestedJobId: 'attach-macos-assets',
    });
    expect(violations[0].message).toContain("requests 'contents: write'");
    expect(violations[0].message).toContain("only allows 'contents: read'");
  });

  it('treats omitted scopes inside an explicit permissions map as none', () => {
    const workflows = new Map([
      [
        '.github/workflows/caller.yml',
        `
permissions:
  contents: read
jobs:
  call-child:
    uses: ./.github/workflows/child.yml
`,
      ],
      [
        '.github/workflows/child.yml',
        `
permissions:
  contents: read
  actions: write
jobs:
  build:
    runs-on: ubuntu-24.04
    steps: []
`,
      ],
    ]);

    const violations = findReusablePermissionEscalations(workflows);
    expect(violations).toHaveLength(1);
    expect(violations[0].message).toContain("requests 'actions: write'");
    expect(violations[0].message).toContain("only allows 'actions: none'");
  });

  it('passes when Option A splits attach-macos-assets into a sibling job', () => {
    const workflows = new Map([
      [
        '.github/workflows/release.yml',
        `
permissions:
  contents: read
jobs:
  macos-release:
    permissions:
      contents: read
      actions: write
    uses: ./.github/workflows/macos-release.yml
`,
      ],
      [
        '.github/workflows/macos-attach-release.yml',
        `
permissions:
  contents: read
jobs:
  build-macos:
    permissions:
      contents: read
      actions: write
    uses: ./.github/workflows/macos-release.yml
  attach-macos-assets:
    needs: [build-macos]
    runs-on: ubuntu-24.04
    permissions:
      contents: write
    steps: []
`,
      ],
      [
        '.github/workflows/macos-release.yml',
        `
permissions:
  contents: read
  actions: write
jobs:
  resolve-and-build-macos:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
      actions: write
    steps: []
`,
      ],
    ]);

    expect(findReusablePermissionEscalations(workflows)).toEqual([]);
  });

  it('parses inline flow maps and read-all/write-all shorthands', () => {
    const flow = parseWorkflowPermissions(`
permissions: { contents: read, actions: write }
jobs:
  a:
    permissions: read-all
    uses: ./.github/workflows/b.yml
`);
    expect(flow.topLevel).toEqual({ kind: 'map', scopes: { contents: 'read', actions: 'write' } });
    expect(flow.jobs.get('a')?.permissions).toEqual({ kind: 'all', level: 'read' });
  });

  it('detects transitive escalations across nested reusable workflows (A -> B -> C)', () => {
    const workflows = new Map([
      [
        '.github/workflows/a.yml',
        `
permissions:
  contents: read
jobs:
  run-b:
    uses: ./.github/workflows/b.yml
`,
      ],
      [
        '.github/workflows/b.yml',
        `
permissions:
  contents: read
jobs:
  run-c:
    uses: ./.github/workflows/c.yml
`,
      ],
      [
        '.github/workflows/c.yml',
        `
permissions:
  contents: read
jobs:
  mutate:
    runs-on: ubuntu-24.04
    permissions:
      contents: write
    steps: []
`,
      ],
    ]);

    const violations = findReusablePermissionEscalations(workflows);
    expect(violations).toHaveLength(2);
    expect(violations.map((v) => `${v.callerPath}->${v.calleePath}#${v.nestedJobId}`)).toEqual([
      '.github/workflows/a.yml->.github/workflows/c.yml#mutate',
      '.github/workflows/b.yml->.github/workflows/c.yml#mutate',
    ]);
  });

  it('passes cleanly on all live .github/workflows/*.yml files in this repository', () => {
    const wfDir = path.join(ROOT, '.github/workflows');
    const files = fs
      .readdirSync(wfDir)
      .filter((name) => name.endsWith('.yml') || name.endsWith('.yaml'))
      .sort();
    const map = new Map<string, string>();
    for (const file of files) {
      map.set(path.join('.github/workflows', file), fs.readFileSync(path.join(wfDir, file), 'utf8'));
    }
    expect(findReusablePermissionEscalations(map)).toEqual([]);
  });
});
