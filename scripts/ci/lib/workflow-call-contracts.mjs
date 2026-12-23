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
 * Pure zero-dependency GitHub Actions reusable `workflow_call` input contract validator.
 * Mirrors GitHub Actions' official input semantics:
 *   - `workflow_call.inputs.<id>.type` supports only `string | number | boolean`.
 *   - In `workflow_dispatch`, ONLY `boolean` stays natively typed inside `inputs.*`;
 *     `number`, `string`, `choice`, and `environment` arrive as strings.
 *   - In `github.event.inputs.*`, ALL values arrive as strings.
 *   - Bare `fromJSON(inputs.<id>)` without an empty fallback (`|| '<def>'`) throws on ''.
 *
 * Shared by `scripts/ci/verify-workflows.mjs` and `tests/unit/ci-workflow-call-contracts.test.ts`.
 */

const VALID_WORKFLOW_CALL_TYPES = new Set(['string', 'number', 'boolean']);
const JSON_NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const SIMPLE_INPUT_REF_RE = /^(?:(inputs)|github\.event\.(inputs))\.([A-Za-z0-9_-]+)$/;
const SIMPLE_INPUT_OR_FALLBACK_RE =
  /^(?:(inputs)|github\.event\.(inputs))\.([A-Za-z0-9_-]+)\s*\|\|\s*(.+)$/;
const WRAPPED_EXPR_RE = /^\$\{\{([\s\S]*)\}\}$/;

/**
 * Strips YAML inline `#` comments outside single/double quotes.
 * @param {string} line
 * @returns {string}
 */
function stripInlineComment(line) {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inSingle) {
      if (ch === "'") {
        if (line[i + 1] === "'") {
          i += 1;
        } else {
          inSingle = false;
        }
      }
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (ch === "'") {
      inSingle = true;
    } else if (ch === '"') {
      inDouble = true;
    } else if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i);
    }
  }
  return line;
}

function unquoteYamlScalar(value) {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && trimmed.startsWith("'") && trimmed.endsWith("'")) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function isQuotedYamlScalar(value) {
  const trimmed = value.trim();
  return (
    trimmed.length >= 2 &&
    ((trimmed.startsWith("'") && trimmed.endsWith("'")) ||
      (trimmed.startsWith('"') && trimmed.endsWith('"')))
  );
}

/**
 * Splits an expression string on top-level `||` operators outside quotes and parentheses.
 * @param {string} expr
 * @returns {string[]}
 */
function splitTopLevelOr(expr) {
  const parts = [];
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let start = 0;

  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (inSingle) {
      if (ch === "'") {
        if (expr[i + 1] === "'") i += 1;
        else inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '\\') i += 1;
      else if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
    } else if (ch === '"') {
      inDouble = true;
    } else if (ch === '(') {
      depth += 1;
    } else if (ch === ')' && depth > 0) {
      depth -= 1;
    } else if (depth === 0 && ch === '|' && expr[i + 1] === '|') {
      parts.push(expr.slice(start, i).trim());
      i += 1;
      start = i + 1;
    }
  }
  parts.push(expr.slice(start).trim());
  return parts;
}

/**
 * Extracts arguments of every `fromJSON(...)` call (case-insensitive) via balanced parens.
 * @param {string} expr
 * @returns {string[]}
 */
