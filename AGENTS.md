# AGENTS.md — Typing FreeX

Tata kelola utama untuk semua AI agent (Antigravity, Cursor, Windsurf, Copilot, Codex, Claude Code, dan lainnya), kontributor, dan pengembang **Typing FreeX**. File ini selalu aktif di setiap percakapan dan ditulis ringkas agar tidak terpotong batas sistem.

**Prioritas konflik:** instruksi eksplisit pengguna → `AGENTS.md` → `.agent/rules/00..10` → kebiasaan umum. Untuk keselamatan & shell, file ini menang. Untuk detail teknis per subsistem, baca `.agent/rules/*.md` terkait **sekali per tugas**.

**WAJIB** = harus dilakukan. **DILARANG** = tidak boleh dilakukan tanpa izin eksplisit pengguna di pesan yang sama.

---

## 0. Kartu Cepat

1. **Edit dulu, verifikasi belakangan.** Sebelum edit pertama: 0 perintah shell (termasuk `pnpm`) dan maksimal 8 panggilan baca/cari.
2. **Plan disetujui = eksekusi berurutan (§4.2).** Jangan menulis ulang plan atau menganalisis ulang seluruh repo.
3. **Satu file dibaca 1×** sampai berubah. Utamakan `codegraph_explore` bila `.codegraph/` tersedia (§7).
4. **Shell hanya untuk gate verifikasi (§5)** 1× setelah semua edit selesai (atau skrip yang diminta pengguna).
5. **Gagal sekali → STOP dan lapor (§1.3).** Menunggu persetujuan bukan kegagalan.
6. **Tidak yakin → cari 1× dengan tool native, lalu tanya (§1.4).** Jangan mengarang path, API, atau versi.
7. **Berpikir singkat:** maksimal 3 kalimat penalaran sebelum tiap panggilan tool.

---

## 1. Aturan Mutlak

### 1.1 Shell & Terminal
- DILARANG membaca, mencari, atau mengedit file lewat shell (`sed`, `awk`, `grep`, `rg`, `find`, `perl`, `python -c`, `node -e`, `ls`, `cat`, `head`, `tail`, `stat`). Gunakan tool native IDE & `codegraph_explore`.
- DILARANG perintah tak berhenti/looping (`watch`, `tail -f`, `pnpm dev`, `pnpm preview`, `pnpm tauri dev`, `pnpm tauri:mcp`) kecuali diminta pengguna (§9).
- DILARANG menjalankan `./scripts/podman-dev.sh` (`gate`, `build`, `up`, `shell`, container pull/build) tanpa perintah eksplisit pengguna — verifikasi rutin WAJIB memakai host `bash scripts/ci/run-quality-gate.sh` atau `pnpm` agar tidak lambat dan boros token.
- DILARANG menjalankan shell sebelum edit pertama atau menjalankan `pnpm install/list/ls/why/outdated/--version/exec/dlx` untuk eksplorasi (baca `package.json` dengan tool native).
- Package manager: **hanya `pnpm`** (`npm`/`npx`/`yarn` dilarang). Tulis perintah polos tanpa `$(...)`, backtick, brace expansion, atau redirect (`>`/`>>`).

### 1.2 Tool Native, One-and-Done & Anti-Loop
- Wajib tool native IDE untuk operasi file. Setelah mengedit, jangan membaca ulang file yang baru diedit atau mengecek lewat shell — biarkan gate §5 memverifikasi.
- **One-and-Done**: bila perintah shell/tool gagal pada percobaan pertama, STOP dan laporkan perintah, output/error persis, dan dugaan penyebab berlabel `dugaan`. Jangan mengulang dengan variasi parameter.
- **Anti-Loop**: panggilan tool + argumen sama 2×, 2 panggilan tanpa info baru, atau 4 baca/cari tanpa edit saat mengeksekusi plan → STOP dan tanya pengguna.

