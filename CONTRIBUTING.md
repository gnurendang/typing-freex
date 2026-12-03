# Contributing to Typing FreeX

Thank you for your interest in contributing to the Offline Typing Test Engine!

## 1. Development Principles

- **Offline Only**: No remote telemetry, network requests, or external CDN dependencies are permitted.
- **PNPM Only (Constraint C-02)**: Do not use `npm` or `yarn`. Never commit `package-lock.json` or `yarn.lock`.
- **Architectural Boundaries**:
  - `src/core/` is a pure headless engine with zero UI dependencies and must not import from `src/lib/`.
  - `src/lib/modules/` may import from `src/core/` and `src/lib/shared/`.
  - No `{@html ...}` unescaped HTML injection is allowed without strict sanitization (SEC-07).
  - All Phosphor icon imports must be named from `phosphor-svelte` (e.g. `import { Keyboard, Play } from 'phosphor-svelte'`).
- **UI Design System & Aesthetics**:
  - Mandatory use of **Skeleton UI v5.0.1** and shared UI components (`AppButton`, `AppCard`, `AppDialog`, `AppSelect`, etc.) with semantic `--tt-*` design tokens.
  - Adhere to the **Layer Economy principle**:
    - Layer 1 (Canvas): `var(--tt-bg)`
    - Layer 2 (Content): Solid elevated surfaces `var(--tt-surface)`
    - Layer 3 (Chrome): Floating chrome/navigation/modals.
  - No raw standard Tailwind CSS classes or AI slop for interactive components.
  - Review detailed rules in [`.agent/rules/`](.agent/rules/) and [`AGENTS.md`](AGENTS.md).
- **AGPL-3.0 License Headers**:
  - Every source code file (`.ts`, `.svelte`, `.rs`, `.css`, `.html`, `.sh`, `.sql`) must include the official AGPL-3.0-only header from [`license-header.txt`](license-header.txt).
  - Install `google/addlicense` once (`go install github.com/google/addlicense@v1.2.0`), then run `pnpm run license:add` for new files and verify with `pnpm run license:check`.
- **Single-Source Versioning & Manual CI/CD**:
  - Never manually edit version numbers across multiple manifests; use `bash scripts/sync-version.sh` (`pnpm run sync:version` / `pnpm run check:version`).
  - CI and release workflows use manual `workflow_dispatch` (pushes do not trigger Actions automatically). See [`docs/git-workflow-guide.md`](docs/git-workflow-guide.md), [`docs/release-workflow-guide.md`](docs/release-workflow-guide.md), [`docs/github-release-guide.md`](docs/github-release-guide.md), and [`docs/codeberg-guide.md`](docs/codeberg-guide.md).

## 2. Definition of Done Checklist (§8.4)

Before submitting a Pull Request, verify all checks pass:

```bash
# 0. Version parity & AGPL-3.0 license headers
pnpm run check:version
pnpm run license:check

# 1. Type check
pnpm typecheck

# 2. Linting (boundaries & styling)
pnpm lint

# 3. Unit tests
pnpm test

# 4. i18n parity check
pnpm run check:i18n

# 5. Production build & bundle budgets
pnpm build
pnpm run check:budget

# 6. Rust checks
cd src-tauri && cargo check --locked && cargo clippy --locked -- -D warnings && cargo test --locked
```
