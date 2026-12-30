# Changelog

All notable changes to Typing FreeX - Offline Typing Test Engine will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.6] - 2026-12-24

### Added
- **Official Tauri v2 In-App Updater (`tauri-plugin-updater` `2.14.1`, Rust-Only)**:
  - Integrated `tauri-plugin-updater = "2.14.1"` (`rustls-tls`, `zip`) strictly in Rust via `src-tauri/src/platform/updater_policy.rs`, `updater_service.rs`, and thin IPC adapters in `commands/update.rs`, with zero `@tauri-apps/plugin-updater` JS dependency and zero `updater:*` permissions in `capabilities/default.json`.
  - Enabled `bundle.createUpdaterArtifacts: true`, `plugins.updater.requireSignedVersion: true` (CVE-2026-95625), and `windows.installMode: "passive"` in `src-tauri/tauri.conf.json` while keeping `app.security.csp` (`connect-src`) restricted to local IPC.
  - Added SQLite WAL safety checkpoints in `src-tauri/src/db/manager.rs`: `checkpoint_all_passive()` before Linux/macOS installs (keeping connections alive if a prompt is cancelled) and `checkpoint_all_for_exit()` (`TRUNCATE`) on `on_before_exit` and restart.
  - Added pure core helpers (`src/core/update/updater-capability.ts`), typed IPC `Channel` streaming (`update_get_capability`, `update_download_and_install`, `update_cancel_install`, `update_restart_app`), and mock handlers in `src/core/ipc/mock/update.mock.ts`.
  - Added `UpdateProgressSection.svelte` and `update-progress-presenter.ts` displaying throttled byte counts (`64 KiB` / `50 ms`), clamped percentages (`tabular-nums`), GPU `scaleX` progress bar, indeterminate mode when `Content-Length` is absent, cooperative download cancellation, and full EN/ID i18n copy parity.
- **CI Signing, `latest.json` Manifest & Cargo Resilience Pipeline**:
  - Added `scripts/ci/generate-updater-manifest.mjs` emitting deterministic `latest.json` entries strictly for signed artifacts with Minisign signature validation, explicitly excluding `*-offline-setup.exe`.
  - Added `scripts/ci/resolve-rust-deps.sh` (`--check-lock`, `--resolve`, `--verify`, opt-in `--git-index`) using scoped HTTP/1.1 sparse-index resilience flags (`CARGO_HTTP_MULTIPLEXING=false`, `CARGO_HTTP_LOW_SPEED_LIMIT=0`, `CARGO_HTTP_TIMEOUT=120`, `CARGO_NET_RETRY=5`) and separating retried `cargo fetch` from fail-fast `cargo check --locked`.
  - Added bilingual setup guide `docs/updater-setup-guide.md` (ID & EN) and expanded unit/contract tests (`tests/unit/updater-manifest.test.ts`, `tests/unit/update-policy.test.ts`, `tests/unit/window-header-menu-ui.test.ts`, `tests/unit/focus-outline-policy.test.ts`).

### Changed
- **Strictly Manual, Distribution-Aware Update Flow (`UpdateCheckDialog.svelte`)**:
  - Changed `DEFAULT_AUTO_CHECK_ENABLED` to `false` so metadata checks and downloads remain manual by default; downloads are blocked while `typingActivity.isTyping` is active.
  - Gated in-app updates by OS/format: Windows NSIS (targeting the compact `*-setup.exe` installer and reusing installed WebView2 even from `*-offline-setup.exe` installs), Windows MSI, writable GNU/Linux AppImage, and GNU/Linux `.deb` (when `dpkg` and `pkexec`/`zenity`/`kdialog` exist). Flatpak, read-only AppImage, missing polkit, and ad-hoc signed macOS builds hide the in-app update button and preserve the **Official Download Website** button.
  - Added symmetrical Light/Dark `--tt-update-progress-track` and `--tt-update-progress-fill` tokens in `src/lib/shared/styles/tokens.css`.