### 1.3 Integritas & Keselamatan
- DILARANG mengarang path, simbol, skrip `package.json`, API library, atau versi. Verifikasi di kode yang ada atau docs resmi sebelum menulis kode.
- DILARANG operasi destruktif tanpa izin eksplisit, mengubah versi dependensi / `pnpm-lock.yaml` / build config tanpa izin, menulis secret, atau menambah `@ts-ignore` / `eslint-disable` / melonggarkan lint & tes.
- Jika file di `.agent/rules/` tidak terbaca, STOP dan lapor.

---

## 2. Stack Terkunci

| Area | Ketetapan |
| :--- | :--- |
| **Framework** | SvelteKit 3 (`@sveltejs/kit@3.0.0`) + Svelte 5 (`svelte@^5.57.3`, Runes murni: `$state`, `$derived`, `$props`, `$effect`, snippets) |
| **Desktop & Container** | Tauri v2 (`^2.12.4`, Rust 2024) + optional Rootless Podman (`Containerfile`, `compose.yaml`, `scripts/podman-dev.sh`, `scripts/podman/*.sh`, `scripts/podman-env.sh`) |
| **Konfigurasi Build** | Tanpa `svelte.config.js`. Adapter statis & guard JSON di `vite.config.ts`. CSS murni Tailwind CSS v4 (`@tailwindcss/vite`) di `src/app.css` |
| **UI & Ikon** | Skeleton UI **`5.0.1` terkunci** (`@skeletonlabs/skeleton`, `@skeletonlabs/skeleton-svelte`) + `phosphor-svelte` (dilarang Konsta UI / `*-ios-*`) |
| **Lisensi & Manager** | **`AGPL-3.0-only`** mutlak (`license-header.txt` wajib di setiap file sumber baru) + **`pnpm`** |

---

## 3. Indeks Aturan Teknis (`.agent/rules/`)

Baca hanya baris relevan **1× per tugas** sebelum edit pertama:

| File | Cakupan | Kapan Dibaca |
| :--- | :--- | :--- |
| [`00-project-overview.md`](.agent/rules/00-project-overview.md) | Peta HMVC, skrip `pnpm`, peta pipa UNIX | Memastikan lokasi file & batas subsistem |
| [`01-tech-stack.md`](.agent/rules/01-tech-stack.md) | Versi terkunci, Skeleton v5.0.1, Tailwind v4, blacklist | Menyentuh dependensi, konfigurasi, library |
| [`02-code-standards.md`](.agent/rules/02-code-standards.md) | Svelte 5 Runes, TypeScript strict, Rust `db/*_repo` & `domain/`, i18n, ESLint boundaries | Menulis atau mengubah kode frontend/Rust |
| [`03-ui-ux-design.md`](.agent/rules/03-ui-ux-design.md) | Layer Economy, token WCAG 2.2 AA, Mode Select ribbons, anti-slop | Mengubah UI, CSS, atau komponen |
| [`04-performance.md`](.agent/rules/04-performance.md) | Hot-path 0ms, `contain: layout style`, bundle budget, lazy mount | Menyentuh scroll, rendering, arena, aset |
| [`05-workflow-safety.md`](.agent/rules/05-workflow-safety.md) | Phased execution, shell safety, gate verifikasi, CI/CD & MCP | **Selalu**, sebelum edit pertama |
| [`06-audio-system.md`](.agent/rules/06-audio-system.md) | CPAL 9-stage UNIX pipeline, CoW snapshot, OS buffer policy | Menyentuh audio atau ZzFX |
| [`07-database-schema.md`](.agent/rules/07-database-schema.md) | Dual-DB SQLite (`registry.db` + profil), migrasi modular & repo | Menyentuh DB, SQL, repo, atau backup |
| [`08-container-podman.md`](.agent/rules/08-container-podman.md) | Rootless Podman 4-stage UNIX pipeline (`scripts/podman/*.sh`, auto Distrobox `distrobox-host-exec` vs native host, `doctor`, single-UID fallback) | Menyentuh container/environment dev |
| [`09-learning-pipeline.md`](.agent/rules/09-learning-pipeline.md) | Kurikulum Learning 20-tahap, Poised 2× HD Sprite Hands, Sertifikat 16:9, TypingMeter 6-tahap | Menyentuh Mode Learning (`/learning`) |
| [`10-gamification-pipeline.md`](.agent/rules/10-gamification-pipeline.md) | 173 Misi Achievements/Advancements 11-tahap, Heatmap 6-tahap, Editor Diff 6-tahap, Cross-Profile/OS | Menyentuh gamifikasi, analytics, custom text, profil |

