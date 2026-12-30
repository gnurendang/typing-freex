# Typing FreeX

[![License: AGPL-3.0-only](https://img.shields.io/badge/License-AGPL--3.0--only-blue.svg)](LICENSE)
[![Package Manager: pnpm](https://img.shields.io/badge/pnpm-only-orange.svg)](#common-commands)
[![Framework: Svelte 5 + SvelteKit 3](https://img.shields.io/badge/Svelte%205-SvelteKit%203-ff3e00.svg)](https://svelte.dev)
[![Desktop: Tauri v2](https://img.shields.io/badge/Tauri%20v2-Rust%202024-24c8db.svg)](https://v2.tauri.app)

Typing FreeX is a desktop typing test and touch-typing trainer built with **Tauri v2**, **Rust (Edition 2024)**, **SvelteKit 3**, and **Svelte 5** (static SPA). Core typing, audio, content packs, analytics, and SQLite storage work offline with zero telemetry and a WebView CSP restricted to local IPC (`connect-src 'self' ipc: http://ipc.localhost https://ipc.localhost`). Optional update checks and downloads run strictly in Rust and are manual by default.

UI components use **Skeleton UI `5.0.1`**, **Tailwind CSS v4**, and **Phosphor Icons** (`phosphor-svelte`) over a 3-tier surface model (canvas, solid content surfaces, and floating chrome).

---

## Features

- **Classic Typing Modes**: Time, Words, Quote, Tech (`INFRA` and `CODE`), Zen, and Custom Text with line-delta revision history and unified word diffing. Supports Card and Cardless arena surfaces, normal multi-line scrolling and Tape Mode, smooth GPU caret (`off` / `slow` / `medium` / `fast`), and additive word refill in Time Mode.
- **Learning Mode**: Data-driven touch-typing curriculum sourced from `content-packs/learning/`, with sequential sub-levels, a poised sprite hand guide, tiered archival 16:9 chapter certificates, and TypingMeter biomechanics diagnostics.
- **Metrics, Results & Analytics**: Net WPM, Raw WPM, Accuracy, and Consistency, post-session result screen with trailing partial-second error flush, configurable history save filter, and a rolling local activity heatmap.
- **Gamification**: Progressive Achievements (Bronze through Grandmaster endless overflow), one-shot Advancements, and a configurable profile Trophy Showcase.
- **Native Audio Engine**: Rust CPAL pipeline (`src-tauri/src/audio/`) with a lock-free `64`-voice mixer, `[0.0, 2.0]` (0–200%) volume range with soft-clip limiting, sub-audible TPDF keep-alive dither (`3s` boot warmup, `30s` post-keystroke window), idle stream pause (`5s` boot / `35s` post-keystroke), OS-specific buffer policy (WASAPI `Default`, PipeWire/PulseAudio `512`/`1024`, ALSA `1024`/`2048`), and a Web Audio fallback for browser/headless tests.
- **Visual Assists**: Orthogonal `static`, `react`, and `next` modes for both the interactive keymap and the Classic ASCII hand guide, using imperative DOM pulse feedback without blocking the typing hot path.
- **Dual-Database SQLite Storage**: Global registry (`registry.db`) and isolated per-profile databases (`profiles/<uuid>/typing_freex.db`) with modular migrations, `VACUUM INTO` backups with SHA-256 sidecars, and a read-only quarantine import validator.
- **Desktop Chrome & Optional Updates**: Custom cross-OS titlebar with a global header menu (**Check for Updates** and **About Typing FreeX**), compile-time allowlisted external links (`src/core/external/external-url-policy.ts`), English/Indonesian localization, and a manual-by-default Rust-only updater (`tauri-plugin-updater` `2.14.1`, `DEFAULT_AUTO_CHECK_ENABLED = false`, ETag `304` checks, no WebView `updater:*` permissions).

---

## Downloads & Supported Platforms

Prebuilt desktop installers are published on the [official download page](https://typing-freex.unix.my.id/download/) and [GitHub Releases](https://github.com/gnurendang/typing-freex/releases).

| Platform | Formats | Notes |
| :--- | :--- | :--- |
| **GNU/Linux** | AppImage, DEB, RPM, Flatpak | `x86_64`; Wayland/X11 and PipeWire/PulseAudio/ALSA support. |
| **Windows** | NSIS installer (`*-setup.exe`, optional `*-offline-setup.exe`) | Uses WebView2 `embedBootstrapper` by default; offline installer embeds WebView2. |
| **macOS** | DMG (`arm64`, `x86_64`) | Minimum macOS `11.0`; ad-hoc signed in default CI builds. |

---

## Quick Start

### Option A: Rootless Podman (Clean Host)

Rootless Podman keeps `node_modules/`, `src-tauri/target/`, the pnpm store, and Cargo caches inside named volumes rather than on your host OS. See [docs/podman-dev-guide.md](docs/podman-dev-guide.md) for setup and Distrobox routing details.

Bare `pnpm` and `cargo` commands use your host `PATH` unless you prefix them with `./scripts/podman-dev.sh`, enter `./scripts/podman-dev.sh shell`, or load the session shim (`source scripts/podman-env.sh`).

```bash
# Build the dev image and install dependencies into container volumes
./scripts/podman-dev.sh build
./scripts/podman-dev.sh install

# Launch the Tauri desktop app (debug or release profile)
./scripts/podman-dev.sh tauri
./scripts/podman-dev.sh tauri-release

# Run quality gates or arbitrary commands inside the container
./scripts/podman-dev.sh gate
./scripts/podman-dev.sh doctor
./scripts/podman-dev.sh pnpm test
./scripts/podman-dev.sh cargo test --manifest-path src-tauri/Cargo.toml --locked
```

### Option B: Native Host Toolchain

- **Node.js**: `>= 22.17.0` (pinned in [`.node-version`](.node-version): `24.18.0`)
- **pnpm**: `>= 10.0.0` (pinned in [`package.json`](package.json): `pnpm@12.11.2`)
- **Rust**: `stable`, Edition 2024 with `clippy` and `rustfmt` (via [`rust-toolchain.toml`](rust-toolchain.toml))
- **System libraries (Debian/Ubuntu)**:
  ```bash
  sudo apt-get install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf libgtk-3-dev libasound2-dev libpulse-dev libgl1-mesa-dri libegl-mesa0
  ```

```bash
pnpm install
pnpm tauri dev
```

---

## Common Commands

This repository requires **pnpm** only (enforced by [`scripts/enforce-pnpm.mjs`](scripts/enforce-pnpm.mjs)). Run commands on a native host, inside `./scripts/podman-dev.sh shell`, after `source scripts/podman-env.sh`, or prefixed with `./scripts/podman-dev.sh`.

| Command | Purpose |
| :--- | :--- |
| `pnpm dev` | Start Vite web dev server (`http://localhost:1420`). |
| `pnpm tauri dev` | Run Tauri v2 desktop app in debug mode. |
| `pnpm tauri dev --release` | Run Tauri v2 desktop app with the Rust release profile. |
| `pnpm tauri:mcp` | Run desktop app with the dev-only AI MCP inspection bridge (`127.0.0.1:9223`). |
| `pnpm run sync` | Run `svelte-kit sync` (also triggered by `prepare` and `typecheck`). |
| `pnpm typecheck` | Run `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`. |
| `pnpm lint` | Run ESLint including module boundary checks (`eslint-plugin-boundaries`). |
| `pnpm test` | Run Vitest unit, property-based, and conformance suites. |
| `pnpm test:coverage` | Run Vitest with v8 coverage reporting. |
| `pnpm run check:i18n` | Verify key and placeholder parity across `src/locales/en/` and `src/locales/id/`. |
| `pnpm run check:icons` | Validate PNG/ICO/ICNS binaries, Apple `.icon`, `.desktop`, and Flatpak icons. |
| `pnpm run brand:icons` | Regenerate cross-OS icons from `assets/brand/`. |
| `pnpm build` | Build static SPA bundle to `dist/`. |
| `pnpm run check:budget` | Validate bundle and static media size budgets (`:ci` requires `dist/`). |
| `pnpm run gate:frontend` | Run `lint`, `typecheck`, `check:i18n`, `test`, `build`, `check:budget:ci`, and `verify-dist.mjs`. |
| `pnpm run check:version` | Verify version parity across manifests (`pnpm run sync:version` updates them). |
| `pnpm run license:check` | Check `AGPL-3.0-only` headers (`pnpm run license:add` inserts missing headers). |
| `pnpm run audit:footprint` | Measure asset, `dist/`, and release bundle sizes. |
| `pnpm run tool:replay` | Run deterministic typing session replay tool. |
| `bash scripts/ci/run-quality-gate.sh --stage all` | Run the full host gate (`meta` → `frontend` → `rust`). Supports `--stage meta\|frontend\|rust\|all`. |

---

## Project Structure

```text
TYPING_FREEX/
├── .agent/rules/          # Engineering and safety rules (00 through 10)
├── .github/workflows/     # Manual per-OS GitHub Actions CI/CD workflows
├── .forgejo/workflows/    # Manual per-OS Codeberg / Forgejo Actions workflows
├── .devcontainer/         # Rootless Podman devcontainer config
├── assets/brand/          # Canonical SVG icon masters
├── content-packs/         # Bundled offline quotes, tech, wordlists, learning, keyboard layouts
├── docs/                  # Architecture, database schema, Podman, Git, updater, and release guides
├── flatpak/               # Flatpak manifest and AppStream metadata
├── scripts/               # Build, CI, Podman, brand icon, budget, license, and version scripts
├── src/
│   ├── app.css            # Tailwind CSS v4 entry point and Skeleton imports
│   ├── core/              # Pure headless TypeScript (zero Svelte/DOM/store imports)
│   │   ├── achievements/  # Mission registry, evaluators, overflow tier system
│   │   ├── analytics/     # Activity heatmap core
│   │   ├── app/           # Version metadata, About info, single-version changelog parser
│   │   ├── audio/         # Web Audio idle/preload power policy
│   │   ├── caret/         # Smooth caret timing and snap policy
│   │   ├── classic/       # Arena surface metrics, layout budget, assist placement
│   │   ├── donate/        # Support/Donate allowlist config and policy
│   │   ├── external/      # Compile-time external URL allowlist
│   │   ├── hand-guide/    # Classic ASCII hand geometry and sprite compiler
│   │   ├── ipc/           # Tauri IPC contracts and domain-modular mock handlers
│   │   ├── keymap/        # Physical layout geometry, shift preview, reactive pulse evaluation
│   │   ├── learning/      # Curriculum loader, drill synthesizer, evaluator, sprite hand guide, TypingMeter
│   │   ├── text-tools/    # Sanitizer, tokenizer, wordlist/quote loaders, text analyzer
│   │   ├── typing-engine/ # State machine, WPM/accuracy/consistency math, TextBuffer, PRNG
│   │   ├── update/        # Manual update checker policy and capability contracts
│   │   └── window/        # Window chrome and idle activity policies
│   ├── lib/
│   │   ├── modules/       # Feature domains (classic, learning, games isolated by ESLint)
│   │   │   ├── modes/     # classic/, learning/, games/
│   │   │   ├── about/, analytics/, custom-text/, database/, donate/, history/
│   │   │   ├── main-menu/, mode-select/, profile/, result/, settings/
│   │   │   └── typing-shared/, typing-sound/, update/, welcome/
│   │   ├── shared/        # Skeleton v5 UI wrappers, styles, audio engines, stores, actions
│   │   └── shell/         # AppShell, custom window chrome, splash screen, viewport policies
│   ├── locales/           # Modular English (en/) and Indonesian (id/) dictionaries
│   └── routes/            # SvelteKit static SPA router (ssr: false, csr: true)
├── src-tauri/             # Rust backend (Tauri v2, rusqlite, CPAL, updater)
│   ├── linux/             # Freedesktop .desktop template
│   ├── migrations/        # Canonical SQL migrations (profile/ and registry/)
│   ├── resources/         # Apple Icon Composer bundle (TypingFreeX.icon/)
│   └── src/
│       ├── audio/         # CPAL device supervisor, mixer, SPSC queue, power/buffer policy
│       ├── commands/      # Thin async IPC adapters (spawn_blocking_task)
│       ├── content_pack_codec.rs # Shared JSON/pack codec for build.rs and commands/content.rs
│       ├── db/            # Dual-DB manager, migrations, *_repo.rs, backup, validator
│       ├── domain/        # Pure validation and scoring rules
│       ├── platform/      # Linux WebView safety, window chrome/icon, external URLs, updater service/policy
│       └── text_import/   # Encoding detection, compression, and line-delta diffing
└── tests/                 # Unit, property-based, and conformance test suites
```

---

## Architecture Highlights & Bundle Budgets

- **Strict module separation**: `src/core/**` and `src/lib/**/logic/**` contain zero Svelte, DOM, or store imports (enforced via `eslint-plugin-boundaries`). Mode domains (`classic`, `learning`, `games`) never cross-import.
- **Unidirectional pipelines**: Major subsystems (Tape Mode, CPAL audio, Dual-DB migrations, Classic and Learning shortcuts, Result Screen, Learning curriculum, gamification, and Rust-only updater) isolate pure policy/presenter code from UI and platform I/O.
- **Offline content single source**: `dist/` ships wordlists and quotes once; Rust embeds only a compact language capability manifest rather than duplicating full bundles.
- **Security boundary**: `tauri-plugin-updater` runs in Rust only with `requireSignedVersion: true` and no `@tauri-apps/plugin-updater` JS package or WebView `updater:*` permissions. External URL opening is restricted to a compile-time allowlist.

### Enforced Bundle Budgets

Checked via `pnpm run check:budget:ci` ([`scripts/check-bundle-budget.mjs`](scripts/check-bundle-budget.mjs)):

| Artifact | Limit |
| :--- | :--- |
| Initial JS (entry + vendor, gzip) | `<= 150 KB` |
| Initial CSS (gzip) | `<= 32 KB` |
| Lazy JS / CSS chunk (gzip) | `<= 60 KB` per chunk |
| Bundled fonts total | `<= 120 KB` |
| Content-pack chunks (`text-tools` / `content-packs-*`) | `<= 3 MB` uncompressed |
| Static sounds (`dist/sounds/`) | `<= 4.80 MiB` |
| Hand guide spritesheet (`hand-guide-spritesheet.png`) | `<= 3.50 MiB` |
| Total `dist/` footprint | `<= 13.00 MiB` |

---

## Offline Content Packs

All typing material lives under `content-packs/` and works offline without external fetches. Available packs evolve over time — inspect the manifest files for the current catalog:

- **Quotes** ([`content-packs/quotes/_list.json`](content-packs/quotes/_list.json)): Multi-language literary, historical, and philosophical quote collections.
- **Learning** ([`content-packs/learning/_manifest.json`](content-packs/learning/_manifest.json)): Structured touch-typing curriculum covering home row through speed, symbols, keypad, coding essentials, and mastery checks.
- **Tech** (`content-packs/tech/`): `INFRA/` (infrastructure, containers, web servers, CLI, Git, SQL, and foundational idioms) and `CODE/` (programming languages, algorithmic practice sets, markup, configs, and editor scripting).
- **Wordlists & Keyboard Layouts**: Multi-language wordlists (`content-packs/wordlists/`) and physical keyboard layout definitions (`content-packs/keyboard-layouts/`).

---

## Documentation & Contributing

Contributions are welcome — read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

| Document | Topic |
| :--- | :--- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Setup, coding rules, workflows, quality gate, and PR checklist |
| [AGENTS.md](AGENTS.md) | Repository governance and anti-regression rules (see also [`.agent/rules/`](.agent/rules/)) |
| [CHANGELOG.md](CHANGELOG.md) | Release and unreleased change history |
| [SECURITY.md](SECURITY.md) | Security boundaries and vulnerability disclosure policy |
| [docs/podman-dev-guide.md](docs/podman-dev-guide.md) | Rootless Podman setup, Distrobox routing, and troubleshooting |
| [docs/database-schema.md](docs/database-schema.md) | Dual-DB SQLite schema, ER diagrams, and import validator |
| [docs/git-workflow-guide.md](docs/git-workflow-guide.md) | Git, SSH/tokens, `gh`, versioning, and license header workflow |
| [docs/updater-setup-guide.md](docs/updater-setup-guide.md) | Minisign keypair setup and Rust-only in-app updater guide |
| [docs/release-workflow-guide.md](docs/release-workflow-guide.md) | Modular per-OS CI/CD architecture and artifact verification |
| [docs/github-release-guide.md](docs/github-release-guide.md) | Publishing releases on GitHub |
| [docs/codeberg-guide.md](docs/codeberg-guide.md) | Mirroring, Forgejo Actions, and Codeberg releases |

---

## License

Licensed under the [GNU Affero General Public License v3.0 only (`AGPL-3.0-only`)](LICENSE).