- **Release Pipeline & Build Config Hardening**:
  - Switched `[profile.release]` in `src-tauri/Cargo.toml` to `strip = false` so Tauri CLI preserves `__TAURI_BUNDLE_TYPE` for multi-format updater targeting.
  - Updated `scripts/ci/build-windows.sh` (Pass 2 `offlineInstaller` sets `createUpdaterArtifacts: false`), `scripts/ci/rename-artifacts.sh` (normalizes `.sig` files and skips `*-offline-setup.exe.sig`), `scripts/ci/run-quality-gate.sh` (preflight `--check-lock`), and `.github/workflows/{release,gnu-linux-release,windows-release}.yml` (explicit `TAURI_SIGNING_PRIVATE_KEY` secret forwarding and `latest.json` step before checksums).
  - Updated `scripts/ci/verify-workflows.mjs`, `AGENTS.md`, `.agent/rules/{00-project-overview,01-tech-stack,05-workflow-safety}.md`, `docs/release-workflow-guide.md`, and `docs/github-release-guide.md`.

### Fixed
- Fixed `scripts/ci/build-gnu-linux.sh` signing ordering so AppImage Minisign `.sig` is generated **after** `sanitize-appimage.sh` repacks the SquashFS (preventing `InvalidSignature` errors).
- Fixed `rustc E0599` in `src-tauri/src/platform/updater_service.rs` by chaining `.target(...)`, `.timeout(...)`, `.on_before_exit(...)`, and `.build()` directly on `app.updater_builder()`.
- Fixed wasted retries on deterministic compile errors by moving `cargo check --locked` out of `retry.sh` in `scripts/ci/resolve-rust-deps.sh`.
- Fixed stray `focus-visible:outline-2 focus-visible:outline-tt-focus-ring` classes in `UpdateCheckDialog.svelte` to comply with the global Zero Blue-Box focus policy (`focus-policy.css`).

## [0.1.5] - 2026-12-23

### Added
- **Certificate Tier History Persistence (SQLite Profile Schema v4 → v5)**:
  - Added migration `src-tauri/migrations/profile/0005_learning_certificate_tier_history.sql` reconstructing `learning_certificate` with `UNIQUE (language, chapter_id, tier)` and nullable snapshot columns `earned_stars` and `max_stars`.
  - Preserved Tier I (`silver`) and Tier II (`gold`) certificates with their original `issued_at`, `wpm`, `accuracy`, `consistency`, and star snapshots after earning Tier III (`distinction`).
  - Added `CertificateChapterGroup.svelte` and `buildCertificateChapterGroups()` in `certificate-presenter.ts` to display the highest earned tier prominently alongside a flat **Progress History** list for earlier milestones.
  - Added `certifiedChapterCount` to `learning.store.svelte.ts` so `LearningBrowseToolbar` and `LearningMobileTabbar` count unique certified chapters while the gallery legend shows both certified chapters and total milestones.
  - Added migration and repository tests (`test_migration_0005_preserves_certificate_tier_history`, `preserves_silver_and_gold_after_earning_distinction`) and IPC/UI tests covering tier coexistence and historical snapshot isolation.
- **WCAG 2.2 AA Semantic Contrast Tokens**:
  - Added `--tt-text-accent`, `--tt-primary-btn-bg`, `--tt-primary-btn-fg`, and `--tt-cert-star-empty` in `src/lib/shared/styles/tokens.css` and registered the accent/button utilities in `src/app.css`.
  - Added optional `id` and `ariaLabelledBy` props on `AppSelect.svelte` to support explicit `<label for>` associations.
- **Modular UI & Presenter Extraction**:
  - Extracted `DiffInlineSegments.svelte` and `DiffHunkToggle.svelte` under `src/lib/modules/custom-text/components/diff/`.
  - Extracted `tier-ladder-presenter.ts`, `trophy-rank-frame-presenter.ts`, and `TrophyRequirementsList.svelte` under `src/lib/modules/profile/`.
  - Extracted `TypingMeterKeyInspector.svelte` under `src/lib/modules/modes/learning/components/typing-meter/`.