function extractFromJsonArgs(expr) {
  const args = [];
  const lower = expr.toLowerCase();
  let searchPos = 0;

  while (searchPos < lower.length) {
    const idx = lower.indexOf('fromjson(', searchPos);
    if (idx < 0) break;
    const prev = idx > 0 ? lower[idx - 1] : '';
    if (/[a-z0-9_.-]/.test(prev)) {
      searchPos = idx + 9;
      continue;
    }
    let depth = 0;
    let inSingle = false;
    let inDouble = false;
    let endIdx = -1;
    for (let i = idx + 8; i < expr.length; i += 1) {
      const ch = expr[i];
      if (inSingle) {
        if (ch === "'") {
          if (expr[i + 1] === "'") i += 1;
          else inSingle = false;
        }
        continue;
      }
      if (inDouble) {
        if (ch === '\\') i += 1;
        else if (ch === '"') inDouble = false;
        continue;
      }
      if (ch === "'") inSingle = true;
      else if (ch === '"') inDouble = true;
      else if (ch === '(') depth += 1;
      else if (ch === ')') {
        depth -= 1;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx < 0) break;
    args.push(expr.slice(idx + 9, endIdx).trim());
    searchPos = endIdx + 1;
  }
  return args;
}

/**
 * Parses `on.workflow_dispatch.inputs` and `on.workflow_call.inputs` specs from a workflow YAML.
 * @param {string} yamlText
 * @returns {{
 *   workflowDispatch: Map<string, { type: string, required: boolean, hasDefault: boolean, defaultValue: string | null }>,
 *   workflowCall: Map<string, { type: string, required: boolean, hasDefault: boolean, defaultValue: string | null }>
 * }}
 */
export function parseWorkflowTriggerInputs(yamlText) {
  const workflowDispatch = new Map();
  const workflowCall = new Map();
  const lines = String(yamlText ?? '').split(/\r?\n/);

  let inOn = false;
  let onIndent = -1;
  let activeTrigger = null;
  let triggerIndent = -1;
  let inInputs = false;
  let inputsIndent = -1;
  let inputKeyIndent = -1;
  let currentInput = null;

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const clean = stripInlineComment(raw).trim();
    if (!clean) continue;
    const indent = raw.match(/^(\s*)/)[1].length;

    if (!inOn) {
      if (indent === 0 && /^on\s*:/.test(clean)) {
        inOn = true;
        onIndent = indent;
      }
      continue;
    }

    if (indent <= onIndent) {
      break;
    }

    if (activeTrigger && indent <= triggerIndent) {
      activeTrigger = null;
      triggerIndent = -1;
      inInputs = false;
      inputsIndent = -1;
      inputKeyIndent = -1;
      currentInput = null;
    }

    if (!activeTrigger) {
      if (/^workflow_dispatch\s*:/.test(clean)) {
        activeTrigger = 'workflow_dispatch';
        triggerIndent = indent;
      } else if (/^workflow_call\s*:/.test(clean)) {
        activeTrigger = 'workflow_call';
        triggerIndent = indent;
      }
      continue;
    }

    if (inInputs && indent <= inputsIndent) {
      inInputs = false;
      inputsIndent = -1;
      inputKeyIndent = -1;
      currentInput = null;
    }

    if (!inInputs) {
      if (indent > triggerIndent && /^inputs\s*:/.test(clean)) {
        inInputs = true;
        inputsIndent = indent;
      }
      continue;
    }

    if (inputKeyIndent === -1 || indent === inputKeyIndent) {
      const km = clean.match(/^([A-Za-z0-9_-]+)\s*:/);
      if (km) {
        inputKeyIndent = indent;
        currentInput = {
          type: 'string',
          required: false,
          hasDefault: false,
          defaultValue: null,
        };
        const targetMap = activeTrigger === 'workflow_dispatch' ? workflowDispatch : workflowCall;
        targetMap.set(km[1], currentInput);
      }
      continue;
    }

    if (!currentInput || indent <= inputKeyIndent) continue;

    const propMatch = clean.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!propMatch) continue;
    const [, prop, rawVal] = propMatch;
    if (prop === 'type') {
      currentInput.type = unquoteYamlScalar(rawVal).toLowerCase();
    } else if (prop === 'required') {
      currentInput.required = unquoteYamlScalar(rawVal).toLowerCase() === 'true';
    } else if (prop === 'default') {
      currentInput.hasDefault = true;
      currentInput.defaultValue = rawVal.trim();
    }
  }

  return { workflowDispatch, workflowCall };
}

/**
 * Parses local reusable `./.github/workflows/*.y(a)ml` job calls and their `with:` entries.
 * @param {string} yamlText
 * @returns {Array<{ jobId: string, usesPath: string, withEntries: Array<{ key: string, rawValue: string, line: number }> }>}
 */
