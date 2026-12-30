# Contributing to Typing FreeX

Thank you for contributing to Typing FreeX. Read [README.md](README.md) for the project overview and [AGENTS.md](AGENTS.md) (paired with local-only `.agent/rules/`) for repository governance before making changes.

---

## 1. Environment Setup

### Option A: Rootless Podman (Clean Host)

See [docs/podman-dev-guide.md](docs/podman-dev-guide.md) for volume layout and Distrobox routing.

```bash
./scripts/podman-dev.sh build
./scripts/podman-dev.sh install
./scripts/podman-dev.sh doctor
./scripts/podman-dev.sh gate
```

### Option B: Native Host

- **Node.js**: `>= 22.17.0` (`.node-version`: `24.18.0`)
- **pnpm**: `>= 10.0.0` (`pnpm@12.11.2` pinned in `package.json`)
- **Rust**: `stable`, Edition 2024 with `clippy` and `rustfmt` (`rust-toolchain.toml`)
- **Linux system libraries (Debian/Ubuntu)**:
  ```bash
  sudo apt-get install -y libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf libgtk-3-dev libasound2-dev libpulse-dev libgl1-mesa-dri libegl-mesa0
  ```
- **License header checker (optional locally, required in CI)**:
  ```bash
  go install github.com/google/addlicense@v1.2.0
  ```

> **pnpm only:** `npm` and `yarn` are blocked by [`scripts/enforce-pnpm.mjs`](scripts/enforce-pnpm.mjs). Never commit `package-lock.json` or `yarn.lock`.

---

## 2. Architecture & Coding Standards

- **Offline-first & no telemetry:** Core app features must not make network requests or load external CDN assets. The WebView CSP remains locked to local IPC (`connect-src 'self' ipc: http://ipc.localhost https://ipc.localhost`). Optional update checks and downloads run strictly in Rust and are manual by default.
- **Module boundaries (enforced by ESLint):**
  - `src/core/**` and `src/lib/**/logic/**` must stay pure (no Svelte, DOM, `window`/`document`, or reactive stores).
  - `src/lib/modules/modes/classic`, `learning`, and `games` are isolated and must not cross-import.
  - `src/lib/modules/` may import from `src/core/` and `src/lib/shared/`, not from sibling mode internals.
- **Frontend & TypeScript:**
  - Use Svelte 5 Runes (`$state`, `$derived`, `$props`, `$effect`, snippets) and strict TypeScript.
  - Do not add `@ts-ignore`, `eslint-disable`, or relax lint/test rules.
  - Do not use unsanitized `{@html ...}` or `innerHTML`.
  - Do not call `navigator.mediaDevices` (blocked by ESLint and `scripts/ci/verify-dist.mjs`).
  - Use named imports from `phosphor-svelte` (no other icon libraries).
- **UI System:**
  - **Skeleton UI `5.0.1`** is locked. Use shared wrappers in `src/lib/shared/ui/` (`AppButton`, `AppCard`, `AppDialog`, `AppSegmented`, etc.).
  - **Tailwind CSS v4** is configured in `src/app.css` only (no `tailwind.config.js`).
  - Follow the 3-tier **Layer Economy** (Canvas → Solid Content Surfaces → Floating Chrome) using semantic `--tt-*` tokens, `>= 0.8125rem` (`13px`) UI typography, and `>= 44px` interactive targets.
- **Rust backend:**
  - Keep `src-tauri/src/commands/*.rs` as thin async adapters (`spawn_blocking_task`) delegating to `src-tauri/src/db/*_repo.rs` and pure `src-tauri/src/domain/*.rs` modules.
  - Keep `tauri-plugin-updater` Rust-only (`strip = false`, `requireSignedVersion: true`). Never add `@tauri-apps/plugin-updater` to `package.json` or grant `updater:*` permissions in `src-tauri/capabilities/default.json`.
  - Do not commit `low-speed-limit = 0` into a global `.cargo/config.toml`.

---

## 3. Common Contribution Workflows