### Changed
- **Custom Text Revision Diff Inspector**:
  - Rendered inline edits using semantic `<del>` (strikethrough) and `<ins>` (underline) elements with `sr-only` non-color line prefixes across `DiffUnifiedView.svelte` and `DiffSplitView.svelte`.
  - Raised all diff text to `>= 0.8125rem` (`13px`), enlarged Unified/Split controls to `min-h-[44px]`, changed active Wrap Lines to `--tt-primary-btn-bg`/`--tt-primary-btn-fg`, raised Swap disabled opacity to `55%`, and added a backward-comparison notice (`base > target`).
  - Expanded the toolbar legend to include both deleted and inserted word samples, labeled empty baseline revision `0` as `#0 (Empty)`, aligned horizontal scrolling (`w-max min-w-full` in Unified and `min-w-[680px]` in Split), and replaced silent clipboard failures with a `role="alert"` notice.
- **Profiles, Achievements, Advancements & Trophy Gallery**:
  - Replaced ornate overlays in `TrophyRankEffects.svelte` and `AdvancementTrophySvg.svelte` with lightweight geometric crest frames and `scale(0.01)` `dy="0.35em"` SVG plaques while preserving core trophy silhouettes.
  - Reserved fixed header action slots and `nextTierLabel` lines in `TrophyCard.svelte`, shared `<TrophyRequirementsList>` with a consistent Rules row, reserved the `Reset filters` slot in `TrophyFilterToolbar.svelte` to prevent horizontal counter shifts, and calibrated `contain-intrinsic-size` to `auto 320px`.
  - Flattened `TierLadderDialog.svelte` into a `divide-y` list with single status indicators, consolidated duplicated button branches in `ShowcasePinSlotModal.svelte` into an `ACTION_META` table, and switched `ProfileHubNav.svelte` from `<Sparkle>` to `<SquaresFour>`.
  - Removed card-wide `opacity-80` and `line-clamp-2` clipping on `LazyTrophyCard.svelte`, allowed narrow-screen wrapping in `TrophyShowcase.svelte`, removed `truncate` on `ProfileIdentityCard.svelte`, and updated `AchievementToast.svelte` to use a deterministic ID counter and `role="status" aria-live="polite"`.
- **Learning TypingMeter Diagnostics**:
  - Replaced `text-xs`, `opacity-35` filter dimming, `focus-visible:ring-2`, and borrowed `analytics.*`/`learning.arena.*` i18n keys with dedicated `learning.typingMeter.*` keys and high-contrast dimmed keycaps.
  - Added per-key `aria-label` descriptions, a `role="status"` Shift preview indicator, a mastery threshold note (`>= 82`), WCAG 1.4.1 icon markers in the tier legend, a mobile horizontal scroll hint, and an empty state when `testedCount === 0`.
- **Learning Certificates & Navigation**:
  - Removed the fake calligraphic SVG signature and rotated diamond ornament from `CertificateDocument.svelte`, replacing them with a local offline verification footer.
  - Raised diploma typography in `CertificateDocument.css`, softened uppercase tracking, replaced `issued_at.slice(0, 10)` with `formatShortCalendarDate()`, replaced `text-tt-text-secondary/30` empty stars with `--tt-cert-star-empty`, and added `@media print` rules forcing archival light colors while hiding app chrome.
  - Cleaned sub-`13px` tags and blue focus outlines from `LearningBrowseToolbar.svelte`, `LearningMobileTabbar.svelte`, and `CertificateMiniCard.svelte`.
- **Documentation & Governance**:
  - Synced `AGENTS.md`, `.agent/rules/{03-ui-ux-design,07-database-schema,09-learning-pipeline,10-gamification-pipeline}.md`, and `docs/database-schema.md` to reflect schema v5, anti-slop contracts, and expanded focus-policy guards.

