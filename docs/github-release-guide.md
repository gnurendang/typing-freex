# Panduan Operasional GitHub Releases — Typing FreeX

Dokumen ini membahas langkah demi langkah cara menyiapkan, memicu, memverifikasi, dan memublikasikan rilis desktop resmi **Typing FreeX** di GitHub menggunakan pipeline manual [`.github/workflows/release.yml`](../.github/workflows/release.yml).

> [!TIP]
> **Ringkasan Cepat untuk Pemula (TL;DR)**
> Anda **tidak perlu** mengetik nomor versi atau `-f tag=...` secara manual saat menjalankan rilis. Seluruh pipeline otomatis membaca versi dari [`package.json`](../package.json) dan secara default membuat **Draft Release** agar aman diperiksa terlebih dahulu:
> 1. *(Opsional jika ingin naik versi)* `bash scripts/sync-version.sh --bump patch` (atau `minor` / `major`), lalu perbarui `CHANGELOG.md` dan `git push origin main`.
> 2. Jalankan 1 perintah all-rounder aman: `gh workflow run release.yml`
> 3. Pantau progres: `gh run watch`
> 4. Buka halaman **Releases** di GitHub, periksa semua berkas installer pada Draft, lalu klik **Publish release**.

---

## 1. Prasyarat Repositori GitHub

Sebelum menjalankan rilis pertama kali, pastikan pengaturan berikut aktif di repositori GitHub:

1. **Workflow Permissions**:
   - Buka **Settings → Actions → General → Workflow permissions**.
   - Pilih **Read and write permissions** (atau pastikan workflow memiliki `permissions: contents: write`, yang sudah dideklarasikan di `release.yml`).
2. **Opsional — GPG Signing Secrets** (direkomendasikan untuk distribusi FOSS):
   - Buka **Settings → Secrets and variables → Actions → New repository secret**.
   - Tambahkan `GPG_PRIVATE_KEY` (berisi ASCII-armored private key dari `gpg --armor --export-secret-keys <KEY_ID>`).
   - Tambahkan `GPG_PASSPHRASE` (jika private key memakai passphrase).
   - Publikasikan public key Anda (`gpg --armor --export <KEY_ID>`) agar pengguna bisa memverifikasi `SHA256SUMS.txt.asc` dan `SHA512SUMS.txt.asc`.
3. **In-App Updater Minisign Keypair (`tauri-plugin-updater` `2.14.1`)**:
   - Buat keypair sekali saja secara lokal (jangan commit private key!):
     ```bash
     pnpm tauri signer generate -w ~/.tauri/typing-freex.key
     ```
   - Salin **public key** (`.pub`) ke `src-tauri/tauri.conf.json` pada `plugins.updater.pubkey` (aman di-commit ke Git).
   - Simpan **private key** ke GitHub Actions Secrets sebagai `TAURI_SIGNING_PRIVATE_KEY` (dan opsional `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`).
   - Selama private key belum disetel, pipeline tetap lulus bersih tanpa menulis `latest.json` palsu, dan aplikasi menyembunyikan tombol update in-app secara aman.
   - **Perilaku Windows**: Pass 1 (`*-setup.exe`, `embedBootstrapper`, ~11 MB) dan `.msi` ditandatangani serta masuk `latest.json`. Pass 2 (`*-offline-setup.exe`, ~295–300 MB) **tidak** ditandatangani dan **tidak** masuk `latest.json`, sehingga pengguna offline installer tetap hanya mengunduh ~11 MB saat update (WebView2 dan data `%APPDATA%`/`%LOCALAPPDATA%` tetap utuh).

---

## 2. Alur Rilis Langkah Demi Langkah

### Langkah 1: Tentukan / Sinkronkan Versi Aplikasi

Jika Anda ingin merilis versi yang **sudah terpasang saat ini** di `package.json`, cukup pastikan semua file sinkron. Jika ingin **menaikkan versi** terlebih dahulu, jalankan `--bump`:

