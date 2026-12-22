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
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENT_DEFINITIONS } from '@/core/achievements';
import type { ProfileDto, TrophyShowcaseDto } from '@/core/ipc/contracts';
import type { AchievementItem } from '#lib/modules/profile/types/profile-ui.types.js';
import {
  buildProfileHubCards,
  buildProfileIdentitySummary,
  validateProfileRename,
} from '#lib/modules/profile/logic/profile-hub-presenter.js';
import {
  buildAchievementsSummary,
  buildAdvancementsSummary,
  buildGalleryCardViewModels,
  buildGallerySummary,
  resolveEmptyFilterQuery,
} from '#lib/modules/profile/logic/trophy-page-presenter.js';
import { buildTrophyCardViewModel } from '#lib/modules/profile/logic/trophy-card-presenter.js';
import ProfileIdentityCard from '#lib/modules/profile/components/ProfileIdentityCard.svelte';
import ProfileHubNav from '#lib/modules/profile/components/ProfileHubNav.svelte';
import TrophyPageHeader from '#lib/modules/profile/components/TrophyPageHeader.svelte';
import TrophyShowcase from '#lib/modules/profile/components/TrophyShowcase.svelte';
import TrophyFilterToolbar from '#lib/modules/profile/components/TrophyFilterToolbar.svelte';
import TrophyCard from '#lib/modules/profile/components/TrophyCard.svelte';
import LazyTrophyCard from '#lib/modules/profile/components/LazyTrophyCard.svelte';
import TierLadderDialog from '#lib/modules/profile/components/TierLadderDialog.svelte';
import ShowcasePinSlotModal from '#lib/modules/profile/components/ShowcasePinSlotModal.svelte';
import AchievementToast from '#lib/modules/profile/components/AchievementToast.svelte';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

function findDefId(category: 'achievement' | 'advancement'): string {
  return ACHIEVEMENT_DEFINITIONS.find((d) => d.category === category)!.id;
}

function makeSampleItem(id: string, overrides?: Partial<AchievementItem>): AchievementItem {
  const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === id) ?? ACHIEVEMENT_DEFINITIONS[0]!;
  return {
    definition: def,
    progress: {
      achievement_id: def.id,
      category: def.category,
      current_value: 100,
      target_value: def.tiers[0]?.target ?? 1,
      tier: 1,
      unlocked: true,
      unlocked_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    },
    isUnlocked: true,
    currentTier: 1,
    itemType: def.category,
    ...overrides,
  };
}

const SAMPLE_SLOTS: TrophyShowcaseDto[] = [
  { slot: 1, item_id: findDefId('achievement'), item_type: 'achievement', pinned_at: '2026-12-01T10:00:00Z' },
  { slot: 2, item_id: null, item_type: null, pinned_at: null },
  { slot: 3, item_id: null, item_type: null, pinned_at: null },
  { slot: 4, item_id: null, item_type: null, pinned_at: null },
  { slot: 5, item_id: null, item_type: null, pinned_at: null },
  { slot: 6, item_id: null, item_type: null, pinned_at: null },
  { slot: 7, item_id: null, item_type: null, pinned_at: null },
];

const SAMPLE_PROFILE: ProfileDto = {
  uuid: 'prof-1',
  name: 'Typist Pro',
  slug: 'typist-pro',
  created_at: '2026-11-01T08:00:00Z',
  last_active_at: '2026-12-07T08:00:00Z',
  is_active: true,
};

function assertAntiSlopHtml(html: string) {
  expect(html).not.toContain('text-3xs');
  expect(html).not.toContain('focus-visible:outline-2');
  expect(html).not.toContain('uppercase tracking-wider');
  expect(html).not.toContain('uppercase tracking-widest');
  expect(html).not.toContain('transition-all');
  expect(html).not.toContain('backdrop-blur-');
  expect(html).not.toContain('bg-gradient-to-r');
  expect(html).not.toContain('bg-tt-primary/20');
  expect(html).not.toContain('bg-red-500/10');
  expect(html).not.toContain('bg-tt-surface-2/40 dark:bg-tt-surface/65 border');
}