### Fixed
- Fixed `AchievementsPageView.svelte` calculating the top progress banner from filtered items instead of all `achievementItems`.
- Fixed `resolveEffectiveCertificateMap()` in `src/core/learning/learning-evaluator.ts` to always select the highest earned tier rank when multiple tier rows exist for the same chapter.
- Fixed `learning_repo.rs`, `learning-system.mock.ts`, and `learning.store.svelte.ts` overwriting earlier certificate tiers instead of merging by `(language, chapter_id, tier)`.
- Fixed historical Tier I/II certificates displaying live Tier III star counts or misleading upgrade hints in `CertificateDocument.svelte`, `CertificateMiniCard.svelte`, and `CertificateModal.svelte`.
- Fixed `typing-meter-heatmap.ts` emitting ASCII `'-'` instead of `'—'` and `typing-meter-presenter.ts` rendering a `0.04` fake bar height for untested fingers.
- Fixed `focus-visible:outline-2` blue-box focus policy violations across Diff Inspector, Profile/Trophy, TypingMeter, Certificate, and Learning navigation components, and added all affected files to `tests/unit/focus-outline-policy.test.ts`.
- Fixed the `isEligible` fixture typo (`eligible`) in `tests/unit/learning-curriculum-meter-cert-ui.test.ts`.

## [0.1.4] - 2026-12-17

### Added
- **Classic Mode Customization**:
  - Added the **Cardless** surface mode toggle in `ModeBarCustomizeDrawer.svelte`.

### Changed
- **UI/UX Refinement**:
  - Simplified layout styling for cleaner presentation and lower rendering overhead.

## [0.1.3] - 2026-12-15

### Added
- **Update Checker & Window Header Menu**:
  - Added 2-item Window Header Hamburger Menu (`WindowHeaderMenu.svelte`, `WindowMenuButton.svelte`, `window-menu-presenter.ts`) across window controls and titlebar for quick access to **Check for Updates...** and **About Typing FreeX**.
  - Added Official Download Update Checker (`update_checker.rs`, `commands/update.rs`, `src/core/update/`, `src/lib/modules/update/`, `UpdateCheckDialog.svelte`) with OS/distro/package-format detection, `ETag` (`If-None-Match`) caching, persistent `app.update.*` settings, and Flatpak `--share=network` permission.
- **Global About Dialog & External URL Allowlist**:
  - Added lazy-loaded global `AboutDialog` (`src/core/app/about-info.ts`, `src/lib/modules/about/`) with overview and sub-view navigation.
  - Added allowlisted external URL policy (`src/core/external/external-url-policy.ts`, `platform/external_url.rs`) and enforced ESLint module boundaries for `update` and `about`.
- **Classic Arena Cardless Mode, Smooth Caret & Per-Account Language Persistence**:
  - Added **Cardless** surface mode (`ArenaSurfaceFrame.svelte`, `ArenaCardlessHeader.svelte`, `arena-surface-presenter.ts`) with a toggle in `ModeBarCustomizeDrawer.svelte` and adaptive `arena-layout-budget.ts`.
  - Added smooth caret interpolation & placement policy (`src/core/caret/smooth-caret-policy.ts`, `caret-placement-policy.ts`) for `Caret.svelte` and `WordStream.svelte`.
  - Added per-profile Classic language persistence (`classic-language-policy.ts`, `test.remember_language`, `EngineSettingsSection.svelte`) with expanded backend language validation (`1..=64` chars).
- **Learning Mode Shortcuts & Hand Guide Layering**:
  - Added Learning keyboard shortcuts subsystem (`LearningShortcutsProvider.svelte`, `LearningShortcutsHelpPopup.svelte`, `learning-shortcuts.controller.svelte.ts`, `learning-shortcut-{matcher,presenter,registry}.ts`).
  - Added dedicated fingertip glow and finger base label layers (`fingertip-glow.ts`, `finger-base-labels.ts`, `HandFingertipGlowLayer.svelte`, `HandFingerBaseLabelsLayer.svelte`, `HandSpriteLayer.svelte`, `hand-sprite-guide.ts`) alongside updated `hand-guide-spritesheet.png`.
- **Unit Test Coverage**:
  - Added unit test suites for update policy, window header menu UI, about dialog, classic arena surface, smooth caret (classic & learning), classic language persistence, classic result pipeline, learning intro gate, lesson result stepper, learning shortcuts, hand sprite guide, and profile showcase pipeline.

### Changed
- **Classic Result Screen Pipeline**:
  - Refactored the Classic result view into a modular pipeline (`ResultHeader.svelte`, `ResultHeroSummary.svelte`, `ResultChart.svelte`, `ResultTelemetryStrip.svelte`, `ResultActions.svelte`, `result-presenter.ts`, `result-chart-math.ts`) with `/result/[[uuid]]` route support and trailing timeline sample flushing in `TypingEngine`.
