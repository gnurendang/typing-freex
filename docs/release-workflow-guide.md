# Panduan Arsitektur CI/CD & Rilis — Typing FreeX

Dokumen ini menjelaskan arsitektur modular pipeline CI/CD **Typing FreeX** pada GitHub Actions (`.github/workflows/`) dan Codeberg / Forgejo Actions (`.forgejo/workflows/`), pemisahan workflow per target OS (`gnu-linux-release.yml`, `windows-release.yml`, `macos-release.yml`), standar penamaan artefak kanonikal, jaminan *reproducible build*, kompatibilitas arsitektur CPU, serta verifikasi integritas rilis FOSS.

> [!TIP]
> Untuk panduan operasional terperinci per topik, lihat:
> - [`docs/git-workflow-guide.md`](git-workflow-guide.md) — Tutorial lengkap Git, SSH/Token, `gh`, versi tunggal, dan `google/addlicense`.
> - [`docs/github-release-guide.md`](github-release-guide.md) — Langkah operasional menerbitkan GitHub Release.
> - [`docs/codeberg-guide.md`](codeberg-guide.md) — Mirroring, Forgejo Actions, dan Codeberg Releases.

---

## 1. Arsitektur Modular Per-OS (UNIX Pipeline)

Seluruh pipeline dipisah ketat menjadi modul kecil dengan satu tanggung jawab (*Rule of Separation* & *Rule of Modularity*), hanya dipicu secara **manual** (`workflow_dispatch`) atau lewat komposisi internal `workflow_call`, dan berbagi skrip pipa tunggal di [`scripts/ci/`](../scripts/ci/):

```text
Manual Trigger (`gh workflow run release.yml` / Web UI / Forgejo API)
        │
        ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Stage 0: resolve-release (`scripts/ci/resolve-release.sh`)           │
│  • Single-source version parity (`scripts/sync-version.sh --check`)  │
│  • Auto-detect tag `v<version>` dari `package.json`                  │
│  • Kunci `commit_sha` deterministik untuk seluruh stage              │
└──────────────────────────────────────────────────────────────────────┘
        │
        ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Stage 1: quality-gate.yml (Reusable `workflow_call`)                 │
│  • Lockfile guard (PNPM only, no npm/yarn)                           │
│  • AGPL-3.0 license check (`scripts/ci/check-license.sh --check`)    │
│  • Shell syntax (`bash -n`) & workflow contract (`verify-workflows`) │
│  • Frontend: lint, typecheck (auto-sync), check:i18n, test           │
│  • Rust: cargo check/clippy/test (`--locked`)                        │
│  • Production build + strict bundle budget (`check:budget:ci`)       │
└──────────────────────────────────────────────────────────────────────┘
        │  (Hanya lanjut bila 100% lulus)
        ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Stage 2: Per-OS Reusable Builders (Paralel, `workflow_call`)         │
│                                                                      │
│  ├─► gnu-linux-release.yml (GNU/Linux x86_64):                       │
│  │     • AppImage + DEB di container `ubuntu:22.04` atas             │
│  │       `ubuntu-24.04` (bootstrap `git`, `glibc 2.35+`, SBOM)       │
│  │     • Flatpak GNOME 51 di `ubuntu-24.04` (`elfutils` + preflight) │
│  ├─► windows-release.yml (Windows x86_64, `windows-2025`):           │
│  │     • NSIS Ringan (`embedBootstrapper`) + MSI + Opsional Offline    │
│  │     • Fail-fast Stage 2 Base64 Minisign check (`verify-updater-sig`)│
│  └─► macos-release.yml (orkestrator tipis di `ubuntu-24.04`):        │
│        • `lib/macos-worker-json.mjs` (pool + fields + classifier)    │
│        • `classify-macos-worker.sh` (adapter tipis CLI)              │
│        • `lib/script-path-guard.mjs` (guard path `__dirname` `.mjs`) │
│        • `run-macos-pool-fallback.sh` (`--strategy hedged`, waves)   │
│        • Races `macos-15-intel`, `macos-26-intel`, `macos-15`, `macos-26`│
│        • `--allow-unavailable` selaras `!require_all_targets`        │
│        • `macos-attach-release.yml` (susulkan DMG ke Draft Release)  │
│        • Cache bersama per arsitektur (`macos-pool-shared`)          │
│        • `CARGO_TARGET_*_RUSTFLAGS` + ThinLTO macOS + dist reuse     │
│        • Cancel pool kalah otomatis saat 1 runner acquired           │
└──────────────────────────────────────────────────────────────────────┘
        │
        ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Stage 3: publish-release (Atomik, Default Draft Aman)                │
│  • `scripts/ci/rename-artifacts.sh`  (penamaan kanonikal + `.sig`)   │
│  • `scripts/ci/generate-updater-manifest.mjs` (`latest.json` ringan) │
│  • `scripts/ci/generate-checksums.sh` (SHA256 + SHA512)              │
│  • Optional GPG detached signatures (`.asc`)                         │
│  • `actions/attest@v4` (SLSA build provenance attestation)           │
│  • `scripts/ci/generate-release-notes.sh` (changelog + checksums)    │
│  • `softprops/action-gh-release@v3` (Draft default: true)            │
└──────────────────────────────────────────────────────────────────────┘
```

