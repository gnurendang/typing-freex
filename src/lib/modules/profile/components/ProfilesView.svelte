<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  /**
   * Profiles Hub Route Orchestrator (Stage 5 UNIX Pipeline)
   * Composes pure presentation modules (`ProfileIdentityCard`, `TrophyShowcase`,
   * `ProfileHubNav`, `ProfileRenameDialog`) from `profile-hub-presenter.ts`.
   */
  import { onMount } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useProfileStore } from '../stores/profile.store.svelte';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import { AppCard, AppPage } from '#lib/shared/ui/index.js';
  import { Info, User } from 'phosphor-svelte';
  import ProfileIdentityCard from './ProfileIdentityCard.svelte';
  import ProfileHubNav from './ProfileHubNav.svelte';
  import ProfileRenameDialog from './ProfileRenameDialog.svelte';
  import TrophyShowcase from './TrophyShowcase.svelte';
  import {
    buildProfileHubCards,
    buildProfileIdentitySummary,
    validateProfileRename,
  } from '../logic/profile-hub-presenter';

  const { t } = useI18n();
  const profileStore = useProfileStore();
  const achievementStore = useAchievementStore();

  let showRenameDialog = $state(false);
  let renameValue = $state('');
  let renameError = $state<string | null>(null);
  let isRenaming = $state(false);

  onMount(() => {
    void profileStore.loadProfiles();
    if (!achievementStore.isLoaded) {
      void achievementStore.loadAll();
    }
  });

  const activeProfile = $derived(profileStore.activeProfile);

  const identitySummary = $derived(
    activeProfile ? buildProfileIdentitySummary(activeProfile) : null,
  );

  const hubCards = $derived(
    buildProfileHubCards(
      achievementStore.items,
      achievementStore.showcaseSlots,
      achievementStore.unlockedCount,
      achievementStore.totalCount,
    ),
  );

  const renameValidation = $derived(
    validateProfileRename(renameValue, activeProfile?.name),
  );

  function openRename() {
    if (!activeProfile) return;
    renameValue = activeProfile.name;
    renameError = null;
    showRenameDialog = true;
  }

  async function handleRename(e?: Event) {
    if (e) e.preventDefault();
    if (!activeProfile || isRenaming || !renameValidation.isValid) return;
    isRenaming = true;
    renameError = null;
    try {
      await profileStore.renameProfile(activeProfile.uuid, renameValidation.trimmed);
      showRenameDialog = false;
    } catch (err: unknown) {
      renameError = err instanceof Error ? err.message : String(err);
    } finally {
      isRenaming = false;
    }
  }
</script>

<AppPage maxWidth="max-w-5xl" class="select-none pb-12">
  <header class="border-b border-tt-separator/45 pb-5">
    <h1 class="text-2xl font-bold tracking-tight text-tt-text leading-tight">
      {t('profiles.title')}
    </h1>
    <p class="text-sm text-tt-text-secondary mt-1 leading-relaxed max-w-[65ch]">
      {t('profiles.subtitle')}
    </p>
  </header>

  {#if identitySummary}
    <ProfileIdentityCard identity={identitySummary} onrename={openRename} />

    <section aria-label={t('achievements.showcase')}>
      <TrophyShowcase />
    </section>

    <ProfileHubNav cards={hubCards} ariaLabel={t('profiles.title')} />

    <aside
      role="note"
      class="flex items-center gap-3 p-4 rounded-xl bg-tt-surface border border-tt-separator/45 border-l-[3px] border-l-tt-primary text-[0.8125rem] text-tt-text-secondary"
    >
      <Info class="w-4 h-4 text-tt-primary shrink-0" aria-hidden="true" />
      <p class="leading-relaxed m-0">{t('profiles.switchNotice')}</p>
    </aside>
  {:else}
    <AppCard padding="p-8" class="text-center">
      <div class="flex flex-col items-center gap-3">
        <User class="w-10 h-10 text-tt-text-secondary opacity-65" aria-hidden="true" />
        <p class="text-sm font-medium text-tt-text">{t('mainMenu.noProfiles')}</p>
      </div>
    </AppCard>
  {/if}

  <ProfileRenameDialog
    opened={showRenameDialog}
    bind:value={renameValue}
    trimmedLength={renameValidation.length}
    isValid={renameValidation.isValid}
    isSubmitting={isRenaming}
    error={renameError}
    onclose={() => (showRenameDialog = false)}
    onsubmit={handleRename}
  />
</AppPage>