describe('Profile, Achievements, Advancements & Trophy Gallery UNIX Pipeline', () => {
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('validates profile rename bounds and projects identity + hub cards deterministically', () => {
    expect(validateProfileRename('   ', 'Typist Pro').isValid).toBe(false);
    expect(validateProfileRename('Typist Pro', 'Typist Pro').isValid).toBe(false);
    expect(validateProfileRename('  New Name  ', 'Typist Pro')).toEqual({
      trimmed: 'New Name',
      length: 8,
      isValid: true,
    });

    const identity = buildProfileIdentitySummary(SAMPLE_PROFILE);
    expect(identity.initial).toBe('T');
    expect(identity.slug).toBe('typist-pro');

    const achItem = makeSampleItem(findDefId('achievement'), {
      currentTier: 999, // Grandmaster overflow must clamp ratio <= 1
    });
    const advItem = makeSampleItem(findDefId('advancement'));
    const cards = buildProfileHubCards([achItem, advItem], SAMPLE_SLOTS, 2, 10);

    expect(cards).toHaveLength(3);
    expect(cards[0]!.id).toBe('achievements');
    expect(cards[0]!.ratio).toBe(1);
    expect(cards[0]!.percent).toBe(100);
    expect(cards[1]!.id).toBe('advancements');
    expect(cards[1]!.primaryCounter).toBe('1 / 1');
    expect(cards[2]!.id).toBe('gallery');
    expect(cards[2]!.primaryCounter).toBe('1 / 7');
    expect(cards[2]!.percent).toBe(20);
  });

  it('projects page summaries, gallery slice view models, and clean empty-filter labels', () => {
    i18n.setLocale('en');
    const ach = makeSampleItem(findDefId('achievement'));
    const adv = makeSampleItem(findDefId('advancement'), { isUnlocked: false, currentTier: 0 });

    const achSummary = buildAchievementsSummary([ach]);
    expect(achSummary.unlockedCount).toBe(1);
    expect(achSummary.totalCount).toBe(ach.definition.tiers.length);

    const advSummary = buildAdvancementsSummary([adv]);
    expect(advSummary.unlockedCount).toBe(0);
    expect(advSummary.totalCount).toBe(1);

    const galSummary = buildGallerySummary(5, 10);
    expect(galSummary.percent).toBe(50);

    const galleryVms = buildGalleryCardViewModels([ach], SAMPLE_SLOTS, i18n.t);
    expect(galleryVms).toHaveLength(1);
    expect(galleryVms[0]!.isPinned).toBe(true);

    // Must never leak raw "all" string when status/group filter produces 0 items
    const emptyLabel = resolveEmptyFilterQuery(
      { query: '', difficulty: 'all', status: 'unlocked', group: 'special' },
      i18n.t,
    );
    expect(emptyLabel).not.toBe('all');
    expect(emptyLabel).toContain('Unlocked');
    expect(emptyLabel).toContain('Special');
  });

  it('projects TrophyCardViewModel with inline modes/rules text and borderless difficulty classes', () => {
    i18n.setLocale('en');
    const item = makeSampleItem('expert_zero_backspace');
    const vm = buildTrophyCardViewModel(item, 'cpm', i18n.t);

    expect(vm.eligibleModesText.length).toBeGreaterThan(0);
    expect(vm.constraintsText).toContain('0 Backspace');
    expect(vm.difficultyItems[0]?.badgeClasses).toContain('border-0');
    expect(vm.unlockedAt).toBe('2026-12-01T10:00:00Z');
  });

  it('renders ProfileIdentityCard & ProfileHubNav cleanly without nested card cages or hex slop', () => {
    i18n.setLocale('en');
    const onrename = vi.fn();
    const identity = buildProfileIdentitySummary(SAMPLE_PROFILE);
    const { container: idContainer, getByRole, getByText } = render(ProfileIdentityCard, {
      identity,
      onrename,
    });

    expect(getByText('Typist Pro')).toBeTruthy();
    expect(getByText('@typist-pro')).toBeTruthy();
    const renameBtn = getByRole('button', { name: 'Rename' });
    expect(renameBtn.className).toContain('min-h-[44px]');
    fireEvent.click(renameBtn);
    expect(onrename).toHaveBeenCalledTimes(1);
    assertAntiSlopHtml(idContainer.innerHTML);

    const cards = buildProfileHubCards([makeSampleItem(findDefId('achievement'))], SAMPLE_SLOTS, 1, 10);
    const { container: navContainer } = render(ProfileHubNav, {
      cards,
      ariaLabel: 'Profiles',
    });
    assertAntiSlopHtml(navContainer.innerHTML);
    expect(navContainer.innerHTML).not.toContain('transition-[width]');
    expect(navContainer.innerHTML).not.toContain('truncate');
    expect(navContainer.innerHTML).toContain('scaleX(');
  });

  it('renders TrophyPageHeader & TrophyFilterToolbar without horizontal scrollbars or title truncation', () => {
    i18n.setLocale('en');
    const { container: headerContainer, getByRole: getHeaderRole } = render(TrophyPageHeader, {
      activeRoute: 'achievements',
      title: 'Achievements',
      description: 'Tier-based milestones and long-term progression',
    });
    assertAntiSlopHtml(headerContainer.innerHTML);
    expect(getHeaderRole('heading', { level: 1 }).className).not.toContain('truncate');
    cleanup();

    const { container, getByRole } = render(TrophyFilterToolbar, {
      query: '',
      difficulty: 'all',
      status: 'all',
      group: 'all',
      difficultyCounts: { all: 10, normal: 4, expert: 3, master: 2, hardcore: 5 },
      statusCounts: { all: 10, unlocked: 2, in_progress: 3, locked: 5 },
      totalCount: 10,
      filteredCount: 10,
      onQueryChange: vi.fn(),
      onDifficultyChange: vi.fn(),
      onStatusChange: vi.fn(),
      onGroupChange: vi.fn(),
      onReset: vi.fn(),
    });

    assertAntiSlopHtml(container.innerHTML);
    expect(container.innerHTML).not.toContain('overflow-x-auto');
    expect(container.innerHTML).toContain('flex-wrap');
    expect(container.querySelectorAll('[role="group"]')).toHaveLength(2);
    expect(getByRole('searchbox').className).toContain('min-h-[44px]');
    cleanup();

    // Verify single clear button (never duplicate native/custom clear buttons) and global CSS suppression
    const onQueryChange = vi.fn();
    const { container: activeSearchContainer, getAllByRole } = render(TrophyFilterToolbar, {
      query: 'pace',
      difficulty: 'all',
      status: 'all',
      group: 'all',
      difficultyCounts: { all: 10, normal: 4, expert: 3, master: 2, hardcore: 5 },
      statusCounts: { all: 10, unlocked: 2, in_progress: 3, locked: 5 },
      totalCount: 10,
      filteredCount: 1,
      onQueryChange,
      onDifficultyChange: vi.fn(),
      onStatusChange: vi.fn(),
      onGroupChange: vi.fn(),
      onReset: vi.fn(),
    });
    const clearButtons = getAllByRole('button', { name: /clear/i });
    expect(clearButtons).toHaveLength(1);
    expect(activeSearchContainer.querySelector('input[type="search"]')?.className).toContain('search-input');

    const baseCss = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/shared/styles/base.css'),
      'utf8',
    );
    expect(baseCss).toContain('input[type="search"]::-webkit-search-cancel-button');
    expect(baseCss).toContain('input[type="search"]::-ms-clear');
  });

  it('renders TrophyCard & LazyTrophyCard cleanly with semantic badges and >= 44px actions', () => {
    i18n.setLocale('en');
    const achDef = ACHIEVEMENT_DEFINITIONS.find((d) => d.category === 'achievement')!;
    const achItem = makeSampleItem(achDef.id);
    const { container: achContainer, getByRole: getAchRole } = render(TrophyCard, {
      item: achItem,
      isPinned: false,
      onPin: vi.fn(),
      onViewLadder: vi.fn(),
    });
    assertAntiSlopHtml(achContainer.innerHTML);
    expect(getAchRole('button', { name: 'View Ladder' }).className).toContain('min-h-[44px]');
    expect(getAchRole('button', { name: 'Pin to Showcase' }).className).toContain('min-h-[44px]');

    cleanup();

    const item = makeSampleItem('expert_zero_backspace');
    const { container: cardContainer, getByRole, getByText } = render(TrophyCard, {
      item,
      isPinned: false,
      onPin: vi.fn(),
    });

    assertAntiSlopHtml(cardContainer.innerHTML);
    expect(getByText('Difficulty')).toBeTruthy();
    expect(getByText('Eligible Modes')).toBeTruthy();
    expect(getByText('Rules')).toBeTruthy();
    expect(getByRole('button', { name: 'Pin to Showcase' }).className).toContain('min-h-[44px]');

    const { container: lazyContainer } = render(LazyTrophyCard, {
      item,
      isPinned: true,
      tierMeta: { accentColor: '#22d3ee', fillColor: '#0891b2', name: 'diamond' },
      tierDisplay: { title: 'Diamond I', badge: 'Diamond I' },
      title: 'Expert Untraced',
      onPin: vi.fn(),
    });
    assertAntiSlopHtml(lazyContainer.innerHTML);
    expect(lazyContainer.querySelectorAll('.badge').length).toBeGreaterThanOrEqual(1);
    expect(lazyContainer.innerHTML).not.toContain('1c;');
  });

  it('renders TrophyShowcase, TierLadderDialog, ShowcasePinSlotModal & AchievementToast without clipping or slop', () => {
    i18n.setLocale('en');
    const item = makeSampleItem(findDefId('achievement'));

    const { container: showcaseContainer } = render(TrophyShowcase);
    assertAntiSlopHtml(showcaseContainer.innerHTML);
    cleanup();

    const { getByRole: getLadderRole } = render(TierLadderDialog, {
      opened: true,
      item,
      onclose: vi.fn(),
    });
    const ladderDialog = getLadderRole('dialog');
    assertAntiSlopHtml(ladderDialog.innerHTML);
    expect(ladderDialog.className).toContain('max-w-2xl');
    cleanup();

    const { getByRole: getPinRole } = render(ShowcasePinSlotModal, {
      opened: true,
      item,
      onclose: vi.fn(),
    });
    const pinDialog = getPinRole('dialog');
    assertAntiSlopHtml(pinDialog.innerHTML);
    expect(pinDialog.className).toContain('max-w-2xl');
    cleanup();

    const { getByRole: getToastRegion } = render(AchievementToast);
    expect(getToastRegion('region').className).toContain('inset-x-4');
  });

  it('guards profile/trophy source files against wings, aura halos, Sparkle cliché, and blue-box focus', () => {
    const rankFxSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/profile/components/trophies/TrophyRankEffects.svelte'),
      'utf8',
    );
    expect(rankFxSrc).not.toContain('fx-aura-breathe');
    expect(rankFxSrc).not.toContain('dominant-baseline="central"');
    expect(rankFxSrc).not.toContain('wing-l');

    const advSvgSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/profile/components/trophies/AdvancementTrophySvg.svelte'),
      'utf8',
    );
    expect(advSvgSrc).not.toContain('adv-aura-ring');
    expect(advSvgSrc).not.toContain('adv-orbit-ring');

    const hubNavSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/profile/components/ProfileHubNav.svelte'),
      'utf8',
    );
    expect(hubNavSrc).not.toContain('Sparkle');

    const toastSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/profile/components/AchievementToast.svelte'),
      'utf8',
    );
    expect(toastSrc).not.toContain('Math.random()');
    expect(toastSrc).not.toContain('aria-live="assertive"');

    const achPageSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/lib/modules/profile/components/AchievementsPageView.svelte'),
      'utf8',
    );
    expect(achPageSrc).toContain('buildAchievementsSummary(achievementItems)');

    for (const relPath of [
      'src/lib/modules/profile/components/TrophyCard.svelte',
      'src/lib/modules/profile/components/LazyTrophyCard.svelte',
      'src/lib/modules/profile/components/TrophyRequirementsList.svelte',
      'src/lib/modules/profile/components/TierLadderDialog.svelte',
    ]) {
      const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      expect(src, `${relPath} must not contain text-xs`).not.toContain('text-xs');
    }
  });
});