export function parseReusableWorkflowCalls(yamlText) {
  const lines = String(yamlText ?? '').split(/\r?\n/);
  const calls = [];
  let inJobs = false;
  let jobsIndent = -1;
  let jobIndent = -1;
  let currentJob = null;
  let inWith = false;
  let withIndent = -1;
  let keyIndent = -1;

  const flushJob = () => {
    if (currentJob && currentJob.usesPath) {
      calls.push(currentJob);
    }
    currentJob = null;
    inWith = false;
    withIndent = -1;
    keyIndent = -1;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i];
    const clean = stripInlineComment(rawLine).trim();
    if (!clean) continue;
    const indent = rawLine.match(/^(\s*)/)[1].length;

    if (!inJobs) {
      if (indent === 0 && clean === 'jobs:') {
        inJobs = true;
        jobsIndent = indent;
      }
      continue;
    }

    if (indent <= jobsIndent) {
      flushJob();
      break;
    }

    if (jobIndent === -1 || indent === jobIndent) {
      jobIndent = indent;
      flushJob();
      const jm = clean.match(/^([A-Za-z0-9_-]+)\s*:/);
      if (jm) {
        currentJob = { jobId: jm[1], usesPath: null, withEntries: [] };
      }
      continue;
    }

    if (!currentJob) continue;

    if (inWith) {
      if (indent <= withIndent) {
        inWith = false;
        withIndent = -1;
        keyIndent = -1;
      } else {
        if (keyIndent === -1) keyIndent = indent;
        if (indent === keyIndent) {
          const km = clean.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
          if (km) {
            currentJob.withEntries.push({
              key: km[1],
              rawValue: km[2].trim(),
              line: i + 1,
            });
          }
        }
        continue;
      }
    }

    const usesMatch = clean.match(/^uses\s*:\s*\.\/(\.github\/workflows\/[^\s#]+\.ya?ml)\b/);
    if (usesMatch) {
      currentJob.usesPath = usesMatch[1];
      continue;
    }

    if (clean === 'with:') {
      inWith = true;
      withIndent = indent;
      keyIndent = -1;
    }
  }
  flushJob();
  return calls;
}

function classifyLiteralType(rawValue) {
  const trimmed = rawValue.trim();
  if (!trimmed || trimmed === '|' || trimmed === '|-' || trimmed === '>' || trimmed === '>-') {
    return 'unknown';
  }
  if (isQuotedYamlScalar(trimmed)) return 'string';
  if (trimmed === 'true' || trimmed === 'false') return 'boolean';
  if (JSON_NUMBER_RE.test(trimmed)) return 'number';
  return 'string';
}

function isValidNumberFallbackLiteral(segment) {
  const trimmed = segment.trim();
  if (JSON_NUMBER_RE.test(trimmed)) return true;
  if (isQuotedYamlScalar(trimmed)) {
    const inner = unquoteYamlScalar(trimmed).trim();
    return JSON_NUMBER_RE.test(inner) && Number.isFinite(Number(inner));
  }
  return false;
}

function validateWithEntry(callerPath, call, entry, calleeSpec, dispatchInputs, violations) {
  const push = (code, message) => {
    violations.push({
      callerPath,
      callerJobId: call.jobId,
      calleePath: call.usesPath,
      inputKey: entry.key,
      line: entry.line,
      code,
      message,
    });
  };

  const exprMatch = entry.rawValue.match(WRAPPED_EXPR_RE);
  if (!exprMatch) {
    const litType = classifyLiteralType(entry.rawValue);
    if (litType !== 'unknown' && litType !== calleeSpec.type) {
      push(
        'literal_type_mismatch',
        `Input '${entry.key}' expects '${calleeSpec.type}' in ${call.usesPath}, got literal '${litType}' (${entry.rawValue}).`,
      );
    }
    return;
  }

  const expr = exprMatch[1].trim();
  const fromJsonArgs = extractFromJsonArgs(expr);

  if (fromJsonArgs.length > 0) {
    for (const arg of fromJsonArgs) {
      const referencesInput = /(?:^|[^a-zA-Z0-9_.-])(?:inputs|github\.event\.inputs)\.[A-Za-z0-9_-]+/.test(arg);
      if (!referencesInput) continue;

      const orParts = splitTopLevelOr(arg);
      if (orParts.length < 2) {
        push(
          'fromjson_missing_fallback',
          `Input '${entry.key}' uses fromJSON(...) without a non-empty fallback (e.g. || '0'); empty inputs throw JsonReaderException.`,
        );
        continue;
      }

      if (calleeSpec.type === 'number') {
        const fallback = orParts[orParts.length - 1];
        if (!isValidNumberFallbackLiteral(fallback)) {
          push(
            'fromjson_invalid_number_fallback',
            `Input '${entry.key}' expects 'number', but fromJSON() fallback (${fallback}) is not a valid JSON number literal.`,
          );
        }
      }
    }
    return;
  }

  const directMatch = expr.match(SIMPLE_INPUT_REF_RE) ?? expr.match(SIMPLE_INPUT_OR_FALLBACK_RE);
  if (!directMatch) return;

  const isLegacyEventInputs = Boolean(directMatch[2]);
  const sourceKey = directMatch[3];
  const sourceSpec = dispatchInputs.get(sourceKey);

  if (calleeSpec.type === 'number') {
    if (!isLegacyEventInputs && sourceSpec?.type === 'number') {
      push(
        'dispatch_number_uncoerced',
        `Input '${entry.key}' forwards workflow_dispatch '${sourceKey}' (type: number, delivered as string in inputs.*) verbatim to workflow_call type: number in ${call.usesPath}. Wrap with fromJSON(format('{0}', inputs.${sourceKey}) || '<default>').`,
      );
      return;
    }
    if (isLegacyEventInputs || (sourceSpec && sourceSpec.type !== 'number')) {
      const sourceLabel = isLegacyEventInputs
        ? `github.event.inputs.${sourceKey}`
        : `inputs.${sourceKey} (${sourceSpec.type})`;
      push(
        'dispatch_string_to_typed',
        `Input '${entry.key}' forwards ${sourceLabel} (string) verbatim to workflow_call type: number in ${call.usesPath}.`,
      );
    }
    return;
  }

  if (calleeSpec.type === 'boolean') {
    if (isLegacyEventInputs) {
      push(
        'dispatch_string_to_typed',
        `Input '${entry.key}' forwards github.event.inputs.${sourceKey} (string) verbatim to workflow_call type: boolean in ${call.usesPath}.`,
      );
    } else if (sourceSpec && sourceSpec.type !== 'boolean') {
      push(
        'dispatch_string_to_typed',
        `Input '${entry.key}' forwards inputs.${sourceKey} (${sourceSpec.type}, delivered as string) verbatim to workflow_call type: boolean in ${call.usesPath}.`,
      );
    }
  }
}

/**
 * Validates all `workflow_call` definitions and local caller `with:` bindings across
 * a map of `{ workflowPath -> yamlText }`.
 * @param {Map<string, string>} workflowTextByPath
 * @returns {Array<{ callerPath: string, callerJobId: string, calleePath: string, inputKey: string, line: number, code: string, message: string }>}
 */
export function findWorkflowCallContractViolations(workflowTextByPath) {
  const triggersByPath = new Map();
  const violations = [];

  for (const [wfPath, text] of workflowTextByPath.entries()) {
    const triggers = parseWorkflowTriggerInputs(text);
    triggersByPath.set(wfPath, triggers);

    for (const [inputKey, spec] of triggers.workflowCall.entries()) {
      if (!VALID_WORKFLOW_CALL_TYPES.has(spec.type)) {
        violations.push({
          callerPath: wfPath,
          callerJobId: 'on.workflow_call',
          calleePath: wfPath,
          inputKey,
          line: 0,
          code: 'unsupported_workflow_call_type',
          message: `on.workflow_call.inputs.${inputKey} declares unsupported type '${spec.type}' (allowed: string | number | boolean).`,
        });
      }
    }
  }

  for (const [callerPath, text] of workflowTextByPath.entries()) {
    const dispatchInputs = triggersByPath.get(callerPath)?.workflowDispatch ?? new Map();
    const calls = parseReusableWorkflowCalls(text);

    for (const call of calls) {
      const calleeTriggers = triggersByPath.get(call.usesPath);
      if (!calleeTriggers) {
        violations.push({
          callerPath,
          callerJobId: call.jobId,
          calleePath: call.usesPath,
          inputKey: '',
          line: 0,
          code: 'missing_callee',
          message: `References missing reusable workflow ${call.usesPath}.`,
        });
        continue;
      }

      const calleeInputs = calleeTriggers.workflowCall;
      const providedKeys = new Set();

      for (const entry of call.withEntries) {
        providedKeys.add(entry.key);
        const calleeSpec = calleeInputs.get(entry.key);
        if (!calleeSpec) {
          violations.push({
            callerPath,
            callerJobId: call.jobId,
            calleePath: call.usesPath,
            inputKey: entry.key,
            line: entry.line,
            code: 'unknown_input',
            message: `Input '${entry.key}' is NOT defined in ${call.usesPath}.`,
          });
          continue;
        }
        validateWithEntry(callerPath, call, entry, calleeSpec, dispatchInputs, violations);
      }

      for (const [reqKey, spec] of calleeInputs.entries()) {
        if (spec.required && !spec.hasDefault && !providedKeys.has(reqKey)) {
          violations.push({
            callerPath,
            callerJobId: call.jobId,
            calleePath: call.usesPath,
            inputKey: reqKey,
            line: 0,
            code: 'missing_required_input',
            message: `Missing required input '${reqKey}' for ${call.usesPath}.`,
          });
        }
      }
    }
  }

  return violations;
}
