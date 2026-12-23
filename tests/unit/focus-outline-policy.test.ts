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

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Global Zero Blue-Box Focus Policy', () => {
  it('removes the unlayered :focus-visible blue outline from base.css and loads focus-policy.css inside @layer base', () => {
    const appCss = readRepoFile('src/app.css');
    const baseCss = readRepoFile('src/lib/shared/styles/base.css');
    const focusPolicyCss = readRepoFile('src/lib/shared/styles/focus-policy.css');

    expect(appCss).toContain('@import "./lib/shared/styles/focus-policy.css" layer(base);');
    expect(baseCss).not.toMatch(
      /:focus-visible:not\(input\):not\(textarea\):not\(select\)\s*\{[^}]*outline:\s*1\.5px\s+solid\s+var\(--tt-focus-ring\)/,
    );
    expect(focusPolicyCss).toContain(':focus:not(input):not(textarea):not(select)');
    expect(focusPolicyCss).toContain(':focus-visible:not(input):not(textarea):not(select)');
    expect(focusPolicyCss).toContain('outline: none;');
    expect(focusPolicyCss).toContain('outline-offset: 0;');
    expect(focusPolicyCss).toContain('[data-no-focus-ring="true"]');
    expect(focusPolicyCss).not.toContain('var(--tt-focus-ring)');
  });

  it('guarantees KeyboardHero never renders a rotated rectangular blue outline box', () => {
    const heroSource = readRepoFile('src/lib/modules/main-menu/components/KeyboardHero.svelte');
    expect(heroSource).toContain('data-no-focus-ring="true"');
    expect(heroSource).toMatch(
      /\.keyboard-hero-tilt:focus,\s*\.keyboard-hero-tilt:focus-visible\s*\{[^}]*outline:\s*none;/,
    );
    expect(heroSource).toMatch(
      /\.keyboard-hero-tilt:focus,\s*\.keyboard-hero-tilt:focus-visible\s*\{[^}]*box-shadow:\s*none;/,
    );
  });

  it('removes stray blue outline-2 and ring-tt-focus-ring boxes from chrome, nav, learning deck, chips, FAB, and mode select', () => {
    const guardedFiles = [
      'src/lib/shell/window-chrome/WindowControls.svelte',
      'src/lib/shell/window-chrome/WindowMenuButton.svelte',
      'src/lib/shell/window-chrome/WindowSupportButton.svelte',
      'src/lib/shell/Navigation.svelte',
      'src/lib/modules/modes/learning/components/LearningKeyboardDeck.svelte',
      'src/lib/shared/ui/AppChip.svelte',
      'src/lib/shared/ui/ThemeFab.svelte',
      'src/lib/modules/result/components/ResultView.svelte',
      'src/lib/modules/result/components/ResultHeader.svelte',
      'src/lib/modules/result/components/ResultHeroSummary.svelte',
      'src/lib/modules/result/components/ResultChart.svelte',
      'src/lib/modules/result/components/ResultChartControls.svelte',
      'src/lib/modules/result/components/ResultTelemetryStrip.svelte',
      'src/lib/modules/result/components/ResultActions.svelte',
      'src/lib/modules/result/components/ResultEmptyState.svelte',
      'src/lib/modules/about/components/AboutDialog.svelte',
      'src/lib/modules/about/components/AboutOverview.svelte',
      'src/lib/modules/about/components/AboutWhatsNewView.svelte',
      'src/lib/modules/about/components/AboutDetailsView.svelte',
      'src/lib/modules/about/components/AboutLegalView.svelte',
      'src/lib/modules/about/components/AboutCreditsView.svelte',
      'src/lib/modules/update/components/UpdateCheckDialog.svelte',
      'src/lib/modules/update/components/UpdateProgressSection.svelte',
      'src/lib/modules/custom-text/components/DiffInspector.svelte',
      'src/lib/modules/custom-text/components/diff/DiffToolbar.svelte',
      'src/lib/modules/custom-text/components/diff/DiffUnifiedView.svelte',
      'src/lib/modules/custom-text/components/diff/DiffSplitView.svelte',
      'src/lib/modules/custom-text/components/diff/DiffHunkToggle.svelte',
      'src/lib/modules/profile/components/TrophyCard.svelte',
      'src/lib/modules/profile/components/TrophyPinButton.svelte',
      'src/lib/modules/profile/components/TrophyShowcase.svelte',
      'src/lib/modules/profile/components/ProfileHubNav.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterFingerChart.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterRowZones.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterKeyboard.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterKeyInspector.svelte',
      'src/lib/modules/modes/learning/components/CertificateDocument.svelte',
      'src/lib/modules/modes/learning/components/CertificateModal.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateSheetHeader.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateSheetBody.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateLedgerBar.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateSheetFooter.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateTierLegend.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateMiniCard.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateChapterGroup.svelte',
      'src/lib/modules/modes/learning/components/navigation/LearningBrowseToolbar.svelte',
      'src/lib/modules/modes/learning/components/navigation/LearningMobileTabbar.svelte',
    ];

    for (const relPath of guardedFiles) {
      const source = readRepoFile(relPath);
      expect(source, `${relPath} must not contain focus-visible:outline-2`).not.toContain(
        'focus-visible:outline-2',
      );
      expect(source, `${relPath} must not contain focus-visible:outline-tt-focus-ring`).not.toContain(
        'focus-visible:outline-tt-focus-ring',
      );
      expect(source, `${relPath} must not contain focus-visible:outline-tt-primary`).not.toContain(
        'focus-visible:outline-tt-primary',
      );
      expect(source, `${relPath} must not contain focus-visible:ring-tt-focus-ring`).not.toContain(
        'focus-visible:ring-tt-focus-ring',
      );
    }

    const modeSelectCss = readRepoFile('src/lib/modules/mode-select/components/ModeSelectView.css');
    expect(modeSelectCss).not.toContain('outline: 2px solid var(--tt-focus-ring)');
    expect(modeSelectCss).toMatch(/\.mode-back-btn:focus-visible\s*\{[^}]*outline:\s*none;/);
  });
});
