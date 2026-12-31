# AGENTS.md — Typing FreeX

Tata kelola utama untuk semua AI agent, kontributor, dan pengembang **Typing FreeX**. File ini ditulis ringkas agar tidak terpotong batas sistem; rincian teknis per subsistem ada di `.agent/rules/00..10`.

**Prioritas konflik:** instruksi eksplisit pengguna → `AGENTS.md` → `.agent/rules/00..10` → kebiasaan umum. Untuk keselamatan & shell, file ini menang.

**WAJIB** = harus dilakukan. **DILARANG** = tidak boleh dilakukan tanpa izin eksplisit pengguna di pesan yang sama.

---

## 0. Kartu Cepat

1. **Edit dulu, verifikasi belakangan.** Sebelum edit pertama: 0 perintah shell (termasuk `pnpm`) dan maksimal 8 panggilan baca/cari.
2. **Plan disetujui = eksekusi berurutan (§4).** Jangan menulis ulang plan atau menganalisis ulang seluruh repo.
3. **Satu file dibaca 1×** sampai berubah. Utamakan `codegraph_explore` bila `.codegraph/` tersedia (§7).
4. **Shell hanya untuk gate verifikasi (§5)** 1× setelah semua edit selesai (atau skrip yang diminta pengguna).
5. **Gagal sekali → STOP dan lapor (§1.2).** Menunggu persetujuan bukan kegagalan.
6. **Tidak yakin → cari 1× dengan tool native, lalu tanya (§1.3).** Jangan mengarang path, API, atau versi.
7. **Berpikir singkat:** maksimal 3 kalimat penalaran sebelum tiap panggilan tool.

---

## 1. Aturan Mutlak

### 1.1 Shell & Terminal
- **DILARANG** membaca, mencari, atau mengedit file lewat shell (`sed`, `awk`, `grep`, `rg`, `find`, `perl`, `python -c`, `node -e`, `ls`, `cat`, `head`, `tail`, `stat`). Gunakan tool native IDE & `codegraph_explore`.
- **DILARANG** perintah tak berhenti/looping (`watch`, `tail -f`, `pnpm dev`, `pnpm preview`, `pnpm tauri dev`, `pnpm tauri:mcp`) kecuali diminta pengguna.
- **DILARANG** menjalankan `./scripts/podman-dev.sh` (`gate`, `build`, `up`, `shell`, pull/build container) tanpa perintah eksplisit pengguna — verifikasi rutin WAJIB memakai host `bash scripts/ci/run-quality-gate.sh` atau `pnpm`.
- **DILARANG** menjalankan shell sebelum edit pertama atau menjalankan `pnpm install/list/ls/why/outdated/--version/exec/dlx` untuk eksplorasi (baca `package.json` dengan tool native).
- Package manager: **hanya `pnpm`** (`npm`/`npx`/`yarn` dilarang). Tulis perintah polos tanpa `$(...)`, backtick, brace expansion, atau redirect (`>`/`>>`).

### 1.2 Tool Native, One-and-Done & Anti-Loop
- Wajib tool native IDE untuk operasi file. Setelah mengedit, jangan membaca ulang file yang baru diedit atau mengecek lewat shell — biarkan gate §5 memverifikasi.
- **One-and-Done**: bila perintah shell/tool gagal pada percobaan pertama, STOP dan laporkan perintah, output/error persis, dan dugaan penyebab berlabel `dugaan`. Jangan mengulang dengan variasi parameter.
- **Anti-Loop**: panggilan tool + argumen sama 2×, 2 panggilan tanpa info baru, atau 4 baca/cari tanpa edit saat mengeksekusi plan → STOP dan tanya pengguna.

### 1.3 Integritas & Keselamatan
- **DILARANG** mengarang path, simbol, skrip `package.json`, API library, atau versi. Verifikasi di kode nyata atau docs resmi sebelum menulis kode.
- **DILARANG** operasi destruktif tanpa izin eksplisit, mengubah versi dependensi / `pnpm-lock.yaml` / build config tanpa izin, menulis secret, atau menambah `@ts-ignore` / `eslint-disable` / melonggarkan lint & tes.
- Jika file di `.agent/rules/` tidak terbaca, STOP dan lapor.