- **Learning Mode Intro Gate, Practice & Lesson Result**:
  - Modularized `StageIntroGateCard.svelte` into phase sub-components (`IntroGateBriefingPhase`, `IntroGateDiscoverPhase`, `IntroGateFoundConfirmPhase`, `IntroGateConfirmAction`) and `LessonResultPanel.svelte` into structured sub-components (`LessonResultHeader`, `LessonResultKpiStrip`, `LessonProgressCard`, `LessonResultFocusKeys`, `LessonChapterNextBanner`) with `word-strip-caret-layout.ts` improvements.
- **Profile Trophy Showcase & Donate Dialog**:
  - Upgraded `TrophyShowcase`, `ShowcasePinSlotModal.svelte`, `ShowcasePickerDialog.svelte`, and `achievement.store.svelte.ts` with `TrophyPinButton.svelte`, `trophy-item-resolver.ts`, and atomic slot swapping/pinning.
  - Modularized `DonateDialog.svelte` into `DonateHeroHeader.svelte`, `DonateSupportSection.svelte`, `DonateGuideSteps.svelte`, and `DonateTrustFooter.svelte` with updated `donate-policy.ts` and `donate-presenter.ts`.
- **i18n, Tokens & Version Bump**:
  - Updated English (`en`) and Indonesian (`id`) localization files and UI tokens (`tokens.css`, `typing-arena.css`) to support all new controls and dialogs.
  - Bumped application version to `0.1.3` across `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, and `flatpak/com.typing_freex.app.metainfo.xml`.

## [0.1.2] - 2026-12-08

### Changed
- **UI/UX Redesign**:
  - Removed redundant styling rules and streamlined the interface toward a flatter, minimalist layout with lower rendering overhead.

## [0.1.1] - 2026-12-05

### Changed
- **Content Delivery System:**
  - Migrated from fragmented `json` and `md` files to **single, atomic `.contentpack` bundle** (120 KB).
  - Implemented **LZMA2 compression** for optimized resource packaging.
  - Added `content-pack-packager.mjs` build pipeline for automatic asset bundling and verification.
- **User Experience:**
  - Unified `profile.selectedContentPack` and `profile.lastSelectedSourceLanguage` for simplified state management.
  - Eliminated redundant profile field `profile.isCustomTextUsed`.
- **Persistence Layer:**
  - Aligned `settings.store.svelte.ts` to utilize single `profile.selectedContentPackId` instead of separate language and custom text flags.
- **Configuration Management:**
  - Added `.contentpack` to `tauri.conf.json` asset resource configuration (`assets/contentpacks/**`).

## [0.1.0] - 2026-09-30

### Added
- **Headless Typing Engine:** Deterministic monotonic timer, real-time WPM/CPM, accuracy, and consistency calculation based on standard 5 chars/word formula.
- **Typing Arena UI:** Minimalist distraction-free typing view with caret styles, live stats, and word stream containment.
- **Hand Guide Module:** Real-time ASCII robot hands showing finger placement without layout shift (`contain: layout paint style`).
- **Profile Isolation:** Dedicated SQLite database per profile (`typing_app.db`) stored under UUID directory with WAL mode, `PRAGMA application_id = 0x4F545445`, and strict schema constraints.
- **Analytics & Progression:** Summary KPIs, speed & accuracy trajectory charts, personal bests showcase, and virtual QWERTY keyboard accuracy/error heatmap.
- **Database Tools:** Bit-for-bit `VACUUM INTO` backup exports with SHA-256 sidecars, and a hostile file import validation quarantine pipeline.
- **Custom Text Engine:** Plain textarea editor with live issue detection (smart punctuation, exotic spaces, tabs), NFC normalization, paragraph/size chunking, and optimistic revision tracking.
- **Full Internationalization (i18n):** 1:1 translation parity between English and Bahasa Indonesia with independent content language selection and international speed units (WPM/CPM).
- **Accessibility & Security Hardening:** WCAG 2.2 AA compliant tokens, screen reader announcements, zero external network connectivity, and Brownfield CSP.