```bash
# Cek versi aplikasi saat ini (otomatis dari package.json)
bash scripts/sync-version.sh --print

# (Opsional) Naikkan versi sekaligus di package.json, tauri.conf.json, dan Cargo.toml:
#   --bump patch  -> perbaikan bug kecil (mis. 0.1.0 -> 0.1.1)
#   --bump minor  -> fitur baru          (mis. 0.1.0 -> 0.2.0)
#   --bump major  -> perubahan besar     (mis. 0.1.0 -> 1.0.0)
bash scripts/sync-version.sh --bump minor

# Perbarui Cargo.lock agar cocok dengan Cargo.toml
cargo check --manifest-path src-tauri/Cargo.toml

# Pastikan ketiga berkas versi 100% sinkron
pnpm run check:version
```

### Langkah 2: Perbarui `CHANGELOG.md` dan Metadata Flatpak

1. Pindahkan entri di bawah `## [Unreleased]` pada [`CHANGELOG.md`](../CHANGELOG.md) ke heading versi baru sesuai output `bash scripts/sync-version.sh --print` (format Keep a Changelog, misalnya `## [X.Y.Z] - YYYY-MM-DD`).
2. Tambahkan entri `<release version="X.Y.Z" date="YYYY-MM-DD">` di [`flatpak/com.typing_freex.app.metainfo.xml`](../flatpak/com.typing_freex.app.metainfo.xml).
3. Uji ekstraksi changelog secara lokal (otomatis memakai versi di `package.json`):
   ```bash
   bash scripts/ci/extract-changelog.sh "$(bash scripts/sync-version.sh --print)" CHANGELOG.md
   ```

### Langkah 3: Jalankan Gerbang Kualitas Lokal

Pastikan seluruh pemeriksaan lulus **0 error dan 0 warning** sebelum mendorong ke GitHub:

```bash
pnpm run license:check
pnpm run check:version
pnpm typecheck && pnpm lint && pnpm test && pnpm run check:i18n && pnpm build && pnpm run check:budget:ci
cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml --locked

# Atau jalankan seluruh tahap sekaligus via satu skrip gerbang terpadu:
bash scripts/ci/run-quality-gate.sh --stage all
```

### Langkah 4: Commit, Push ke `main`, dan Buat Annotated Tag Otomatis

Semua perintah di bawah membaca tag otomatis dari `package.json` sehingga bebas salah ketik:

```bash
TAG="$(bash scripts/sync-version.sh --tag)"

git add package.json src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock CHANGELOG.md flatpak/com.typing_freex.app.metainfo.xml
git commit -m "chore(release): prepare $TAG"
git push origin main

# Buat & push annotated tag otomatis sesuai versi aplikasi
git tag -a "$TAG" -m "Release Typing FreeX $TAG"
git push origin "$TAG"
```

> [!IMPORTANT]
> Mem-push commit atau tag **TIDAK** akan langsung membangun rilis. Rilis hanya berjalan ketika Anda memicunya secara sadar lewat **Manual Dispatch** di Langkah 5.
> *(Catatan ramah pemula: jika Anda lupa menjalankan `git tag` lokal, workflow `release.yml` di Langkah 5 tetap dapat berjalan dan otomatis menautkan tag `v<version>` dari `package.json` ke commit `main` saat rilis dipublikasikan.)*

### Langkah 5: Picu Workflow Rilis (Manual Dispatch — Tanpa Ketik Tag!)

#### Cara A: Menggunakan GitHub CLI (`gh`) — Direkomendasikan

```bash
# Perintah all-rounder paling aman & stabil:
# - Otomatis membaca versi/tag dari package.json (tidak perlu -f tag=...)
# - Otomatis membuat Draft (tersembunyi) agar aman ditinjau sebelum live
gh workflow run release.yml

# Pantau eksekusi pipeline secara langsung di terminal
gh run watch
```

Opsi lanjutan bila dibutuhkan:

```bash
# Langsung publikasikan ke publik tanpa lewat Draft (pakai hanya jika sudah 100% yakin)
gh workflow run release.yml -f draft=false

# Tandai sebagai rilis uji coba / Pre-release (tetap aman di mode Draft)
gh workflow run release.yml -f prerelease=true
```

#### Cara B: Melalui Website GitHub