---

## 4. Alur Kerja & Cara Berpikir

- **Orientasi**: maks 8 panggilan baca/cari sebelum edit pertama; baca `05` + aturan relevan saja.
- **Eksekusi Plan**: ikuti langkah plan secara berurutan (1 baca → edit → tandai selesai → lanjut). Bila langkah bertentangan dengan kode nyata, STOP dan tanya.
- **Tugas Tanpa Plan (>1 file)**: tulis rencana <= 10 baris dulu lalu eksekusi diff minimal.
- **Penalaran**: maks 3 kalimat sebelum memanggil tool; pilih opsi yang diff-nya lebih kecil dan sesuai pola repo.

---

## 5. Gate Verifikasi & Definition of Done

Jalankan **1×** setelah semua edit selesai (pastikan skrip ada di `package.json`):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm run check:i18n && pnpm build && pnpm run check:budget:ci
```

Atau jalankan satu gerbang terpadu di host (termasuk check versi, workflow contract, lisensi, dan Rust): `bash scripts/ci/run-quality-gate.sh --stage all` (hanya pakai `./scripts/podman-dev.sh gate` bila pengguna meminta pengujian Podman secara eksplisit).
Bila hanya menjalankan sebagian tahap: sertakan `pnpm run check:version && pnpm run license:check` serta `cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings && cargo test --manifest-path src-tauri/Cargo.toml --locked` sesuai cakupan perubahan.
- **0 error, 0 warning** wajib. Maks 3 siklus perbaikan kode; kegagalan environment → STOP (§1.2).
- **Dilarang** mengklaim lulus tanpa menjalankan perintah setelah edit terakhir.

---

## 6. Prinsip Kode & Batas Anti-Regresi Inti (UNIX & Linus's Law)

- **Rule of Modularity, Separation & Composition**: `src/core/**` dan `src/lib/**/logic/**` wajib murni bebas Svelte (`svelte/*`), DOM (`window`/`document`/`HTMLElement`), dan reactive store (ditegakkan ESLint `eslint-plugin-boundaries` + `no-restricted-*`). Mode `classic`, `learning`, dan `games` terisolasi penuh tanpa saling mengimpor.
- **Rust Backend Layering**: Handler `src-tauri/src/commands/*.rs` adalah adapter tipis (`spawn_blocking_task`) ke repository `src-tauri/src/db/*_repo.rs` dan aturan murni `src-tauri/src/domain/*.rs`. Parser konten JSON terbagi tunggal di `content_pack_codec.rs` antara `build.rs` dan `commands/content.rs`.
- **Anti-Regresi Subsistem Kritis** (rincian kontrak & stage lihat `.agent/rules/00`, `02`, `06`–`10`):
  - **Classic Arena, Caret, Tape, & Time Refill**: Caret level viewport; `syncTape()` dan `syncNormal()` terpisah; `time-refill.ts` + additive `appendWords()` saja (dilarang `loadText()`); layout adaptif lewat `arena-layout-budget.ts` tanpa mutasi preferensi atau `-translate-y-*` statis; hidden input `data-typing-arena-input="true" class="sr-only fixed top-0 left-0"` wajib `.focus({ preventScroll: true })`; key filter terisolasi di `arena-key-filter.ts` dengan suara synchronous *zero-`await`*; DTO & filter riwayat terisolasi di `result-submission.ts` dengan `waitForPostFinish()` deterministik di tes (dilarang `setTimeout(r, 10/20)` buta).
  - **Window Chrome, Viewport Chain, & Boot**: Root Svelte `#app` (`height: 100%; height: 100dvh; display: flex; flex-direction: column; overflow: hidden`) + rantai shell/halaman `flex-1 min-h-0`; `.tf-window-frame` memakai `contain: style;` saja (`layout` mengekang `position: fixed`); `<ThemeFabComponent>` di-render sibling di `+layout.svelte` via `use:portal={true}`; `linux_webview.rs` mengabaikan env override `"0"`/`"false"` & mengaktifkan SHM safety pada Wayland + GPU `Unknown` maupun NVIDIA (Flatpak tanpa `WEBKIT_DISABLE_DMABUF_RENDERER=0`); `window_chrome.rs` mereset ukuran tersimpan `< 360x320`; `tauri.conf.json` menyertakan `blob:` di `img-src` untuk sprite; `navigator.mediaDevices` DILARANG total (ESLint `no-restricted-properties` + audit `verify-dist.mjs`); non-blocking audio stream, `StateFlags::DECORATIONS` & `VISIBLE` dilarang di `window-state`, `"transparent": false`, child shell memakai `h-full` (dilarang `h-screen`/`h-dvh`).
  - **Donate / Support & Allowlisted External URL (6-Stage)**: Tombol hati `WindowSupportButton.svelte` di samping **Fullscreen** pada `WindowControls.svelte` (dan sisi kanan macOS `WindowTitlebar.svelte`) meluncurkan `DonateDialog.svelte` secara lazy on-demand dari `WindowChromeFrame.svelte` (0 KB Initial JS), terdekomposisi via `donate/logic/donate-presenter.ts` → `DonateSupportSection.svelte` + `DonateGuideSteps.svelte` tanpa `<AppBadge>`, nested card cages, sub-`0.8125rem` (`13px`) text, atau em-dash, serta wajib menjelaskan bahwa `trakteer-qr.webp` adalah QR tautan halaman (`trakteer.id/gnurendang`) untuk Kamera HP / Google Lens / QR Scanner (bukan QRIS pembayaran langsung) beserta 3 langkah donasi Trakteer (`tests/donate/donate-ui.test.ts`). Peluncuran browser OS dikunci ketat oleh allowlist di `src/core/donate/` + `src-tauri/src/platform/external_url.rs` (`external_open_url`), memakai aset QR offline `static/assets/donate/trakteer-qr.webp` (diaudit `verify-dist.mjs`) dan batas `donate` terisolasi di `eslint.config.js` tanpa menyentuh mode `classic`/`learning`/`games`.
  - **UI, i18n, Theme & Settings**: Seluruh section pengaturan di `*SettingsSection.svelte` (memakai `filterSettings` & UI bersama `AppSettingsSearchEmpty`/`AppSpeedUnitToggle`); seluruh input pencarian wajib memakai `<AppSearchbar>` (dan `base.css` wajib menjaga aturan global `input[type="search"]::-webkit-search-cancel-button` / `::-ms-clear` agar ikon silang hapus tidak pernah ganda); About & Main Menu wajib membaca versi dinamis dari `$core/app/app-version` (`__APP_VERSION__` dari `package.json`, dengan placeholder `{version}` di `settings.aboutVersion` — dilarang hardcode `v0.1.0`), About memakai pipa 4-tahap (`src/core/app/about-info.ts` → `settings/logic/about-presenter.ts` → `AboutSettingsSection.svelte` → `tests/unit/about-*.test.ts`) dengan tata letak flat `<dl>` berpemisah `1px`, nol pill dekoratif/nested card/`text-[10px..11px]`, `t('settings.about*')`, `Typing FreeX`, & `AGPL-3.0-only`; History Save Filter memakai pipa 4-tahap (`history/logic/save-filter.logic.ts` → `HistorySaveFilterNotice` + `HistorySaveFilterDialog` → `HistoryView.svelte` → `tests/unit/history-save-filter.test.ts`) dengan header 2-tingkat, tombol/strip `min-h-[44px]`, `<AppSegmented>` preset, nol titik hijau sintetis/`bg-emerald-500/*`/nested card/`font-ios`; Profile, Achievements, Advancements & Trophy Gallery (`src/lib/modules/profile/`) memakai pipa UNIX 6-tahap (`types/profile-ui.types.ts` → `logic/{profile-hub,trophy-page,trophy-card}-presenter.ts` + `trophy-filter.ts` + `showcase-slot.logic.ts` → `stores/` → `$props()` sub-komponen `ProfileIdentityCard`, `ProfileHubNav`, `ProfileRenameDialog`, `TrophyPageHeader`, `TrophyProgressBanner`, `TrophyFilterToolbar`, `TrophyCard`, `LazyTrophyCard`, `TrophyShowcase`, `TierLadderDialog`, `ShowcasePinSlotModal`, `AchievementToast` → thin `*View.svelte` orchestrators → `tests/unit/profile-trophy-ui.test.ts`) tanpa nested card cages, tanpa `text-3xs`/`text-2xs` di UI/kontrol, tanpa `ALL CAPS` kickers, tanpa 17-button wall, tanpa `overflow-x-auto` pada filter toolbar (wajib `<AppSegmented wrap={true}>`), tanpa `truncate` pemotong judul/footer, tanpa hardcoded hex/`transition-[width]`/`backdrop-blur-md`/`new Date().toLocaleDateString()`, dengan ukuran fluida 4-slot showcase `min(10.25rem, calc((100% - 3 * var(--showcase-gap)) / 4))`, `max-w-5xl`/`max-w-6xl`, dan wajib `createProgressiveBatch` di seluruh 3 halaman trofi termasuk `GalleryPageView`; Custom Text Editor (`EditorToolbar`, `EditorTextarea`, `EditorSidebar`, `RevisionTimeline`, `DiffInspector`, `diff/*`) memakai `custom-text/logic/{editor,diff}-presenter.ts`, header/toolbar/modal flat tanpa pill `#1`/`Saved`/`Current`/statistik, 1 `<AppCard>` sidebar `divide-y`, nol `<PhSparkle>`/`ALL CAPS`/nested issue & toolbar boxes, dan font UI `>= 0.8125rem` (`13px`) teruji di `tests/unit/custom-text-{editor,diff}-ui.test.ts`; Database & Data Tools (`src/lib/modules/database/`) memakai pipa UNIX 4-tahap (`types/data-tools-ui.types.ts` → `logic/data-tools-presenter.ts` → `{DataToolsExportCard,DataToolsIntegrityCard,DataToolsView}.svelte` → `tests/unit/data-tools-ui.test.ts`) dengan header datar, nol micro-badge/glass status pill/nested card cages/`truncate`, font `>= 0.8125rem`, dan tombol `min-h-[44px]`; dilarang hardcoded string UI, `*-ios-*`, `backdrop-filter: blur()`, atau `transition-all`.
  - **Mode Learning (Curriculum, TypingMeter, Certificates, & Arena)**: Seluruh tampilan UI browse/diagnostik (`ChapterSidebar`, `ChapterHeroCard`, `ChapterDetailPanel`, `LevelLessonCard`, `SubLevelStepper`, `TypingMeter*`, `CertificateTierLegend`, `CertificateMiniCard`, `CertificatesGalleryView`, `CertificateDocument`, `CertificateModal`) terisolasi dalam pipa UNIX `types/learning-ui.types.ts` → pure presenters `logic/{curriculum-sidebar,chapter-hero,learning-ui,typing-meter,certificate}-presenter.ts` → komponen `$props()` bebas domain store → orchestrator tipis, dengan guard otomatis di `tests/unit/learning-curriculum-meter-cert-ui.test.ts`: wajib `>= 0.8125rem` (`13px`) di UI/kontrol (keycap matriks 60-kolom `>= text-xs`), nol `text-3xs`/`text-2xs`/`ALL CAPS` kickers/badge soup/nested card cages/`truncate` pemotong judul bab atau petunjuk upgrade/em-dash copy, pembatas `1px` datar, `1` kolom penuh pada `LevelLessonCard`, progresif batch 24 + `cqi` `16:9` pada galeri sertifikat, serta dilarang menyentuh `AppKpiCard`/`AppBadge` bersama atau `HandGuide.svelte` Classic.
  - **Content Packs, Vite SSR, Podman & CI/CD**: Placeholder JSON kosong ditangani 5-tahap (`vite-content-packs-json-guard.ts` + `content-pack-guard.ts` + `content_pack_codec.rs`); `build.rs` dan `commands/content.rs` wajib memakai `CanonicalPackBundle` (`CanonicalQuotesBundle`/`CanonicalWordlistsBundle`) agar alias tidak menduplikasi payload `.rdata`; `vite.config.ts` wajib menjaga `ssr.noExternal: ["@sveltejs/kit", /@sveltejs\/kit/]` dan mengabaikan `dist*`/artefak di `server.watch.ignored`, sedangkan `vitest.config.ts` menjaga `svelte({ configFile: false })`; workflow `.github/workflows/` & `.forgejo/workflows/` manual `workflow_dispatch`, terisolasi per OS (`gnu-linux`, `windows`, `macos`), memakai composite actions `.github/actions/{setup-toolchain,build-macos-dual}/action.yml` (khusus GitHub) serta pipa tunggal `scripts/ci/{retry,sanitize-appimage,verify-package,verify-release-version,collect-build-meta,install-gnu-linux-deps,install-windows-deps,configure-build-env}.sh` & `verify-dist.mjs`, dan menyetel `CARGO_INCREMENTAL: "0"`, `cache-on-failure: 'true'` (`Swatinem/rust-cache@v2`), `fetch-depth: 1` untuk builder Stage 2 (`fetch-depth: 0` khusus `resolve-release`), serta `NO_STRIP: "1"` (GNU/Linux AppImage) + `overwrite: true` (macOS fallback `upload-artifact@v7`); `tauri.conf.json` mempertahankan Windows `webviewInstallMode.type = "offlineInstaller"` dan `nsis.compression = "lzma"` (**DILARANG** mengisi `"zstd"` pada NSIS karena tidak didukung `NsisCompression`, dan **DILARANG** mengisi `compression` pada `bundle.linux.deb` karena ditolak `DebConfig` `deny_unknown_fields`); `windows-release.yml` wajib memanggil `install-windows-deps.sh` sebelum `build-windows.sh` (`windows-2025` tidak menyediakan NSIS bawaan); job `container: ubuntu:22.04` WAJIB bootstrap minimal `ca-certificates git` sebelum `checkout`, memanggil `install-gnu-linux-deps.sh --base-tools` (`xz-utils` + `xdg-utils` + `squashfs-tools` / `mksquashfs`) SETELAH `checkout`, dan menjalankan `setup-toolchain`/`setup-node` SEBELUM `verify-release-version.sh` (`node` wajib tersedia); job Flatpak `ubuntu-24.04` memakai `--ci-flatpak-userns` (`bwrap` userns); macOS GitHub memakai 1 runner per percobaan (`build-macos-dual`) dengan rantai fallback 3-pool (`macos-15-intel` → `macos-15` → `macos-26`), `SDKROOT` export, `CC_*`/`CXX_*`/`CARGO_TARGET_*_LINKER` tanpa spasi (flag `-arch` lewat `CFLAGS_*`/`CXXFLAGS_*`), dan `CI=true` Spotlight/DMG cleanup (tanpa `${{ inputs.* }}` di `name:` job); Stage 3 `actions/attest@v4` dijaga `github.event.repository.private == false` dengan `require_all_targets` opsional; seluruh kontrak workflow & bundle (`#app`, larangan `mediaDevices`, spritesheet, `tauri.conf.json`) diaudit otomatis oleh `verify-workflows.mjs` & `verify-dist.mjs` di `run-quality-gate.sh`; orkestrasi Podman terisolasi sebagai pipa UNIX 4-tahap (`scripts/podman/{env-detect,gui-passthrough,runtime}.sh` → `podman-dev.sh`) tanpa `:Z` privat pada `/workspace`; versi sinkron satu pintu lewat `scripts/sync-version.sh` (termasuk `Cargo.lock` & `metainfo.xml`); `tsconfig.json` mewarisi `"$app/tsconfig"` sehingga `package.json` wajib mempertahankan `"prepare": "svelte-kit sync"` & `"typecheck": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json"`; gerbang kualitas disatukan di `scripts/ci/run-quality-gate.sh` + `pnpm run check:budget:ci` (`--require-dist`).
  - **Brand, Liquid Glass Icons & Cross-OS Desktop Integration**: Ikon aplikasi dibangun sebagai pipa UNIX 4-tahap dari sumber kanonikal `assets/brand/{icon-master,icon-small}.svg` + `src-tauri/resources/TypingFreeX.icon/` melalui `scripts/brand/build-icons.sh` (`pnpm run brand:icons`) & diverifikasi otomatis via `scripts/brand/verify-icons.mjs` (`pnpm run check:icons`). DILARANG mengedit parsial `src-tauri/icons/` atau `static/favicon*` secara manual tanpa sinkronisasi `brand:icons`, menaruh `32x32.png` di indeks `0` `bundle.icon` (wajib high-res `icons/icon.png` pertama agar `default_window_icon` tajam), menghapus `StartupWMClass`/`scalable` SVG/`platform/window_icon.rs`/`compile-macos-icon.sh`, mem-premask layer di `TypingFreeX.icon/Assets/`, mengembalikan `vite.svg` di `src/app.html`, atau menduplikasi logo inline di luar `#lib/shared/ui/AppBrandMark.svelte`.
  - **Mode Select (5-Stage PS2 Chevron Pipeline)**: `src/lib/modules/mode-select/` diisolasi penuh (`types/mode-select.types.ts` → `logic/{mode-select-registry,mode-select-presenter,mode-select-navigation}.ts` → `controllers/mode-select.controller.svelte.ts` → `components/{ModeSelectHeader,ModeSelectFooter,ModeRibbon,AsciiArtCanvas,ModeSelectView}.svelte` → `tests/unit/mode-select-ui.test.ts`); batas `mode-select` di `eslint.config.js` hanya boleh mengimpor `core`/`shared`/`mode-select`; wajib `0` margin/padding horizontal pada `.mode-select-page`/`.mode-ribbon-stage`, dual-layer chevron polygon utuh, teks LTR rata kiri `>= 0.8125rem` (`13px`), bebas capsule `READY`/`CHOOSE A MODE`, `--color-ios-*`, `.mode-orb`, HUD `9px`, maupun animasi loop scanline, data riil terverifikasi (`6` mode Classic, `16 Chapters · 116 Lessons · Certificates` Learning, `Coming soon` polos + gembok Games), serta guard overlay/Back-focus via `classifyModeSelectKeyEvent()`.
  - **Isolasi Batas ESLint & Anti-Regresi Lintas Modul**: `eslint.config.js` menegakkan batas `core`, `mode-classic`, `mode-learning`, `mode-shared`, `games` (`modes/games/**`), `donate` (`modules/donate/**`), `mode-select` (`modules/mode-select/**`), `shared`, `shell`, `lib`, dan `routes`; modul murni `src/core/**` & `src/lib/**/logic/**` dilarang mengimpor `svelte/*`, `$app/*`, `@tauri-apps/*` (kecuali `src/core/ipc/**`), maupun global DOM (`window`/`document`/`HTMLElement`). Dilarang mengubah kontrak publik antar stage pipa UNIX saat memodifikasi satu subsistem.

---

## 7. Hemat Token, CodeGraph, Konten, MCP Dev & Laporan

- **CodeGraph MCP**: bila `.codegraph/` ada, panggil `codegraph_explore` dulu untuk menemukan simbol, kode sumber, dan *blast radius* dalam 1 call. Baca per rentang baris; jangan tempel ulang isi file/log penuh di balasan.
- **Konten (`content-packs/`)**: seluruh teks offline; `quote-loader.ts` lazy per pack (`ensureEntryParsed()`).
- **MCP Dev Inspection (`pnpm tauri:mcp`)**: hanya atas permintaan pengguna; double-gate `#[cfg(all(debug_assertions, feature = "mcp-dev"))]` + `tauri.conf.mcp.json` dilarang masuk rilis.
- **Sub-agent & Laporan**: sertakan §0, §1, §4 dalam prompt sub-agent; laporkan ringkasan 1–3 kalimat (atau `walkthrough.md` bila diminta/tugas besar), daftar file yang berubah, perintah verifikasi beserta hasil nyatanya, dan risiko terbuka.
