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

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');
const SRC_DIR = path.join(ROOT_DIR, 'src');

function collectCssFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.svelte-kit') {
        continue;
      }
      results.push(...collectCssFiles(full));
    } else if (entry.name.endsWith('.css')) {
      results.push(full);
    }
  }
  return results.sort();
}

/**
 * Strips CSS block comments while preserving newlines so reported line numbers
 * always match the original stylesheet.
 */
function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

function lineNumberAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

/**
 * Detects Svelte-only `:global(...)` / `:global { ... }` pseudo-class syntax
 * inside plain `.css` files (not processed by the Svelte compiler).
 */
function findPlainCssSvelteGlobals(source: string): Array<{ line: number; token: string }> {
  const clean = stripCssComments(source);
  const findings: Array<{ line: number; token: string }> = [];
  const regex = /:global(?=\s*[({]|\s+[a-zA-Z.#[:*])/g;

  for (const match of clean.matchAll(regex)) {
    findings.push({
      line: lineNumberAt(clean, match.index ?? 0),
      token: match[0],
    });
  }
  return findings;
}

/**
 * Detects `@page` at-rules nested inside any `@media` block (invalid per W3C
 * CSS Paged Media Module Level 3; parsers may drop nested `@page` blocks).
 */
function findNestedAtPageLines(source: string): number[] {
  const clean = stripCssComments(source);
  const lines: number[] = [];
  const mediaDepthStack: boolean[] = [];
  let pendingMedia = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (ch === '@' && clean.slice(i, i + 6).toLowerCase() === '@media') {
      const next = clean[i + 6];
      if (!next || /[\s(]/.test(next)) {
        pendingMedia = true;
      }
    } else if (ch === '@' && clean.slice(i, i + 5).toLowerCase() === '@page') {
      const next = clean[i + 5];
      if (!next || /[\s{:]/.test(next)) {
        if (mediaDepthStack.includes(true)) {
          lines.push(lineNumberAt(clean, i));
        }
      }
    } else if (ch === '{') {
      mediaDepthStack.push(pendingMedia);
      pendingMedia = false;
    } else if (ch === '}') {
      mediaDepthStack.pop();
      pendingMedia = false;
    }
  }

  return lines;
}

describe('Plain CSS Build & LightningCSS Contract', () => {
  it('scanner helpers catch invalid syntax and ignore comments accurately', () => {
    const valid = `
      /* Never write :global(body) or @media print { @page { size: landscape; } } */
      @page { size: landscape; margin: 10mm; }
      @media print {
        :where(body:has(.sheet)) * { visibility: hidden; }
        .sheet { visibility: visible; }
      }
    `;
    expect(findPlainCssSvelteGlobals(valid)).toEqual([]);
    expect(findNestedAtPageLines(valid)).toEqual([]);

    const invalidGlobal = `@media print {\n  :global(html),\n  :global {\n    margin: 0;\n  }\n}`;
    expect(findPlainCssSvelteGlobals(invalidGlobal).map((f) => f.line)).toEqual([2, 3]);

    const invalidAtPage = `@media print {\n  @page {\n    size: landscape;\n  }\n}`;
    expect(findNestedAtPageLines(invalidAtPage)).toEqual([2]);
  });

  it('keeps all plain src/**/*.css files free of Svelte :global syntax and nested @page rules', () => {
    const cssFiles = collectCssFiles(SRC_DIR);
    expect(cssFiles.length).toBeGreaterThan(0);

    const globalViolations: string[] = [];
    const atPageViolations: string[] = [];

    for (const file of cssFiles) {
      const rel = path.relative(ROOT_DIR, file);
      const source = fs.readFileSync(file, 'utf8');

      for (const finding of findPlainCssSvelteGlobals(source)) {
        globalViolations.push(`${rel}:${finding.line} (${finding.token})`);
      }
      for (const line of findNestedAtPageLines(source)) {
        atPageViolations.push(`${rel}:${line} (@page nested inside @media)`);
      }
    }

    expect(globalViolations, `Plain CSS must never contain Svelte :global syntax`).toEqual([]);
    expect(atPageViolations, `@page must stay top-level outside @media`).toEqual([]);
  });

  it('decouples certificate-print.css ownership to CertificateDocument.svelte', () => {
    const docCss = fs.readFileSync(
      path.join(ROOT_DIR, 'src/lib/modules/modes/learning/components/CertificateDocument.css'),
      'utf8',
    );
    const docSvelte = fs.readFileSync(
      path.join(ROOT_DIR, 'src/lib/modules/modes/learning/components/CertificateDocument.svelte'),
      'utf8',
    );

    expect(docCss).not.toContain('certificate-print.css');
    expect(docSvelte).toContain("import './certificates/certificate-print.css';");
  });
});