1. Buka repositori GitHub → tab **Actions**.
2. Pilih workflow **Release** di sidebar kiri.
3. Klik tombol **Run workflow**.
4. Isi formulir:
   - **Use workflow from**: `main`
   - **tag**: **biarkan kosong** *(otomatis mendeteksi `v<version>` dari `package.json`)*
   - **prerelease**: `false` *(centang `true` hanya untuk alpha/beta/rc)*
   - **draft**: `true` *(sudah tercentang otomatis agar aman)*
   - **run_license_check**: `true`
5. Klik **Run workflow**.

---

## 3. Apa yang Dikerjakan Pipeline Secara Otomatis?

1. **Stage 0 (`resolve-release`)**: Memanggil `scripts/ci/resolve-release.sh` untuk mengecek konsistensi versi (`sync-version.sh --check`), membaca versi aplikasi dari `package.json`, lalu menentukan tag kanonikal `v<version>` dan commit SHA target secara deterministik.
2. **Stage 1 (`quality-gate`)**: Menjalankan [`quality-gate.yml`](../.github/workflows/quality-gate.yml) pada commit target (lockfile guard, AGPL-3.0 header check via `scripts/ci/check-license.sh`, validasi sintaks `bash -n scripts/ci/*.sh` + kontrak workflow `scripts/ci/verify-workflows.mjs`, version parity, lint, typecheck dengan auto-`svelte-kit sync`, i18n parity, Vitest, Rust clippy & test, Vite build, dan strict bundle budget `check:budget:ci`). Jika ada 1 kegagalan, proses berhenti sebelum membangun installer.
3. **Stage 2 (Per-OS Modular Builders via `workflow_call`)**: Berjalan paralel sesuai modul OS masing-masing:
   - **[`gnu-linux-release.yml`](../.github/workflows/gnu-linux-release.yml)**:
     - Membangun `.AppImage` & `.deb` di dalam container `ubuntu:22.04` pada runner `ubuntu-24.04` (bootstrap `ca-certificates git` → checkout → `install-gnu-linux-deps.sh --base-tools`, `glibc 2.35+`, `bundleMediaFramework: false`), serta menghasilkan `SBOM-rust.txt` (`cargo tree --locked`).
     - Membangun `.flatpak` GNOME 51 di runner `ubuntu-24.04` (`--ci-flatpak-userns`, memasang & memverifikasi `elfutils` [`eu-strip`, `eu-elfcompress`]) dengan preflight fail-fast `scripts/ci/verify-flatpak-preflight.sh --all` **sebelum** kompilasi Rust (`<url type="homepage">` wajib di `flatpak/com.typing_freex.app.metainfo.xml`, tanpa `|| true` pada `appstreamcli validate`), lalu dikemas via `scripts/ci/build-flatpak.sh`.
   - **[`windows-release.yml`](../.github/workflows/windows-release.yml)**:
     - Membangun NSIS `-setup.exe` ringan (`lzma` + WebView2 `embedBootstrapper`), varian opsional standalone offline NSIS (`-offline-setup.exe` ber-`offlineInstaller`), dan `.msi` di runner `windows-2025`.
   - **[`macos-release.yml`](../.github/workflows/macos-release.yml)**:
     - Orkestrator tipis di `ubuntu-24.04` (`actions: write` khusus job `macos-release`) yang menjalankan **hedged parallel race** (`--strategy hedged`, maks 4 worker paralel dari batas 5 macOS job publik GitHub Free) ke worker terisolasi [`macos-build-worker.yml`](../.github/workflows/macos-build-worker.yml) (`CARGO_PROFILE_RELEASE_LTO=thin`, `cache_tauri: 'false'`, reuse `prebuilt-frontend-dist` Stage 1, cache bersama `macos-pool-shared` per arsitektur). Begitu 1 runner berhasil *acquired*, seluruh pool lain langsung dibatalkan otomatis sehingga antrean macOS tidak lagi terbuang 60 menit berurutan.
4. **Stage 3 (`publish-release`)**:
   - Menormalisasi seluruh nama berkas menjadi `TypingFreeX-{VERSION}-{os}-{arch}.{ext}` melalui `scripts/ci/rename-artifacts.sh`.
   - Menghasilkan `SHA256SUMS.txt` dan `SHA512SUMS.txt` terurut secara deterministik (`scripts/ci/generate-checksums.sh`).
   - Menandatangani berkas checksum secara GPG (`.asc`) jika secret GPG tersedia.
   - Menghasilkan attestasi SLSA build provenance (`actions/attest@v4`, aktif otomatis pada repositori publik).
   - Mengekstrak changelog dari `CHANGELOG.md` dan merakit halaman GitHub Release lengkap via `scripts/ci/generate-release-notes.sh`.

