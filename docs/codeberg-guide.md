# Panduan Codeberg, Mirroring & Forgejo Actions — Typing FreeX

Dokumen ini menjelaskan cara menghosting atau mencerminkan (*mirror*) repositori **Typing FreeX** di **Codeberg** (berbasis **Forgejo**), mengonfigurasi **Forgejo Actions** modular per target OS dengan self-hosted runner, serta menerbitkan rilis luring resmi ke Codeberg Releases.

---

## 1. Menyiapkan Repositori & Dual-Remote di Codeberg

1. Buat repositori baru di [https://codeberg.org](https://codeberg.org) (misalnya `OWNER/typing_freex`) tanpa inisialisasi README/LICENSE agar riwayat Git tetap identik.
2. Tambahkan Codeberg sebagai remote kedua pada repositori lokal Anda:
   ```bash
   git remote add codeberg git@codeberg.org:OWNER/typing_freex.git
   git remote -v
   ```
3. Push seluruh branch utama dan tag ke Codeberg:
   ```bash
   git push codeberg main
   git push codeberg --tags
   ```

### Tips: Push Sekaligus ke GitHub dan Codeberg

```bash
# Push branch utama ke kedua remote sekaligus
git push origin main && git push codeberg main

# Push tag versi aplikasi saat ini ke kedua remote secara otomatis (tanpa ketik tag manual)
TAG="$(bash scripts/sync-version.sh --tag)"
git push origin "$TAG" && git push codeberg "$TAG"
```

---

## 2. Token Akses Codeberg (`CODEBERG_TOKEN`)

Untuk memicu workflow lewat API atau memastikan otorisasi penuh saat membuat rilis (termasuk skenario lintas job/tag):

1. Masuk ke **Codeberg → Settings → Applications → Generate New Token**.
2. Beri nama token (contoh: `typing-freex-release-bot`).
3. Pilih izin minimal:
   - `write:repository` (membuat rilis, memperbarui draft, dan mengunggah aset rilis)
4. Salin token yang dihasilkan.
5. Di repositori Codeberg, buka **Settings → Actions → Secrets → Add Secret**:
   - **Name**: `CODEBERG_TOKEN`
   - **Value**: *(tempel token Anda)*
6. *(Opsional)* Tambahkan `GPG_PRIVATE_KEY` dan `GPG_PASSPHRASE` jika ingin menandatangani berkas `SHA256SUMS.txt` dan `SHA512SUMS.txt` secara otomatis lewat [`scripts/ci/sign-checksums.sh`](../scripts/ci/sign-checksums.sh).

> [!NOTE]
> Jika `CODEBERG_TOKEN` belum diatur, [`release.yml`](../.forgejo/workflows/release.yml) otomatis melakukan fallback ke `GITHUB_TOKEN` (`FORGEJO_TOKEN`) yang disediakan Forgejo per job. Menyiapkan `CODEBERG_TOKEN` tetap disarankan agar manajemen tag/draft rilis selalu konsisten.

---

## 3. Arsitektur Modular `.forgejo/workflows/` (Sejajar GitHub Actions)

Codeberg menjalankan **Forgejo Actions** yang membaca berkas workflow modular dari [`.forgejo/workflows/`](../.forgejo/workflows/):

| Workflow | Pemicu | Tanggung Jawab |
| :--- | :--- | :--- |
| [`.forgejo/workflows/release.yml`](../.forgejo/workflows/release.yml) | `workflow_dispatch` | Orkestrator rilis 4-tahap (Resolve → Quality Gate → Per-OS Builders → Publish Idempoten). |
| [`.forgejo/workflows/quality-gate.yml`](../.forgejo/workflows/quality-gate.yml) | `workflow_call` | Gerbang kualitas reusable (syntax bash, version parity, AGPL-3.0 header, lint, typecheck, i18n, Vitest, Rust clippy/test, production build, bundle budget). |
| [`.forgejo/workflows/gnu-linux-release.yml`](../.forgejo/workflows/gnu-linux-release.yml) | `workflow_call` + `workflow_dispatch` | Build GNU/Linux `x86_64` (`.AppImage` & `.deb` di container `ubuntu:22.04` agar portabel `glibc 2.35+` atau fallback `:host` + `.flatpak` GNOME 51). |
| [`.forgejo/workflows/windows-release.yml`](../.forgejo/workflows/windows-release.yml) | `workflow_call` + `workflow_dispatch` | Build Windows `x86_64` installer luring (NSIS `lzma` + embedded WebView2 `offlineInstaller`, dan `.msi`). |
| [`.forgejo/workflows/macos-release.yml`](../.forgejo/workflows/macos-release.yml) | `workflow_call` + `workflow_dispatch` | Build macOS native terpisah `arm64` (`apple-m1`) & `x86_64` `.dmg` dengan *ad-hoc signing* (`"-"`). |
| [`.forgejo/workflows/ci.yml`](../.forgejo/workflows/ci.yml) | `workflow_dispatch` | Pemanggil manual `quality-gate.yml` untuk GNU/Linux (+ opsional Windows & macOS). |
| [`.forgejo/workflows/license-check.yml`](../.forgejo/workflows/license-check.yml) | `workflow_dispatch` | Audit mandiri header lisensi `AGPL-3.0-only` via `scripts/ci/check-license.sh`. |

Seluruh workflow memakai URL action resmi Forgejo/GitHub secara eksplisit (`https://data.forgejo.org/actions/checkout@v6`, `https://code.forgejo.org/forgejo/upload-artifact@v4` & `download-artifact@v4`, `https://github.com/pnpm/action-setup@v6`, `https://github.com/dtolnay/rust-toolchain@stable`), dengan langkah cache opsional (`continue-on-error: true`) agar tetap berjalan mulus meskipun server cache runner belum diaktifkan.

---

## 4. Menyiapkan Self-Hosted `forgejo-runner`

> [!IMPORTANT]
> Runner publik Codeberg (`codeberg-tiny` 2m, `codeberg-small` 5m, `codeberg-medium` 10m) memiliki batas waktu ketat dan hanya mendukung Linux. Untuk kompilasi penuh Rust + Tauri v2 + Flatpak maupun target Windows/macOS, gunakan **self-hosted `forgejo-runner`**.

### A. GNU/Linux (`self-hosted` + opsional Docker `ubuntu:22.04`)

1. Aktifkan Actions di repositori Codeberg: **Settings → Units → Actions → Enable Repository Actions**.
2. Ambil Registration Token di **Settings → Actions → Runners → Create new runner**.
3. Pasang dependensi host sekali saja (termasuk untuk Flatpak GNOME 51):
   ```bash
   sudo apt-get update
   sudo apt-get install -y --no-install-recommends \
     build-essential pkg-config libssl-dev \
     libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev patchelf \
     libgtk-3-dev libxdo-dev libasound2-dev libpulse-dev squashfs-tools \
     flatpak flatpak-builder ostree elfutils curl wget file git gnupg

   # Pasang GNOME 51 runtime untuk paket Flatpak
   flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
   flatpak install --user -y flathub org.gnome.Platform//51 org.gnome.Sdk//51

   # Pastikan Node 24, PNPM 12, Rust stable, dan Go + addlicense tersedia di PATH
   go install github.com/google/addlicense@v1.2.0
   ```
4. Unduh binary resmi `forgejo-runner` dari [https://code.forgejo.org/forgejo/runner/releases](https://code.forgejo.org/forgejo/runner/releases), lalu daftarkan dengan label sesuai kebutuhan:
   - **Mode Host + Docker (Direkomendasikan — AppImage portabel `glibc 2.35+`)**:
     Daftarkan label `ubuntu-24.04:docker://node:24-bookworm` (untuk container `ubuntu:22.04`) dan `self-hosted:host` (untuk `quality-gate`, Flatpak, & publish), lalu jalankan `forgejo-runner daemon`.
   - **Mode Host Saja (Tanpa Docker)**:
     Daftarkan `--labels self-hosted:host`, lalu saat menjalankan `release.yml` atau `gnu-linux-release.yml` setel input `use_portable_container=false`.

### B. Windows & macOS Self-Hosted Runners (Opsional Lintas OS)

Codeberg tidak menyediakan runner Windows/macOS bawaan, sehingga pada [`release.yml`](../.forgejo/workflows/release.yml) nilai default `build_windows` dan `build_macos` adalah **`false`** agar rilis GNU/Linux tidak pernah macet menunggu runner eksternal. Jika Anda menghubungkan `forgejo-runner` pada mesin Windows/macOS:
- **Windows (`windows-x86_64:host`)**: Pasang Git for Windows (Bash), Node 24, PNPM 12, Rust (`x86_64-pc-windows-msvc`), dan Visual Studio Build Tools.
- **macOS (`macos-arm64:host` / `macos-x86_64:host`)**: Pasang `brew install forgejo-runner`, Xcode Command Line Tools, Node 24, PNPM 12, dan Rust stable (`aarch64-apple-darwin` / `x86_64-apple-darwin`).
- Aktifkan `build_windows=true` dan/atau `build_macos=true` saat menjalankan `release.yml`, atau jalankan [`windows-release.yml`](../.forgejo/workflows/windows-release.yml) / [`macos-release.yml`](../.forgejo/workflows/macos-release.yml) secara mandiri.

---

## 5. Memicu Workflow Codeberg Secara Manual

Semua workflow Codeberg menggunakan **`workflow_dispatch` ONLY** (tidak berjalan otomatis saat `git push`).

### Cara A: Via Web UI Codeberg

1. Buka repositori di Codeberg → tab **Actions**.
2. Pilih workflow (`CI Quality Gate (Codeberg)`, `Release (Codeberg)`, `GNU/Linux Release (Codeberg)`, `Windows Release (Codeberg)`, `macOS Release (Codeberg)`, atau `License Header Check (Codeberg)`).
3. Klik **Run workflow**. Untuk `Release (Codeberg)`, **biarkan kolom `tag` kosong** agar otomatis mengambil versi dari `package.json` dan biarkan `draft` tetap aktif (`true`), lalu jalankan.

### Cara B: Via Forgejo REST API (`curl`)

```bash
# Memicu Release workflow di Codeberg (otomatis tag dari package.json, aman mode Draft)
curl -fsSL -X POST \
  "https://codeberg.org/api/v1/repos/OWNER/typing_freex/actions/workflows/release.yml/dispatches" \
  -H "Authorization: token ${CODEBERG_TOKEN}" \
  -H "Content-Type: application/json" \
  -d '{
    "ref": "main",
    "inputs": {
      "prerelease": "false",
      "draft": "true",
      "build_gnu_linux": "true",
      "use_portable_container": "true",
      "build_flatpak": "true",
      "build_windows": "false",
      "build_macos": "false"
    }
  }'
```

---

## 6. Alternatif: Mengunggah Aset Rilis dari GitHub ke Codeberg Secara Manual

Jika Anda membangun Windows/macOS di GitHub Actions dan ingin Codeberg Releases memiliki aset biner identik di seluruh OS:

1. Unduh seluruh aset rilis dari GitHub sesuai versi aplikasi saat ini:
   ```bash
   TAG="$(bash scripts/sync-version.sh --tag)"
   gh release download "$TAG" --dir "./release-${TAG}"
   ```
2. Verifikasi integritas lokal sebelum unggah ulang:
   ```bash
   (cd "./release-${TAG}" && sha256sum --check SHA256SUMS.txt && sha512sum --check SHA512SUMS.txt)
   ```
3. Buka **Codeberg → Releases → New Release** (atau perbarui Draft yang sudah ada), pilih tag `$TAG`, salin catatan rilis, dan unggah semua berkas di `./release-${TAG}/` (`gnu-linux` AppImage/DEB/Flatpak, Windows `.exe`/`.msi`, macOS `.dmg`, `SHA256SUMS.txt`, `SHA512SUMS.txt`, `.asc`, `SBOM-rust.txt`).
