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
 * Pure zero-dependency GitHub Actions reusable-workflow permission subset validator.
 * Mirrors GitHub Actions' static validation rule: caller -> callee permissions may only
 * be maintained or downgraded across ALL nested jobs (regardless of runtime `if:` guards).
 *
 * Shared by `scripts/ci/verify-workflows.mjs` and `tests/unit/ci-workflow-permissions.test.ts`.
 */

const LEVEL_RANK = {
  none: 0,
  read: 1,
  write: 2,
};

const KNOWN_SCOPES = [
  'actions',
  'artifact-metadata',
  'attestations',
  'checks',
  'contents',
  'deployments',
  'id-token',
  'issues',
  'models',
  'packages',
  'pages',
  'pull-requests',
  'repository-projects',
  'security-events',
  'statuses',
];

function stripComment(line) {
  const hashIdx = line.indexOf('#');
  return hashIdx >= 0 ? line.slice(0, hashIdx) : line;
}

function unquote(value) {
  return value.trim().replace(/^['"]|['"]$/g, '');
}

/**
 * Parses a GitHub Actions `permissions:` value (scalar shorthand, inline flow map, or block map).
 * Returns:
 *   - `{ kind: 'all', level: 'read' | 'write' | 'none' }`
 *   - `{ kind: 'map', scopes: Record<string, 'none' | 'read' | 'write'> }`
 * @param {string} inlineValue
 * @param {string[]} blockLines
 */
function parsePermissionsValue(inlineValue, blockLines) {
  const trimmed = unquote(stripComment(inlineValue));
  if (trimmed === 'read-all') return { kind: 'all', level: 'read' };
  if (trimmed === 'write-all') return { kind: 'all', level: 'write' };
  if (trimmed === '{}') return { kind: 'all', level: 'none' };

  const scopes = {};
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return { kind: 'all', level: 'none' };
    for (const part of inner.split(',')) {
      const match = part.match(/^\s*([A-Za-z0-9_-]+)\s*:\s*([A-Za-z0-9_'"-]+)\s*$/);
      if (match) {
        const level = unquote(match[2]);
        if (level in LEVEL_RANK) scopes[match[1]] = level;
      }
    }
    return { kind: 'map', scopes };
  }

  for (const rawLine of blockLines) {
    const clean = stripComment(rawLine).trim();
    if (!clean) continue;
    const match = clean.match(/^([A-Za-z0-9_-]+)\s*:\s*([A-Za-z0-9_'"-]+)\s*$/);
    if (match) {
      const level = unquote(match[2]);
      if (level in LEVEL_RANK) scopes[match[1]] = level;
    }
  }
  return { kind: 'map', scopes };
}

function collectIndentedBlock(lines, startIndex, parentIndent) {
  const block = [];
  let i = startIndex;
  while (i < lines.length) {
    const raw = lines[i];
    const noComment = stripComment(raw).trim();
    if (!noComment) {
      i += 1;
      continue;
    }
    const indent = raw.match(/^(\s*)/)[1].length;
    if (indent <= parentIndent) break;
    block.push(raw);
    i += 1;
  }
  return { block, nextIndex: i };
}

/**
 * Parses top-level `permissions:` and per-job `{ usesPath, permissions }` from a workflow YAML string.
 * @param {string} yamlText
 * @returns {{
 *   topLevel: ReturnType<typeof parsePermissionsValue> | null,
 *   jobs: Map<string, { usesPath: string | null, permissions: ReturnType<typeof parsePermissionsValue> | null }>
 * }}
 */
export function parseWorkflowPermissions(yamlText) {
  const lines = String(yamlText ?? '').split(/\r?\n/);
  let topLevel = null;
  const jobs = new Map();

  let inJobs = false;
  let jobsIndent = -1;
  let jobIndent = -1;
  let currentJobId = null;

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const clean = stripComment(raw).trim();
    if (!clean) continue;
    const indent = raw.match(/^(\s*)/)[1].length;

    if (!inJobs) {
      if (indent === 0) {
        const permMatch = clean.match(/^permissions\s*:\s*(.*)$/);
        if (permMatch) {
          const { block, nextIndex } = collectIndentedBlock(lines, i + 1, indent);
          topLevel = parsePermissionsValue(permMatch[1], block);
          i = nextIndex - 1;
          continue;
        }
        if (clean === 'jobs:') {
          inJobs = true;
          jobsIndent = indent;
        }
      }
      continue;
    }

    if (indent <= jobsIndent) {
      inJobs = false;
      currentJobId = null;
      i -= 1;
      continue;
    }

    if (jobIndent === -1 || indent === jobIndent) {
      jobIndent = indent;
      const jm = clean.match(/^([A-Za-z0-9_-]+)\s*:/);
      if (jm) {
        currentJobId = jm[1];
        jobs.set(currentJobId, { usesPath: null, permissions: null });
      }
      continue;
    }

    if (!currentJobId) continue;
    const job = jobs.get(currentJobId);
    const directChildIndent = jobIndent + 2;
    if (indent > directChildIndent) continue;

    const usesMatch = clean.match(/^uses\s*:\s*\.\/(\.github\/workflows\/[^\s#]+\.ya?ml)\b/);
    if (usesMatch) {
      job.usesPath = usesMatch[1];
      continue;
    }

    const permMatch = clean.match(/^permissions\s*:\s*(.*)$/);
    if (permMatch) {
      const { block, nextIndex } = collectIndentedBlock(lines, i + 1, indent);
      job.permissions = parsePermissionsValue(permMatch[1], block);
      i = nextIndex - 1;
    }
  }

  return { topLevel, jobs };
}

/**
 * Returns numeric rank (0=none, 1=read, 2=write) for a scope inside an explicit permissions spec.
 * Per GitHub Actions rules, any scope omitted from an explicit map defaults to `none` (0).
 * @param {ReturnType<typeof parsePermissionsValue>} perms
 * @param {string} scope
 */
export function getPermissionRank(perms, scope) {
  if (perms.kind === 'all') return LEVEL_RANK[perms.level];
  const level = perms.scopes[scope] ?? 'none';
  return LEVEL_RANK[level];
}

function rankToLabel(rank) {
  if (rank === 2) return 'write';
  if (rank === 1) return 'read';
  return 'none';
}

function diffPermissions(granted, required, contextLabel) {
  const issues = [];
  if (!granted || !required) return issues;

  if (required.kind === 'all') {
    const reqRank = LEVEL_RANK[required.level];
    if (reqRank === 0) return issues;
    if (granted.kind === 'all') {
      const grantRank = LEVEL_RANK[granted.level];
      if (grantRank < reqRank) {
        issues.push(
          `${contextLabel} requests '${required.level}-all', but caller only allows '${granted.level}-all'.`,
        );
      }
      return issues;
    }
    const scopesToCheck = new Set([...KNOWN_SCOPES, ...Object.keys(granted.scopes)]);
    for (const scope of scopesToCheck) {
      const grantRank = getPermissionRank(granted, scope);
      if (grantRank < reqRank) {
        issues.push(
          `${contextLabel} requests '${scope}: ${required.level}', but caller only allows '${scope}: ${rankToLabel(grantRank)}'.`,
        );
      }
    }
    return issues;
  }

  for (const [scope, level] of Object.entries(required.scopes)) {
    const reqRank = LEVEL_RANK[level];
    const grantRank = getPermissionRank(granted, scope);
    if (grantRank < reqRank) {
      issues.push(
        `${contextLabel} requests '${scope}: ${level}', but caller only allows '${scope}: ${rankToLabel(grantRank)}'.`,
      );
    }
  }
  return issues;
}

/**
 * Checks every reusable `workflow_call` across a map of `{ workflowPath -> yamlText }`.
 * Flags any callee top-level or nested job permission that exceeds the caller job's effective
 * permissions (ignoring runtime `if:` guards, matching GitHub Actions static validation).
 * @param {Map<string, string>} workflowTextByPath
 * @returns {Array<{ callerPath: string, callerJobId: string, calleePath: string, nestedJobId: string | null, message: string }>}
 */
export function findReusablePermissionEscalations(workflowTextByPath) {
  const parsedByPath = new Map();
  for (const [wfPath, text] of workflowTextByPath.entries()) {
    parsedByPath.set(wfPath, parseWorkflowPermissions(text));
  }

  const violations = [];

  const checkCallee = (callerPath, callerJobId, effectiveGranted, calleePath, visited) => {
    if (visited.has(calleePath)) return;
    const callee = parsedByPath.get(calleePath);
    if (!callee || !effectiveGranted) return;

    const nextVisited = new Set(visited);
    nextVisited.add(calleePath);

    if (callee.topLevel) {
      const topIssues = diffPermissions(
        effectiveGranted,
        callee.topLevel,
        `Callee '${calleePath}' (top-level)`,
      );
      for (const message of topIssues) {
        violations.push({ callerPath, callerJobId, calleePath, nestedJobId: null, message });
      }
    }

    for (const [nestedJobId, nestedJob] of callee.jobs.entries()) {
      const nestedRequired = nestedJob.permissions ?? callee.topLevel;
      if (nestedJob.permissions) {
        const jobIssues = diffPermissions(
          effectiveGranted,
          nestedJob.permissions,
          `Callee '${calleePath}' nested job '${nestedJobId}'`,
        );
        for (const message of jobIssues) {
          violations.push({ callerPath, callerJobId, calleePath, nestedJobId, message });
        }
      }
      if (nestedJob.usesPath) {
        const childGranted = nestedRequired ?? effectiveGranted;
        checkCallee(callerPath, callerJobId, childGranted, nestedJob.usesPath, nextVisited);
      }
    }
  };

  for (const [callerPath, callerMeta] of parsedByPath.entries()) {
    for (const [callerJobId, callerJob] of callerMeta.jobs.entries()) {
      if (!callerJob.usesPath) continue;
      const effectiveGranted = callerJob.permissions ?? callerMeta.topLevel;
      checkCallee(callerPath, callerJobId, effectiveGranted, callerJob.usesPath, new Set([callerPath]));
    }
  }

  return violations;
}