---

## 4. Memverifikasi Draft & Publikasi

Secara default, `gh workflow run release.yml` membuat **Draft Release** agar Anda bisa mengecek semuanya dengan tenang:

1. Buka tab **Releases** di GitHub dan klik draft `Typing FreeX v{VERSION}`.
2. Pastikan semua berkas hadir:
   - `TypingFreeX-{VERSION}-gnu-linux-x86_64.AppImage`
   - `TypingFreeX-{VERSION}-gnu-linux-x86_64.deb`
   - `TypingFreeX-{VERSION}-gnu-linux-x86_64.flatpak`
   - `TypingFreeX-{VERSION}-windows-x86_64-setup.exe` (+ `.sig` bila signing aktif)
   - `TypingFreeX-{VERSION}-windows-x86_64-offline-setup.exe` *(tanpa `.sig` dan tidak pernah dimasukkan ke `latest.json`)*
   - `TypingFreeX-{VERSION}-windows-x86_64.msi` (+ `.sig` bila signing aktif)
   - `latest.json` *(bila `TAURI_SIGNING_PRIVATE_KEY` disetel)*
   - `TypingFreeX-{VERSION}-macos-arm64.dmg`
   - `TypingFreeX-{VERSION}-macos-x86_64.dmg`
   - `SHA256SUMS.txt` & `SHA512SUMS.txt` (+ `.asc` bila GPG aktif)
   - `SBOM-rust.txt`
3. Klik tombol **Publish release** di GitHub, atau publikasikan lewat terminal tanpa mengetik tag manual:
   ```bash
   gh release edit "$(bash scripts/sync-version.sh --tag)" --draft=false
   ```

---

## 5. Troubleshooting Rilis

- **Error `Version mismatch detected!`**: Versi di `package.json`, `src-tauri/tauri.conf.json`, dan `src-tauri/Cargo.toml` berbeda. Jalankan `pnpm run sync:version`, commit & push ke `main`, lalu jalankan ulang `gh workflow run release.yml`.
- **Error `Tag 'vX.Y.Z' does not match package.json version`**: Terjadi bila Anda memakai override `-f tag=...` yang tidak sama dengan versi di `package.json`. Cukup jalankan `gh workflow run release.yml` tanpa `-f tag=...` agar otomatis sinkron.
- **Ingin menguji/membangun 1 OS atau Flatpak saja**: Jalankan `gh workflow run gnu-linux-release.yml` (atau tambahkan `-f build_appimage_deb=false -f build_flatpak=true` khusus Flatpak), `gh workflow run windows-release.yml`, atau `gh workflow run macos-release.yml` secara terpisah.
- **Error `Invalid Tauri v2 signature format` / `Signed version mismatch`**: `@tauri-apps/cli` menulis `.sig` sebagai Base64 satu baris (`dW50cnVzdGVk...`), bukan teks mentah multi-baris. Validasi dipusatkan di `scripts/ci/lib/minisign-sig.mjs` dan diperiksa fail-fast di Stage 2 lewat `scripts/ci/verify-updater-sig.mjs`. Pastikan selalu menandatangani lewat `tauri build` atau `tauri signer sign --app-version <versi>`.
- **Semua pool macOS GitHub-hosted tidak tersedia (`The job was not acquired by Runner of type hosted`, GitHub Discussion `#211885`)**: Saat `require_all_targets: false`, `release.yml` tetap menerbitkan Draft GNU/Linux + Windows + `latest.json` secara hijau dengan `::warning::` (`macos_status=runner_unavailable`). Setelah kapasitas macOS GitHub pulih, susulkan kedua `.dmg` + perbarui checksum & catatan rilis **tanpa rebuild Linux/Windows** lewat 1 perintah:
  ```bash
  gh workflow run macos-attach-release.yml -f attach_to_tag=v0.1.6 -f max_waves=3
  ```
- **Header lisensi gagal pada berkas baru**: Jalankan `pnpm run license:add` secara lokal, commit & push, lalu ulangi.