---

## 2. Stack Terkunci

| Area | Ketetapan |
| :--- | :--- |
| **Framework** | SvelteKit 3 (`@sveltejs/kit@3.0.0`) + Svelte 5 (`svelte@^5.57.3`, Runes murni: `$state`, `$derived`, `$props`, `$effect`, snippets) |
| **Desktop & Container** | Tauri v2 (`^2.12.4`, Rust Edition 2024) + optional Rootless Podman (`Containerfile`, `compose.yaml`, `scripts/podman-dev.sh`, `scripts/podman/*.sh`, `scripts/podman-env.sh`) |
| **Konfigurasi Build** | Tanpa `svelte.config.js`. Adapter statis & guard JSON di `vite.config.ts`. Tailwind CSS v4 (`@tailwindcss/vite`) di `src/app.css` |
| **UI & Ikon** | Skeleton UI **`5.0.1` terkunci** (`@skeletonlabs/skeleton`, `@skeletonlabs/skeleton-svelte`) + `phosphor-svelte` (dilarang Konsta UI / `*-ios-*`) |
| **Lisensi & Manager** | **`AGPL-3.0-only`** (`license-header.txt` wajib di setiap file sumber baru) + **`pnpm`** |

---

## 3. Indeks Aturan Teknis (`.agent/rules/`)

Baca hanya baris relevan **1× per tugas** sebelum edit pertama (file `.agent/rules/` bersifat lokal-only karena `.agent/` masuk `.gitignore`):

| File | Cakupan | Kapan Dibaca |
| :--- | :--- | :--- |
| [`00-project-overview.md`](.agent/rules/00-project-overview.md) | Peta HMVC, skrip `pnpm`, peta pipa UNIX | Memastikan lokasi file & batas subsistem |
| [`01-tech-stack.md`](.agent/rules/01-tech-stack.md) | Versi terkunci, Skeleton v5.0.1, Tailwind v4, blacklist | Menyentuh dependensi, konfigurasi, library |
| [`02-code-standards.md`](.agent/rules/02-code-standards.md) | Svelte 5 Runes, TypeScript strict, Rust `db/*_repo` & `domain/`, i18n, ESLint boundaries | Menulis atau mengubah kode frontend/Rust |
| [`03-ui-ux-design.md`](.agent/rules/03-ui-ux-design.md) | Layer Economy, token WCAG 2.2 AA, Mode Select ribbons, anti-slop | Mengubah UI, CSS, atau komponen |
| [`04-performance.md`](.agent/rules/04-performance.md) | Hot-path 0ms, `contain: layout style`, bundle budget, lazy mount | Menyentuh scroll, rendering, arena, aset |
| [`05-workflow-safety.md`](.agent/rules/05-workflow-safety.md) | Phased execution, shell safety, gate verifikasi, CI/CD & MCP | **Selalu**, sebelum edit pertama |
| [`06-audio-system.md`](.agent/rules/06-audio-system.md) | CPAL pipeline, CoW snapshot, OS buffer & power policy | Menyentuh audio atau ZzFX |
| [`07-database-schema.md`](.agent/rules/07-database-schema.md) | Dual-DB SQLite (`registry.db` + profil), migrasi modular & repo | Menyentuh DB, SQL, repo, atau backup |
| [`08-container-podman.md`](.agent/rules/08-container-podman.md) | Rootless Podman & auto-Distrobox (`scripts/podman/*.sh`, `doctor`) | Menyentuh container/environment dev |
| [`09-learning-pipeline.md`](.agent/rules/09-learning-pipeline.md) | Kurikulum Learning, sprite hands, sertifikat 16:9, TypingMeter | Menyentuh Mode Learning (`/learning`) |
| [`10-gamification-pipeline.md`](.agent/rules/10-gamification-pipeline.md) | Achievements/Advancements, Heatmap, Editor Diff, Cross-Profile/OS | Menyentuh gamifikasi, analytics, custom text, profil |

