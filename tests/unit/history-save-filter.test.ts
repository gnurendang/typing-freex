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

import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildSaveFilterAccuracyPresets,
  buildSaveFilterSpeedPresets,
  buildSaveFilterViewModel,
  displaySpeedToWpm,
  wpmToDisplaySpeed,
} from '#lib/modules/history/logic/save-filter.logic.js';
import HistorySaveFilterDialog from '#lib/modules/history/components/HistorySaveFilterDialog.svelte';
import HistorySaveFilterNotice from '#lib/modules/history/components/HistorySaveFilterNotice.svelte';
import HistoryView from '#lib/modules/history/components/HistoryView.svelte';
import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

describe('History Save Filter UNIX Pipeline', () => {
  const i18n = useI18n();
  const settingsStore = useSettingsStore();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
    settingsStore.resetSettingsState();
  });

  it('converts speed thresholds between WPM and CPM deterministically', () => {
    expect(wpmToDisplaySpeed(50, 'wpm')).toBe(50);
    expect(wpmToDisplaySpeed(50, 'cpm')).toBe(250);
    expect(displaySpeedToWpm(250, 'cpm')).toBe(50);
    expect(displaySpeedToWpm(72, 'wpm')).toBe(72);

    const cpmPresets = buildSaveFilterSpeedPresets('cpm', 'Off');
    expect(cpmPresets.map((p) => p.label)).toEqual([
      'Off',
      '150 CPM',
      '250 CPM',
      '350 CPM',
      '500 CPM',
    ]);
    expect(cpmPresets.map((p) => p.value)).toEqual([0, 30, 50, 70, 100]);

    const accPresets = buildSaveFilterAccuracyPresets('Off');
    expect(accPresets.map((p) => p.label)).toEqual(['Off', '75%', '85%', '90%', '95%']);
  });

  it('builds localized view models cleanly for EN and ID', () => {
    i18n.setLocale('en');
    const enView = buildSaveFilterViewModel(
      { enabled: true, minSpeedWpm: 50, minAccuracy: 85, speedUnit: 'cpm' },
      i18n.t,
    );
    expect(enView.triggerLabel).toBe('Save Filter: On');
    expect(enView.activeSummaryText).toContain('250 CPM');
    expect(enView.activeSummaryText).toContain('85%');
    expect(enView.maxSpeedSlider).toBe(1500);
    expect(enView.speedStep).toBe(5);

    i18n.setLocale('id');
    const idView = buildSaveFilterViewModel(
      { enabled: false, minSpeedWpm: 30, minAccuracy: 90, speedUnit: 'wpm' },
      i18n.t,
    );
    expect(idView.triggerLabel).toBe('Filter Simpan');
    expect(idView.maxSpeedSlider).toBe(300);
    expect(idView.speedStep).toBe(1);
  });

  it('renders HistorySaveFilterNotice as flat semantic strip without emerald slop', () => {
    const onconfigure = vi.fn();
    const { container, getByRole, getByText } = render(HistorySaveFilterNotice, {
      summaryText: 'Save filter active: Min 250 CPM · Min 85% accuracy',
      configureLabel: 'Configure',
      onconfigure,
    });

    const status = getByRole('status');
    expect(status).toBeTruthy();
    expect(getByText('Save filter active: Min 250 CPM · Min 85% accuracy')).toBeTruthy();

    const btn = getByRole('button', { name: 'Configure' });
    expect(btn.className).toContain('min-h-[44px]');
    fireEvent.click(btn);
    expect(onconfigure).toHaveBeenCalledTimes(1);

    const html = container.innerHTML;
    expect(html).not.toContain('bg-emerald-500');
    expect(html).not.toContain('border-emerald-500');
    expect(html).not.toContain('transition-all');
  });

  it('renders HistorySaveFilterDialog without nested cards, badges, or micro-text', () => {
    i18n.setLocale('en');
    const viewModel = buildSaveFilterViewModel(
      { enabled: true, minSpeedWpm: 50, minAccuracy: 85, speedUnit: 'cpm' },
      i18n.t,
    );
    const ontoggle = vi.fn();
    const onspeedchange = vi.fn();
    const onaccuracychange = vi.fn();
    const onclose = vi.fn();

    const { getAllByText, getByRole, getByText } = render(HistorySaveFilterDialog, {
      opened: true,
      enabled: true,
      minSpeedWpm: 50,
      minAccuracy: 85,
      viewModel,
      ontoggle,
      onspeedchange,
      onaccuracychange,
      onclose,
    });

    const dialog = getByRole('dialog');
    expect(dialog).toBeTruthy();
    expect(getByText('History Save Filter')).toBeTruthy();
    expect(getAllByText('250 CPM').length).toBeGreaterThanOrEqual(2);
    expect(getAllByText('85%').length).toBeGreaterThanOrEqual(2);
    expect(getByRole('button', { name: '250 CPM' }).getAttribute('aria-pressed')).toBe('true');
    expect(getByRole('button', { name: '85%' }).getAttribute('aria-pressed')).toBe('true');

    // Presets use connected segmented groups rather than fragmented button walls
    expect(dialog.querySelectorAll('[role="group"]')).toHaveLength(2);

    // Anti-slop DOM guards
    const html = dialog.innerHTML;
    expect(dialog.querySelectorAll('.badge')).toHaveLength(0);
    expect(html).not.toContain('bg-tt-surface-2 border border-tt-separator/50');
    expect(html).not.toContain('bg-emerald-500');
    expect(html).not.toContain('bg-tt-primary/10');
    expect(html).not.toContain('text-[10px]');
    expect(html).not.toContain('text-[11px]');
    expect(html).not.toContain('transition-all');

    fireEvent.click(getByRole('button', { name: '350 CPM' }));
    expect(onspeedchange).toHaveBeenCalledWith(70);

    fireEvent.click(getByRole('button', { name: '90%' }));
    expect(onaccuracychange).toHaveBeenCalledWith(90);

    fireEvent.click(getByRole('button', { name: 'Done' }));
    expect(onclose).toHaveBeenCalledTimes(1);
  });

  it('renders HistoryView header without synthetic dot, font-ios, or emerald slop and opens Save Filter dialog', () => {
    i18n.setLocale('en');
    settingsStore.historyFilterEnabled = true;
    settingsStore.historyFilterMinSpeed = 50;
    settingsStore.historyFilterMinAccuracy = 85;
    settingsStore.speedUnit = 'cpm';

    const { container, getByRole } = render(HistoryView);

    const triggerBtn = getByRole('button', { name: /Save Filter: On/i });
    expect(triggerBtn.className).toContain('min-h-[44px]');
    expect(triggerBtn.getAttribute('aria-pressed')).toBe('true');

    const headerHtml = container.querySelector('header')?.innerHTML ?? '';
    expect(headerHtml).not.toContain('bg-emerald-500');
    expect(headerHtml).not.toContain('font-ios');
    expect(headerHtml).not.toContain('h-7');
    expect(headerHtml).not.toContain('text-[11px]');

    // Status strip rendered cleanly
    expect(getByRole('status').textContent).toContain('250 CPM');

    // Clicking trigger opens the isolated dialog (portaled to body)
    fireEvent.click(triggerBtn);
    expect(document.body.querySelector('[role="dialog"]')).toBeTruthy();
  });
});
