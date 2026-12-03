# Rootless Podman Development Guide — Typing FreeX

Develop, test, lint, and run Tauri v2 inside an isolated **rootless Podman** container (`ubuntu:24.04` dev + `ubuntu:22.04` portable release builder) without installing Node.js, PNPM, Rust, or WebKitGTK headers on your host OS.

---

## 1. Do `pnpm` and `cargo` Use Podman Automatically?

**No — bare commands still use your terminal `PATH`.** Choose any of these 3 ways to ensure commands run **inside Podman**:

| Mode | Command | Best For |
| :--- | :--- | :--- |
| **A. Session Auto-Forward** | `source scripts/podman-env.sh` | Type regular `pnpm tauri dev --release`, `pnpm test`, or `cargo clippy` in that terminal — everything routes into Podman automatically (revert with `typing-freex-unshim`). |
| **B. Interactive Shell** | `./scripts/podman-dev.sh shell` | Drop straight into `/workspace` inside the container and run bare `pnpm` / `cargo` commands. |
| **C. Single-Command Wrapper** | `./scripts/podman-dev.sh pnpm ...`<br>`./scripts/podman-dev.sh cargo ...` | Run one isolated command cleanly from your normal host prompt (auto-forwards GUI sockets for `pnpm tauri*`). |

> **Why not wrap `podman` inside `package.json`?**
> `package.json` scripts also run *inside* the container and on GitHub/Forgejo CI runners. Wrapping them with `podman` would cause container-in-container loops and break CI.

---

## 2. Quick Start

```bash
# 1. Build image & install dependencies into Podman named volume (strict pnpm)
./scripts/podman-dev.sh build
./scripts/podman-dev.sh install

# 2. Launch Tauri v2 desktop app (debug or release profile)
./scripts/podman-dev.sh tauri
./scripts/podman-dev.sh tauri-release

# 3. Or run arbitrary pnpm / cargo commands directly in Podman
./scripts/podman-dev.sh pnpm tauri dev --release
./scripts/podman-dev.sh cargo test --manifest-path src-tauri/Cargo.toml --locked

# 4. Run full verification gate inside Podman (TS, ESLint, Vitest, i18n, budget, license, clippy, cargo test)
./scripts/podman-dev.sh gate
```

---

## 3. Command Reference (`scripts/podman-dev.sh`)

| Command | Action Inside Container |
| :--- | :--- |
| `build` | Builds `dev` image (`ubuntu:24.04`, Node `24.18.0`, `pnpm@12.11.2`, Rust `stable`, `addlicense`). |
| `up` / `down` | Starts/stops background container via `compose.yaml`. |
| `shell` | Opens interactive `bash` inside container with GUI/audio forwarding. |
| `install` | Runs `pnpm install --frozen-lockfile` (automatically triggers `prepare` → `svelte-kit sync`) into the isolated `node_modules` volume. |
| `dev` | Runs Vite web dev server on `http://127.0.0.1:1420`. |
| `tauri` | Runs `pnpm tauri dev` with Wayland/X11, PipeWire/PulseAudio, D-Bus, and `/dev/dri`. |
| `tauri-release` | Runs `pnpm tauri dev --release` with GUI/audio forwarding. |
| `tauri-mcp` | Runs `pnpm tauri:mcp` (dev-only MCP bridge on `127.0.0.1:9223`). |
| `pnpm <args...>` | Runs any `pnpm` command inside container (auto GUI when first arg is `tauri` or `tauri:mcp`). |
| `cargo <args...>` | Runs any `cargo` command inside container. |
| `exec <cmd...>` | Runs any custom command inside container. |
| `gate` | Delegates to `scripts/ci/run-quality-gate.sh --stage all` (meta, lint, typecheck, i18n, tests, build, strict bundle budget, license, Clippy, Rust tests). |
| `build-portable` | Builds portable `glibc 2.35+` AppImage & `.deb` via `ubuntu:22.04` target. |
| `doctor` | Prints detected environment (`host`, `distrobox`, or `in-container`), Podman backend, storage mode, compose provider, and GUI passthrough status. |
| `clean` | Removes container and named Podman volumes (`node_modules`, `target`, stores). |

---

## 4. Troubleshooting

### `lchown /etc/shadow: invalid argument` (`insufficient UIDs or GIDs in user namespace`)
- **Why**: Your active `/etc/subuid` & `/etc/subgid` have no mapped range (`65536` IDs) for `$USER` (common on unconfigured hosts or inside Distrobox/nested containers), so unpacking multi-UID system files fails.
- **Automatic Handling**: `scripts/podman/env-detect.sh` automatically detects missing `/etc/subuid` mappings on the target Podman host and applies `--storage-opt overlay.ignore_chown_errors=true`, `--build-arg APT_SINGLE_UID=1`, `--user 0:0 --network=host`, and `--ipc=private` (when `/dev/mqueue` is absent) cleanly, requiring zero host configuration changes.
- **Automatic Distrobox Host-Exec Routing (100% Native Detection)**:
  - Inside **Distrobox** (`/run/.containerenv` or `/.dockerenv` + `CONTAINER_ID` / `DISTROBOX_ENTER_PATH` + `distrobox-host-exec`), `scripts/podman-dev.sh` automatically routes `podman` commands through `distrobox-host-exec` (with symlink loop protection if `podman` is already symlinked to `distrobox-host-exec`) and verifies workspace/GUI socket paths on the host.
  - Directly on a **native bare-metal host**, `distrobox-host-exec` is **never** invoked.
  - Override with `TYPING_FREEX_HOST_PODMAN=1` (require `distrobox-host-exec`) or `TYPING_FREEX_HOST_PODMAN=0` (force local `podman`). Run `./scripts/podman-dev.sh doctor` to inspect active routing.
- **Recommended Bare-Metal Linux Host Setup** (for full multi-UID isolation):
  ```bash
  sudo usermod --add-subuids 100000-165535 --add-subgids 100000-165535 "$USER"
  podman system migrate
  ```

### Blank Window / Wayland / NVIDIA
- `src-tauri/src/platform/linux_webview.rs` automatically sets `WEBKIT_DMABUF_RENDERER_FORCE_SHM=1` and `__NV_DISABLE_EXPLICIT_SYNC=1` when NVIDIA is present while preserving DMA-BUF on Intel/AMD Mesa. `--ipc=host` avoids WebKitGTK shared-memory crashes.

### Isolated Volumes (Host Disk Cleanliness)
- `node_modules/`, `src-tauri/target/`, `/pnpm-store`, `/cargo`, and `~/.local/share` live exclusively in Podman named volumes — nothing is written into host system directories or repo build folders.