---

## 4. Alur Kerja & Cara Berpikir

- **Orientasi**: maks 8 panggilan baca/cari sebelum edit pertama; baca `05` + aturan relevan saja.
- **Eksekusi Plan**: ikuti langkah plan secara berurutan (baca → edit → tandai selesai → lanjut). Bila langkah bertentangan dengan kode nyata, STOP dan tanya.
- **Tugas Tanpa Plan (>1 file)**: tulis rencana ≤10 baris dulu lalu eksekusi diff minimal.
- **Penalaran**: maks 3 kalimat sebelum memanggil tool; pilih opsi diff terkecil yang sesuai pola repo.

---

## 5. Gate Verifikasi & Definition of Done

Jalankan **1×** setelah semua edit selesai (pastikan skrip ada di `package.json`):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm run check:i18n && pnpm build && pnpm run check:budget:ci
```

Atau gerbang terpadu host (termasuk versi, workflow contract, lisensi, dan Rust): `bash scripts/ci/run-quality-gate.sh --stage all` (hanya pakai `./scripts/podman-dev.sh gate` bila pengguna meminta pengujian Podman secara eksplisit).

- Cakupan parsial: sertakan `pnpm run check:version && pnpm run license:check` serta `cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings && cargo test --manifest-path src-tauri/Cargo.toml --locked`.
- Bila `Cargo.lock` perlu diperbarui pada sparse HTTP lambat/`curl [28]`, wajib gunakan `bash scripts/ci/resolve-rust-deps.sh --verify` (dilarang menaruh `low-speed-limit = 0` di `.cargo/config.toml` global).
- **0 error, 0 warning** wajib. Maks 3 siklus perbaikan kode; kegagalan environment → STOP (§1.2).
- **DILARANG** mengklaim lulus tanpa menjalankan perintah setelah edit terakhir.

---

## 6. Prinsip Kode & Invarian Anti-Regresi Inti

Rincian stage tiap subsistem ada di `.agent/rules/00`–`10` dan `eslint.config.js`. Invarian yang tidak boleh dilanggar:

- **Batas Modul & Backend Layering**: `src/core/**` dan `src/lib/**/logic/**` wajib murni bebas Svelte (`svelte/*`), DOM (`window`/`document`/`HTMLElement`), `$app/*`, `@tauri-apps/*` (kecuali `src/core/ipc/**`), dan store. Mode `classic`, `learning`, dan `games` tidak boleh saling mengimpor; seluruh modul `src/lib/modules/*` memiliki batas eksplisit tanpa catch-all `"lib"` di `eslint.config.js`; `src/core/event-bus/index.ts` bebas `any`/`eslint-disable`; `src/core/ipc/client.ts` memakai kunci kanonikal `camelCase` tanpa helper `dual()`. Handler `src-tauri/src/commands/*.rs` tipis (`spawn_blocking_task`) menuju `db/*_repo.rs` & `domain/*.rs`; registrasi WAV di `commands/audio.rs` adalah adapter tipis (`spawn_register_wav` + `raw.to_vec()` tanpa `.as_slice()`, batas `MAX_WAV_BYTES` 16 MiB via `audio/wav.rs::validate_wav_size`, sanitasi path/header & dev FS fallback di `audio/sample_input.rs`). Parser konten JSON terbagi tunggal di `content_pack_codec.rs`.
- **Classic Arena, Typing Engine, Caret, Tape, Refill & Result**: Caret level viewport; `syncTape()` dan `syncNormal()` terpisah dengan pembatalan handle double-`rAF` di `WordStream.svelte`; refill Time Mode additive-only via `appendWords()` (dilarang `loadText()`); `Card` vs `Cardless` merender `<WordStream>` 1× lewat snippet di `TypingArena.svelte` dengan guard input/form **sebelum** `Tab` (tanpa menjebak `Shift+Tab` atau kontrol eksternal); hidden input arena memakai `fixed top-0 left-0` + `.focus({ preventScroll: true })`; smooth caret GPU `'slow'` default (`translate3d` saja); `testUuid` wajib diregenerasi via `generateTestUuid()` pada `loadText()`/`RESTART`; Master mode wajib memeriksa `!result.isIgnored` / `result.advanced`; `InputProcessor` mengabaikan `Tab` bermodifier dan memakai `tabPressedTimestamp !== null`; `EngineStateMachine` memakai timestamp monotonik `performance.now()`; backspace mode Zen menurunkan `target` dari `newChars`; `KeystrokeRecorder` mengecualikan ketukan pertama & jeda `> 2000ms` serta membatasi `rawEvents`/`timestamps` (`MAX_RECORDED_EVENTS`); `handleTick()` dilarang mengarang titik sintetis pada jeda frame (merusak golden trace `consistency`); `finishTest()` wajib flush detik parsial terakhir (`flushTrailingTimelineSample()`).
- **Window Chrome, Viewport & Keamanan WebView**: Root `#app` flex column `overflow: hidden` + rantai `flex-1 min-h-0`; `.tf-window-frame` memakai `contain: style` saja (bukan `contain: layout`); `<ThemeFab>` dan `<WindowHeaderMenu>` memakai `use:portal`; `StateFlags::DECORATIONS` & `VISIBLE` dilarang di `window-state`; `"transparent": false`; `img-src` menyertakan `blob:`; `connect-src` tetap lokal (`'self' ipc: http://ipc.localhost https://ipc.localhost`); **`navigator.mediaDevices` dilarang total**. `vite.config.ts` wajib menjaga `drop_console: false` dan membatasi `pure_funcs` ke `log`/`debug`/`info` agar `console.warn`/`console.error` (`[IPC Error]`) tetap hidup di produksi.
- **Updater (Rust-Only), Menu Header, About, Donate & External URL**: Header Menu berisi tepat 2 item global (`check-updates`, `about`); `DonateDialog`, `UpdateCheckDialog`, dan `AboutDialog` di-import lazy (0 KB Initial JS). `tauri-plugin-updater` `2.14.1` **Rust-only** (`strip = false`, `requireSignedVersion: true`, nol `@tauri-apps/plugin-updater`, nol izin `updater:*` di `capabilities/default.json`, `DEFAULT_AUTO_CHECK_ENABLED = false`, nol `setInterval` polling). `updater_service.rs` wajib menegakkan `matches_expected_version()` bila `expected_version` dikirim. `updater_policy.rs` mendelegasikan I/O OS hanya ke `probe.rs` (hindari guard `clippy::needless_bool`; pada Rust `1.101.0+` hindari `.as_slice()` sebelum method `Vec` seperti `.to_vec()`/`clippy::unnecessary_as_slice` dan larang `#[allow(clippy::...)]`). Validasi `.sig` Base64 single-line + verifikasi kriptografis Ed25519/BLAKE2b-512 terpusat di `scripts/ci/lib/minisign-sig.mjs` (`verify-updater-sig.mjs --require-crypto` di Stage 2, wajib `../../src-tauri/tauri.conf.json` dan dijaga `scripts/ci/lib/script-path-guard.mjs`); `gh run view --json jobs` tidak mengirim `runner_name`, sehingga `scripts/ci/lib/macos-worker-json.mjs` menjadi satu sumber untuk `run-macos-pool-fallback.sh` + `classify-macos-worker.sh` (`runnerAcquired` berbasis `runner_name || hasActiveOrCompletedSteps`), dan tes Vitest CI wajib mengosongkan `GITHUB_STEP_SUMMARY`/`GITHUB_OUTPUT`/`GITHUB_ENV`; `sanitize-appimage.sh` wajib *sebelum* `tauri signer sign`; `*-offline-setup.exe` dilarang masuk `latest.json`. URL eksternal wajib lolos allowlist `external-url-policy.ts` + `external_url.rs`. `virtual:current-changelog` mengekstrak 1 versi aktif tanpa `{@html}`/`innerHTML`.
- **UI, Fokus, i18n, CSS & Build**: Kebijakan **Zero Blue-Box** di `src/lib/shared/styles/focus-policy.css` (`@layer base`); dilarang rule `:focus-visible` unlayered, `focus-visible:outline-2` biru kotak, `*-ios-*`, `backdrop-filter: blur()`, `transition-all`, nested card cages, `ALL CAPS` kickers, teks UI `< 0.8125rem` (`13px`), hardcoded string UI, atau hardcode versi (gunakan `$core/app/app-version`). File `.css` polos dilarang memakai `:global(...)`, `@page` wajib top-level di luar `@media`, dan `cssMinify: "lightningcss"` tetap aktif.
- **Audio, DB, Learning, Gamification, Brand & Konten**: CPAL hot-path zero-allocation + deep-idle pause + sanitasi `is_finite()` pada `wav.rs`/`mixer.rs`; Dual-DB SQLite migrasi modular tanpa DDL inline di Rust + validasi ketat sidecar `.sha256` (64 hex wajib) di `db/validate.rs` + `file.take(MAX_TEXT_FILE_BYTES + 1)` di `text_import/reader.rs`; Learning berbasis JSON dengan sprite hands zero-blob, guard `capturedRevision === sessionRevision`, & certificate tier history non-destruktif; Gamification bebas `rawWpm`/`rawCpm` (evaluasi kecepatan `netWpm` murni); brand icons dibangun via `scripts/brand/build-icons.sh` (`bundle.icon[0]` high-res, bebas `public/{vite,tauri}.svg`, UI memakai `#lib/shared/ui/AppBrandMark.svelte`); konten offline satu sumber di `dist/`.
- **CI/CD, Versi, Lisensi & Podman**: Seluruh workflow `.github/workflows/` dan `.forgejo/workflows/` manual (`workflow_dispatch`/`workflow_call`), terisolasi per OS (`gnu-linux`, `windows`, `macos`), tanpa auto-trigger `push`/`pull_request`, tanpa `${{ inputs.* }}` mentah di blok `run:` (wajib via `env:`), dan `codeql.yml` mencakup `'actions'`. `macos-release.yml` bebas `contents: write` (attach dipisah di `macos-attach-release.yml`); input `type: number` `workflow_dispatch` → `workflow_call` wajib dikoersi via `fromJSON(format(...))`. Dilarang `"zstd"` pada `nsis.compression`, field `compression` pada `bundle.linux.deb`, maupun target `bundle.linux.rpm` yatim. Versi sinkron satu pintu lewat `scripts/sync-version.sh` (5 file); header `AGPL-3.0-only` diaudit `scripts/ci/check-license.sh` (selaras `.addlicense.yml`). Rujukan operasional ada di `docs/{podman-dev,release-workflow,git-workflow,github-release,codeberg,updater-setup}-guide.md`.

---

## 7. Hemat Token, CodeGraph, MCP Dev & Laporan

- **CodeGraph MCP**: bila `.codegraph/` ada, panggil `codegraph_explore` dulu untuk menemukan simbol, kode sumber, dan *blast radius* dalam 1 call. Baca per rentang baris; jangan tempel ulang isi file/log penuh di balasan.
- **Konten (`content-packs/`)**: seluruh teks offline; `quote-loader.ts` lazy per pack (`ensureEntryParsed()`).
- **MCP Dev Inspection (`pnpm tauri:mcp`)**: hanya atas permintaan pengguna; double-gate `#[cfg(all(debug_assertions, feature = "mcp-dev"))]` + `tauri.conf.mcp.json` dilarang masuk rilis.
- **Sub-agent & Laporan**: sertakan §0, §1, §4 dalam prompt sub-agent; laporkan ringkasan 1–3 kalimat (atau `walkthrough.md` bila diminta/tugas besar), daftar file yang berubah, perintah verifikasi beserta hasil nyatanya, dan risiko terbuka.
