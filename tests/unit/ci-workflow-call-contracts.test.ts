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
  findWorkflowCallContractViolations,
  parseReusableWorkflowCalls,
  parseWorkflowTriggerInputs,
} from '../../scripts/ci/lib/workflow-call-contracts.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');

describe('lib/workflow-call-contracts.mjs (GitHub Actions reusable input validator)', () => {
  it('catches the exact Run 51442411271 failure (workflow_dispatch number forwarded raw to workflow_call number)', () => {
    const workflows = new Map([
      [
        '.github/workflows/macos-attach-release.yml',
        `
name: macOS Attach to Release
on:
  workflow_dispatch:
    inputs:
      max_parallel:
        type: number
        default: 4
      max_waves:
        type: number
        default: 3
      wave_cooldown_seconds:
        type: number
        default: 60
      build_arm64:
        type: boolean
        default: true
jobs:
  build-macos:
    uses: ./.github/workflows/macos-release.yml
    with:
      max_parallel: \${{ inputs.max_parallel }}
      max_waves: \${{ inputs.max_waves }}
      wave_cooldown_seconds: \${{ inputs.wave_cooldown_seconds }}
      build_arm64: \${{ inputs.build_arm64 }}
`,
      ],
      [
        '.github/workflows/macos-release.yml',
        `
name: macOS Release
on:
  workflow_call:
    inputs:
      max_parallel:
        type: number
        default: 4
      max_waves:
        type: number
        default: 1
      wave_cooldown_seconds:
        type: number
        default: 60
      build_arm64:
        type: boolean
        default: true
jobs:
  build:
    runs-on: ubuntu-24.04
    steps: []
`,
      ],
    ]);

    const violations = findWorkflowCallContractViolations(workflows);
    expect(violations).toHaveLength(3);
    expect(violations.map((v) => `${v.inputKey}:${v.code}`)).toEqual([
      'max_parallel:dispatch_number_uncoerced',
      'max_waves:dispatch_number_uncoerced',
      'wave_cooldown_seconds:dispatch_number_uncoerced',
    ]);
  });

  it('passes when numeric dispatch inputs are coerced with fromJSON(format(...)) and non-empty fallback', () => {
    const workflows = new Map([
      [
        '.github/workflows/caller.yml',
        `
on:
  workflow_dispatch:
    inputs:
      max_parallel:
        type: number
        default: 4
      wave_cooldown_seconds:
        type: number
        default: 0
      build_arm64:
        type: boolean
        default: true
jobs:
  build:
    uses: ./.github/workflows/callee.yml
    with:
      max_parallel: \${{ fromJSON(format('{0}', inputs.max_parallel) || '4') }}
      wave_cooldown_seconds: \${{ fromJSON(format('{0}', inputs.wave_cooldown_seconds) || '0') }}
      build_arm64: \${{ inputs.build_arm64 }}
`,
      ],
      [
        '.github/workflows/callee.yml',
        `
on:
  workflow_call:
    inputs:
      max_parallel:
        type: number
        default: 4
      wave_cooldown_seconds:
        type: number
        default: 60
      build_arm64:
        type: boolean
        default: true
jobs:
  run:
    runs-on: ubuntu-24.04
    steps: []
`,
      ],
    ]);

    expect(findWorkflowCallContractViolations(workflows)).toEqual([]);
  });

  it('rejects bare fromJSON(inputs.x) without fallback and invalid numeric fallback literals', () => {
    const workflows = new Map([
      [
        '.github/workflows/caller.yml',
        `
on:
  workflow_dispatch:
    inputs:
      max_waves:
        type: number
      cooldown:
        type: number
jobs:
  call:
    uses: ./.github/workflows/callee.yml
    with:
      max_waves: \${{ fromJSON(inputs.max_waves) }}
      cooldown: \${{ fromJSON(format('{0}', inputs.cooldown) || 'abc') }}
`,
      ],
      [
        '.github/workflows/callee.yml',
        `
on:
  workflow_call:
    inputs:
      max_waves:
        type: number
      cooldown:
        type: number
jobs:
  run:
    runs-on: ubuntu-24.04
    steps: []
`,
      ],
    ]);

    const violations = findWorkflowCallContractViolations(workflows);
    expect(violations.map((v) => `${v.inputKey}:${v.code}`)).toEqual([
      'max_waves:fromjson_missing_fallback',
      'cooldown:fromjson_invalid_number_fallback',
    ]);
  });

  it('rejects unsupported workflow_call input types (choice, environment)', () => {
    const workflows = new Map([
      [
        '.github/workflows/callee.yml',
        `
on:
  workflow_call:
    inputs:
      mode:
        type: choice
      env_name:
        type: environment
jobs:
  run:
    runs-on: ubuntu-24.04
    steps: []
`,
      ],
    ]);

    const violations = findWorkflowCallContractViolations(workflows);
    expect(violations.map((v) => `${v.inputKey}:${v.code}`)).toEqual([
      'mode:unsupported_workflow_call_type',
      'env_name:unsupported_workflow_call_type',
    ]);
  });

  it('rejects literal mismatches, choice/event string forwarding, unknown keys, and missing required inputs', () => {
    const workflows = new Map([
      [
        '.github/workflows/caller.yml',
        `
on:
  workflow_dispatch:
    inputs:
      level:
        type: choice
      flag:
        type: boolean
jobs:
  call:
    uses: ./.github/workflows/callee.yml
    with:
      num_from_str: '4'
      bool_from_num: 1
      num_from_bool: true
      num_from_choice: \${{ inputs.level }}
      bool_from_event: \${{ github.event.inputs.flag }}
      typo_key: 'x'
`,
      ],
      [
        '.github/workflows/callee.yml',
        `
on:
  workflow_call:
    inputs:
      num_from_str:
        type: number
      bool_from_num:
        type: boolean
      num_from_bool:
        type: number
      num_from_choice:
        type: number
      bool_from_event:
        type: boolean
      needed:
        type: string
        required: true
jobs:
  run:
    runs-on: ubuntu-24.04
    steps: []
`,
      ],
    ]);

    const violations = findWorkflowCallContractViolations(workflows);
    expect(violations.map((v) => `${v.inputKey}:${v.code}`)).toEqual([
      'num_from_str:literal_type_mismatch',
      'bool_from_num:literal_type_mismatch',
      'num_from_bool:literal_type_mismatch',
      'num_from_choice:dispatch_string_to_typed',
      'bool_from_event:dispatch_string_to_typed',
      'typo_key:unknown_input',
      'needed:missing_required_input',
    ]);
  });

  it('handles inline comments outside quotes and preserves empty string defaults as hasDefault=true', () => {
    const parsed = parseWorkflowTriggerInputs(`
on:
  workflow_call:
    inputs:
      tag:
        type: string # inline comment
        required: true
        default: '' # empty default still counts as defaulted
`);
    expect(parsed.workflowCall.get('tag')).toEqual({
      type: 'string',
      required: true,
      hasDefault: true,
      defaultValue: "''",
    });

    const calls = parseReusableWorkflowCalls(`
jobs:
  deploy:
    uses: ./.github/workflows/callee.yml
    with:
      note: 'contains # hash' # trailing comment
`);
    expect(calls[0].withEntries).toEqual([
      { key: 'note', rawValue: "'contains # hash'", line: 6 },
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
    expect(findWorkflowCallContractViolations(map)).toEqual([]);
  });
});