- **Localization (`i18n`):** Add or update keys in both `src/locales/en/` and `src/locales/id/` (no hardcoded UI text in components). Verify parity with `pnpm run check:i18n`.
- **Database schema changes:** Add canonical SQL migrations under `src-tauri/migrations/{profile,registry}/`, keep validation in sync in `src-tauri/src/db/validate.rs`, and update [docs/database-schema.md](docs/database-schema.md).
- **Brand icons:** Edit the SVG masters in `assets/brand/`, then run `pnpm run brand:icons` and `pnpm run check:icons`.
- **Versioning:** `package.json` is the single source of truth. Never edit manifest versions separately — use `bash scripts/sync-version.sh` (`pnpm run sync:version` / `pnpm run check:version`), which keeps `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`, and `flatpak/com.typing_freex.app.metainfo.xml` aligned.
- **Adding dependencies:** Explain why existing dependencies cannot cover the need, check bundle budget impact, verify `AGPL-3.0-only` compatibility, and get maintainer approval before running `pnpm add` or `cargo add`.
- **License headers:** Every new source file (`.ts`, `.svelte`, `.rs`, `.css`, `.html`, `.sh`, `.sql`) must include the header from [`license-header.txt`](license-header.txt). `pnpm run license:check` and `pnpm run license:add` run `google/addlicense` plus `scripts/license-svelte.mjs` for `.svelte` components.
- **CI/CD workflows:** Workflows under `.github/workflows/` and `.forgejo/workflows/` are manually triggered (`workflow_dispatch` / `workflow_call`). Do not re-add automatic `push` or `pull_request` triggers.

---

## 4. Verification & Quality Gate

Run the unified quality gate once after finishing your edits (all checks must pass with zero errors and zero warnings):

```bash
bash scripts/ci/run-quality-gate.sh --stage all
```

You can also run individual stages (`--stage meta`, `--stage frontend`, `--stage rust`, or `--skip-license` if `addlicense` is not installed locally).

Equivalently, run the checks individually from the repository root:

```bash
# Metadata, version parity, workflow contracts, Flatpak metadata, icons, and license headers
pnpm run check:version
node scripts/ci/verify-workflows.mjs
bash scripts/ci/verify-flatpak-preflight.sh --metadata-only
pnpm run check:icons
pnpm run license:check

# Frontend gate (lint, typecheck with svelte-kit sync, i18n, tests, build, bundle budget, dist audit)
pnpm run gate:frontend

# Rust gate
cargo check --manifest-path src-tauri/Cargo.toml --locked
cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

> **Slow crates.io sparse index:** If `cargo fetch` stalls (`curl [28]`), use `bash scripts/ci/resolve-rust-deps.sh --verify` instead of retrying `cargo check` directly.

---

## 5. Pull Request Checklist

- [ ] Changes stay focused and minimal; no unrelated edits or unrequested dependency bumps.
- [ ] Only `pnpm` was used; no `package-lock.json` or `yarn.lock` added.
- [ ] New source files include the `AGPL-3.0-only` header from `license-header.txt`.
- [ ] Localization keys and placeholders match across `src/locales/en/` and `src/locales/id/` (if UI text changed).
- [ ] Relevant tests under `tests/` (or Rust unit tests) were added or updated.
- [ ] `bash scripts/ci/run-quality-gate.sh --stage all` (or the applicable stages) passes with 0 errors and 0 warnings.
- [ ] All contributions are licensed under `AGPL-3.0-only`.

---

## 6. Further Reading

- [docs/git-workflow-guide.md](docs/git-workflow-guide.md) — Git, SSH/tokens, `gh`, versioning, and `addlicense`
- [docs/podman-dev-guide.md](docs/podman-dev-guide.md) — Rootless Podman workflow and troubleshooting
- [docs/database-schema.md](docs/database-schema.md) — SQLite Dual-DB schema and quarantine import validator
- [docs/updater-setup-guide.md](docs/updater-setup-guide.md) — Minisign signing and Rust-only updater setup
- [docs/release-workflow-guide.md](docs/release-workflow-guide.md) — Modular per-OS CI/CD architecture
- [docs/github-release-guide.md](docs/github-release-guide.md) — GitHub release process
- [docs/codeberg-guide.md](docs/codeberg-guide.md) — Codeberg mirroring and Forgejo Actions
- [LICENSE](LICENSE) — Full `AGPL-3.0-only` license text