### Perintah Cepat `gh` (Rekomendasi untuk Pemula)

| Kebutuhan | Perintah | Keterangan |
| :--- | :--- | :--- |
| **Cek kualitas lengkap (Harian / Pra-Rilis)** | `gh workflow run ci.yml -f run_windows=true -f run_macos=true` | Menjalankan quality gate di GNU/Linux + Windows + macOS. 100% aman (read-only). |
| **Rilis lengkap otomatis (Semua OS, Aman)** | `gh workflow run release.yml` | Otomatis ambil versi dari `package.json`, jalankan quality gate, bangun semua installer GNU/Linux, Windows, & macOS sebagai **Draft** aman. |
| **Uji/Bangun 1 OS saja secara terpisah** | `gh workflow run gnu-linux-release.yml` | Dapat juga memanggil `windows-release.yml` atau `macos-release.yml` secara mandiri. |
| **Pantau progres di terminal** | `gh run watch` | Menampilkan log status real-time sampai selesai. |

### Inventaris Workflow & Skrip Pipa

| Workflow | Pemicu | Tanggung Jawab |
| :--- | :--- | :--- |
| [`.github/workflows/release.yml`](../.github/workflows/release.yml) | `workflow_dispatch` | Orkestrator rilis 4-tahap lintas OS (Resolve + Gate + Per-OS Builders + Publish Draft Release). |
| [`.github/workflows/gnu-linux-release.yml`](../.github/workflows/gnu-linux-release.yml) | `workflow_call` + `workflow_dispatch` | Build GNU/Linux x86_64 (`.AppImage` & `.deb` di container `ubuntu:22.04` + `.flatpak` GNOME 51). |
| [`.github/workflows/windows-release.yml`](../.github/workflows/windows-release.yml) | `workflow_call` + `workflow_dispatch` | Build Windows x86_64 (`windows-2025`) NSIS ringan (`embedBootstrapper`), opsional standalone offline NSIS, & MSI. |
| [`.github/workflows/macos-release.yml`](../.github/workflows/macos-release.yml) | `workflow_call` + `workflow_dispatch` | Orkestrator tipis murni build-only macOS (`ubuntu-24.04`, `contents: read` + `actions: write`) yang men-dispatch worker terisolasi secara **hedged parallel race** (`--strategy hedged`, maks 4 concurrent) via `run-macos-pool-fallback.sh` + `classify-macos-worker.sh` (adapter tipis atas `scripts/ci/lib/macos-worker-json.mjs`, memakai `RUNNER_ACQUIRED` karena `gh run view --json jobs` tidak menyertakan `runner_name`) dengan cleanup plural `.macos-worker-active-run-ids`. |
| [`.github/workflows/macos-attach-release.yml`](../.github/workflows/macos-attach-release.yml) | `workflow_dispatch` | Recovery attacher khusus (`contents: write` terisolasi di sibling job `attach-macos-assets`) yang memanggil `macos-release.yml` lalu menyusulkan `.dmg` & memperbarui checksum/catatan rilis via `scripts/ci/attach-release-assets.sh` tanpa melanggar izin statis `release.yml`. |
| [`.github/workflows/macos-build-worker.yml`](../.github/workflows/macos-build-worker.yml) | `workflow_dispatch` (API) | Worker tunggal terisolasi (`CARGO_PROFILE_RELEASE_LTO=thin`, `timeout-minutes: 45`, reuse `prebuilt-frontend-dist` opsional) yang menjalankan `build-macos-dual` (`arm64` + `x86_64` `.dmg`). |
| [`.github/actions/setup-toolchain/action.yml`](../.github/actions/setup-toolchain/action.yml) | Composite Action | Instalasi terpadu PNPM, Node.js, Rust, Cargo cache, deps frontend, & `pnpm run sync`. |
| [`.github/actions/build-macos-dual/action.yml`](../.github/actions/build-macos-dual/action.yml) | Composite Action | Build sekuensial `arm64` + `x86_64` DMG (`cache_tauri: 'false'`, target-scoped `CARGO_TARGET_*_RUSTFLAGS`, skip `vite build` saat `dist/` sudah ada). |
| [`.github/workflows/quality-gate.yml`](../.github/workflows/quality-gate.yml) | `workflow_call` | Gerbang kualitas reusable (dipanggil oleh `ci.yml` dan `release.yml`). |
| [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | `workflow_dispatch` | Menjalankan quality gate GNU/Linux (+ Windows & macOS opsional). |
| [`.github/workflows/license-check.yml`](../.github/workflows/license-check.yml) | `workflow_dispatch` | Audit header lisensi AGPL-3.0 via `scripts/ci/check-license.sh`. |
| [`.github/workflows/codeql.yml`](../.github/workflows/codeql.yml) | `workflow_dispatch` + mingguan | Analisis keamanan CodeQL v4 (`javascript-typescript`). |
| [`.forgejo/workflows/release.yml`](../.forgejo/workflows/release.yml) | `workflow_dispatch` | Orkestrator rilis 4-tahap Codeberg / Forgejo Actions (Resolve + Gate + Per-OS Builders + Idempotent API Publish). |
| [`.forgejo/workflows/gnu-linux-release.yml`](../.forgejo/workflows/gnu-linux-release.yml) | `workflow_call` + `workflow_dispatch` | Build GNU/Linux `x86_64` (`.AppImage` & `.deb` di container `ubuntu:22.04` atau host fallback + `.flatpak` GNOME 51). |
| [`.forgejo/workflows/windows-release.yml`](../.forgejo/workflows/windows-release.yml) | `workflow_call` + `workflow_dispatch` | Build Windows `x86_64` self-hosted NSIS (`embedBootstrapper`), standalone offline NSIS, & MSI. |
| [`.forgejo/workflows/macos-release.yml`](../.forgejo/workflows/macos-release.yml) | `workflow_call` + `workflow_dispatch` | Build macOS self-hosted native `arm64` & `x86_64` `.dmg` ad-hoc `"-"`. |
| [`.forgejo/workflows/quality-gate.yml`](../.forgejo/workflows/quality-gate.yml) | `workflow_call` | Gerbang kualitas reusable untuk Codeberg (dipanggil oleh `.forgejo/workflows/{ci,release}.yml`). |
| [`.forgejo/workflows/ci.yml`](../.forgejo/workflows/ci.yml) | `workflow_dispatch` | Menjalankan quality gate GNU/Linux (+ Windows & macOS self-hosted opsional) di Codeberg. |
| [`.forgejo/workflows/license-check.yml`](../.forgejo/workflows/license-check.yml) | `workflow_dispatch` | Audit mandiri header lisensi AGPL-3.0 di Codeberg via `scripts/ci/check-license.sh`. |

---

## 2. Konvensi Penamaan Artefak Kanonikal

Semua berkas rilis dinormalisasi secara deterministik oleh [`scripts/ci/rename-artifacts.sh`](../scripts/ci/rename-artifacts.sh) mengikuti pola:

```text
TypingFreeX-{VERSION}-{os}-{arch}.{ext}
```

### Platform GNU/Linux (`x86_64`, Kompatibel x86-64 v1 / v2 / v3 & `glibc 2.35+`)

| Nama Berkas | Format | Target Distro |
| :--- | :--- | :--- |
| `TypingFreeX-0.1.0-gnu-linux-x86_64.AppImage` | Portable Offline AppImage | Lintas distro GNU/Linux modern & LTS (`chmod +x` lalu jalankan tanpa internet) |
| `TypingFreeX-0.1.0-gnu-linux-x86_64.deb` | Debian Package | Debian 12+, Ubuntu 22.04+, Linux Mint, Pop!_OS |
| `TypingFreeX-0.1.0-gnu-linux-x86_64.flatpak` | Flatpak Single-File Bundle | Universal (GNOME 51 runtime — Fedora, Arch, Debian, Ubuntu, openSUSE, SteamOS) |

### Platform Microsoft Windows (`x86_64`, Windows 10 & Windows 11)

| Nama Berkas | Format | Keterangan |
| :--- | :--- | :--- |
| `TypingFreeX-0.1.0-windows-x86_64-setup.exe` | NSIS Setup Installer (Ringan) | Installer utama ber-LZMA + *WebView2 `embedBootstrapper`* (memakai Edge WebView2 bawaan Windows 10/11 secara offline, ukuran sangat ringan) |
| `TypingFreeX-0.1.0-windows-x86_64-offline-setup.exe` | NSIS Standalone Offline Installer | Installer mandiri zero-internet bagi Windows lawas tanpa Edge WebView2 Runtime |
| `TypingFreeX-0.1.0-windows-x86_64.msi` | Windows MSI Installer | Installer `.msi` ringan ber-`embedBootstrapper` untuk deployment enterprise / GPO |

### Platform Apple macOS (`arm64` & `x86_64`, macOS 11+)

| Nama Berkas | Format | Keterangan |
| :--- | :--- | :--- |
| `TypingFreeX-0.1.0-macos-arm64.dmg` | Apple Silicon DMG | Native Apple M-series (`aarch64-apple-darwin`), *ad-hoc signed* (`-`), ukuran ringkas |
| `TypingFreeX-0.1.0-macos-x86_64.dmg` | Intel Mac DMG | Native Intel (`x86_64-apple-darwin`), *ad-hoc signed* (`-`), ukuran ringkas |

### Berkas Integritas & Supply Chain FOSS

| Nama Berkas | Fungsi |
| :--- | :--- |
| `SHA256SUMS.txt` | Hash kriptografis SHA-256 seluruh artefak rilis (terurut alfabetis). |
| `SHA512SUMS.txt` | Hash kriptografis SHA-512 seluruh artefak rilis (terurut alfabetis). |
| `latest.json` + `*.sig` | Manifest pembaruan Tauri v2 (`tauri-plugin-updater` `2.14.1`, `requireSignedVersion: true`) — hanya dihasilkan bila `TAURI_SIGNING_PRIVATE_KEY` tersedia. Windows `windows-x86_64-nsis` selalu menunjuk `*-setup.exe` ringan (~11 MB, *reuses WebView2*). |
| `SHA256SUMS.txt.asc` / `SHA512SUMS.txt.asc` | Tanda tangan GPG terpisah *(dihasilkan bila secret GPG dikonfigurasi)*. |
| `SBOM-rust.txt` | Software Bill of Materials dependensi Rust (`cargo tree --locked`). |
| GitHub Attestation (`actions/attest@v4`) | Bukti asal-usul build SLSA terverifikasi lewat `gh attestation verify`. |

---

## 3. Reproducible Builds, Ukuran Ringkas, & Kompatibilitas Arsitektur

1. **Deterministic Timestamps**: `SOURCE_DATE_EPOCH` disetel dari timestamp commit Git terakhir (`scripts/ci/configure-build-env.sh`).
2. **Path Sanitization**: `RUSTFLAGS` meremap direktori workspace dan direktori `~/.cargo` ke prefix kanonikal (`/workspace`, `/cargo`).
3. **Locked Dependencies**: Frontend memakai `pnpm install --frozen-lockfile`, backend Rust memakai `--locked` dengan `Cargo.lock` terkunci serta `rust-toolchain.toml`.
4. **Arsitektur & Ukuran Optimal**:
   - **x86_64 (GNU/Linux, Windows, Intel macOS)**: `-C target-cpu=x86-64` (SSE2 baseline) bersama `opt-level = "s"`, `lto = true`, `codegen-units = 1`, `panic = "abort"`, dan `strip = false` (mempertahankan penanda `__TAURI_BUNDLE_TYPE` untuk deteksi format updater `nsis`/`msi`/`appimage`/`deb`).
   - **Apple Silicon (`aarch64-apple-darwin`)**: `-C target-cpu=apple-m1` dengan build native terpisah dari `x86_64` sehingga ukuran `.dmg` ~50% lebih kecil daripada binary universal.
   - **GNU/Linux AppImage Portable**: Dibangun di container `ubuntu:22.04` (`glibc 2.35+`) dengan `bundleMediaFramework: false` agar ukuran tetap ringan dan berjalan di distro lama maupun terbaru tanpa crash `.relr.dyn`.

---

## 4. Verifikasi Integritas untuk Pengguna Akhir

### GNU/Linux

```bash
sha256sum --check --ignore-missing SHA256SUMS.txt
sha512sum --check --ignore-missing SHA512SUMS.txt

# Jika tanda tangan GPG tersedia:
gpg --verify SHA256SUMS.txt.asc SHA256SUMS.txt

# Verifikasi SLSA provenance (opsional via GitHub CLI):
gh attestation verify ./TypingFreeX-0.1.0-gnu-linux-x86_64.AppImage --owner OWNER
```

### macOS

```bash
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
shasum -a 512 -c SHA512SUMS.txt --ignore-missing
```

### Windows (PowerShell)

```powershell
Get-FileHash -Algorithm SHA256 .\TypingFreeX-0.1.0-windows-x86_64-setup.exe
Get-FileHash -Algorithm SHA512 .\TypingFreeX-0.1.0-windows-x86_64-setup.exe
```

---

## 5. Instalasi Cepat Pengguna Akhir (Offline)

### AppImage (GNU/Linux — 100% Standalone Offline)

```bash
chmod +x ./TypingFreeX-0.1.0-gnu-linux-x86_64.AppImage
./TypingFreeX-0.1.0-gnu-linux-x86_64.AppImage
```

### Debian / Ubuntu (`.deb`)

```bash
sudo apt install ./TypingFreeX-0.1.0-gnu-linux-x86_64.deb
```

### Flatpak (GNU/Linux — Universal, GNOME 51)

```bash
flatpak install --user ./TypingFreeX-0.1.0-gnu-linux-x86_64.flatpak
flatpak run com.typing_freex.app
```

### Windows 10 / 11

Jalankan `TypingFreeX-0.1.0-windows-x86_64-setup.exe` (atau `.msi` untuk deployment domain). WebView2 offline installer sudah tersemat sehingga dapat dipasang sepenuhnya luring.

### macOS 11+ (Apple Silicon & Intel)

Buka `TypingFreeX-0.1.0-macos-arm64.dmg` (Apple Silicon) atau `TypingFreeX-0.1.0-macos-x86_64.dmg` (Intel), seret `Typing FreeX.app` ke `/Applications`. Karena rilis FOSS ini memakai penandatanganan *ad-hoc* (`-`) tanpa sertifikat Apple berbayar, pada peluncuran pertama klik kanan aplikasi lalu pilih **Open**, atau jalankan:

```bash
xattr -cr "/Applications/Typing FreeX.app"
```
