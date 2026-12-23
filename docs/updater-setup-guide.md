# Typing FreeX In-App Updater Setup Guide (Bahasa Indonesia & English)

Complete, grounded step-by-step guide to verify the Rust `tauri-plugin-updater` `2.14.1` integration locally, generate your Minisign Ed25519 signing keypair, configure `src-tauri/tauri.conf.json` and GitHub Actions Secrets, and ship safe signed releases (`latest.json`).

**Pilih Bahasa / Choose Language:**
- [Bahasa Indonesia](#bahasa-indonesia)
- [English](#english)

**Related docs / Dokumen terkait:**
- [`docs/release-workflow-guide.md`](release-workflow-guide.md)
- [`docs/github-release-guide.md`](github-release-guide.md)

---

<a id="bahasa-indonesia"></a>
## Bahasa Indonesia

### Ringkasan Cepat

Sistem pembaruan dalam aplikasi (**in-app updater**) Typing FreeX memakai crate Rust resmi **`tauri-plugin-updater` `2.14.1`** tanpa paket JavaScript `@tauri-apps/plugin-updater` dan tanpa izin WebView `updater:*`.

Sebelum rilis produksi dapat menawarkan tombol update dalam aplikasi, Anda perlu menyelesaikan 4 langkah satu kali:
1. Memverifikasi dan memperbarui `Cargo.lock`, `clippy`, serta `cargo test` di komputer lokal (saat akses ke `crates.io` lancar).
2. Membuat keypair **Minisign** (`pnpm tauri signer generate`) satu kali.
3. Menyalin **public key** (`.pub`) ke `plugins.updater.pubkey` di [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json).
4. Menyimpan **private key** (dan password opsional) ke **GitHub Actions Secrets**.

> [!NOTE]
> Selama `plugins.updater.pubkey` masih kosong (`""`) atau `TAURI_SIGNING_PRIVATE_KEY` belum disetel di GitHub Secrets, aplikasi tetap berjalan normal tanpa crash (tombol update in-app disembunyikan secara aman) dan workflow rilis otomatis melewati pembuatan `latest.json`.

---

### Prasyarat

- **Rust & Cargo** (`rustc` + `cargo`, sesuai `src-tauri/Cargo.toml` edition `2024`).
- **Node.js `>= 22.17.0`** dan **`pnpm >= 10.0.0`** (wajib `pnpm`, bukan `npm`/`yarn`).
- **Koneksi internet stabil ke `crates.io` dan `github.com`** saat menjalankan `cargo check` pertama kali.
- **GitHub CLI (`gh`)** *(opsional, tetapi memudahkan pengaturan Secrets dan pemicu rilis)*.

---

### Langkah 1: Verifikasi & Resolusi Dependensi Rust Lokal

Karena `tauri-plugin-updater = "2.14.1"` baru ditambahkan ke [`src-tauri/Cargo.toml`](../src-tauri/Cargo.toml), Cargo harus memperbarui `src-tauri/Cargo.lock` untuk seluruh target lintas OS — termasuk metadata `system-configuration-sys` (ditarik secara kondisional macOS oleh `reqwest 0.13.5` -> `hyper-util 0.1.21` -> `system-configuration 0.7.0`).

Gunakan helper modular fail-fast [`scripts/ci/resolve-rust-deps.sh`](../scripts/ci/resolve-rust-deps.sh) yang mematikan multiplexing HTTP/2 (`CARGO_HTTP_MULTIPLEXING=false`) dan batas low-speed curl (`CARGO_HTTP_LOW_SPEED_LIMIT=0`) dengan timeout terbatas `120s`, memisahkan `cargo fetch` (retry jaringan) dari `cargo check --locked` (fail-fast kompilasi), sehingga tidak macet `curl [28]`, tidak mengulang error compiler, dan **tidak pernah** menjalankan `--locked` bila tahap resolusi gagal:

```bash
# Rekomendasi 1 perintah (fail-fast: resolve && clippy --locked && test --locked)
bash scripts/ci/resolve-rust-deps.sh --verify
```

Perintah manual setara (bila ingin menjalankan sendiri dengan `&&`):

```bash
CARGO_REGISTRIES_CRATES_IO_PROTOCOL=sparse \
CARGO_HTTP_MULTIPLEXING=false \
CARGO_HTTP_LOW_SPEED_LIMIT=0 \
CARGO_HTTP_TIMEOUT=120 \
CARGO_NET_RETRY=5 \
  cargo check --manifest-path src-tauri/Cargo.toml && \
cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings && \
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

#### Jika jaringan tetap memblokir indeks HTTP sparse (`index.crates.io`)

Gunakan opsi **fallback opt-in** `--git-index` (baru memakai `CARGO_NET_GIT_FETCH_WITH_CLI=true`, karena flag ini hanya berlaku untuk indeks Git, **bukan** HTTP sparse):

```bash
bash scripts/ci/resolve-rust-deps.sh --verify --git-index
```

> [!WARNING]
> Jangan menjalankan `cargo clippy --locked` atau `cargo test --locked` secara terpisah bila `cargo check` sebelumnya gagal — `Cargo.lock` belum terbarukan sehingga `--locked` pasti menolak berjalan (`cannot update the lock file ... because --locked was passed`).

> [!TIP]
> Jika muncul error compiler atau Clippy pada berkas Rust baru (`updater_policy.rs`, `updater_service.rs`, `commands/update.rs`, `db/manager.rs`, atau `lib.rs`), salin pesan error lengkapnya dari terminal agar bisa diperbaiki secara tepat sasaran tanpa mengubah logika lain.

#### Verifikasi Frontend & Kontrak Workflow (Opsional Cek Ulang)

Setelah `Cargo.lock` terbarukan, Anda dapat memverifikasi seluruh gerbang sekaligus:

```bash
pnpm run check:version
pnpm run license:check
node scripts/ci/verify-workflows.mjs
```

---

### Langkah 2: Buat Keypair Minisign (Satu Kali Saja)

Tauri v2 memverifikasi keaslian dan versi setiap berkas update memakai tanda tangan kriptografis **Minisign (Ed25519)**.

Jalankan perintah berikut **satu kali saja** di terminal lokal Anda (direkomendasikan memakai `pnpm`):

```bash
pnpm tauri signer generate -w ~/.tauri/typing-freex.key
```

Saat diminta password:
- Anda boleh memasukkan password kuat untuk mengenkripsi private key (ingat baik-baik atau simpan di password manager), **atau** tekan Enter jika tidak ingin memakai password.

Perintah ini otomatis membuat **dua berkas**:

| Berkas | Fungsi | Boleh di-commit ke Git? |
| :--- | :--- | :--- |
| `~/.tauri/typing-freex.key` | **Private key** (untuk menandatangani rilis di CI) | **DILARANG KERAS** |
| `~/.tauri/typing-freex.key.pub` | **Public key** (ditanam di aplikasi untuk memverifikasi update) | **YA (wajib dan aman)** |

> [!CAUTION]
> **Jangan pernah menghapus atau kehilangan berkas `~/.tauri/typing-freex.key`!**
> Simpan cadangan terenkripsi di tempat offline aman (misalnya password manager atau USB terenkripsi). Jika private key hilang, aplikasi yang sudah terpasang di perangkat pengguna dengan public key lama tidak akan bisa menerima update in-app otomatis lagi.

---

### Langkah 3: Masukkan Public Key ke `src-tauri/tauri.conf.json`

1. Tampilkan isi public key di terminal:
   ```bash
   cat ~/.tauri/typing-freex.key.pub
   ```
2. Salin seluruh isi string public key tersebut (biasanya berupa string base64 satu baris).
3. Buka [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json) lalu tempelkan ke field `plugins.updater.pubkey`:

```json
{
  "plugins": {
    "updater": {
      "pubkey": "TEMPEL_ISI_TYPING_FREEX_KEY_PUB_DI_SINI",
      "endpoints": [
        "https://github.com/gnurendang/typing-freex/releases/latest/download/latest.json"
      ],
      "requireSignedVersion": true,
      "windows": {
        "installMode": "passive"
      }
    }
  }
}
```

> [!IMPORTANT]
> Pastikan hal berikut **tetap** tidak diubah:
> - `"requireSignedVersion": true` (perlindungan terhadap CVE-2026-95625 / downgrade manifest).
> - `"createUpdaterArtifacts": true` di bawah `"bundle"`.
> - `src-tauri/capabilities/default.json` **tidak** memiliki izin `updater:*` (perlindungan terhadap CVE-2026-95624).
> - `src-tauri/Cargo.toml` menyetel `strip = false` (agar `__TAURI_BUNDLE_TYPE` tetap terbaca oleh bundler Tauri).
> - `app.security.csp` (`connect-src`) tetap ketat offline (seluruh request jaringan update berjalan di Rust).

4. Commit dan push perubahan (`Cargo.lock`, `tauri.conf.json`, dan seluruh file implementasi):
   ```bash
   git add src-tauri/Cargo.lock src-tauri/tauri.conf.json
   git status
   ```
   Pastikan **tidak ada** file `.key` atau private key yang masuk ke `git status`.

---

### Langkah 4: Tambahkan Private Key ke GitHub Actions Secrets

Jangan memasukkan path `~/.tauri/typing-freex.key` ke GitHub Secrets. Anda wajib memasukkan **isi teks** dari berkas `~/.tauri/typing-freex.key`.

#### Cara A: Menggunakan GitHub CLI (`gh`) (Direkomendasikan)

```bash
# Unggah isi private key langsung ke secret repository
gh secret set TAURI_SIGNING_PRIVATE_KEY < ~/.tauri/typing-freex.key

# Opsional: jalankan hanya jika Anda mengisi password saat Langkah 2
gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD
```

#### Cara B: Melalui Website GitHub

1. Buka repository GitHub Anda.
2. Masuk ke **Settings** -> **Secrets and variables** -> **Actions**.
3. Klik **New repository secret**.
4. Tambahkan secret berikut:
   - **Name**: `TAURI_SIGNING_PRIVATE_KEY`
   - **Secret**: salin seluruh **isi teks** dari `~/.tauri/typing-freex.key`.
5. Jika Anda membuat password pada Langkah 2, klik **New repository secret** lagi:
   - **Name**: `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
   - **Secret**: password private key Anda.

> [!NOTE]
> Workflow [`.github/workflows/gnu-linux-release.yml`](../.github/workflows/gnu-linux-release.yml) dan [`.github/workflows/windows-release.yml`](../.github/workflows/windows-release.yml) sudah mendeklarasikan kedua secret tersebut secara eksplisit (bukan `secrets: inherit`) dan [`.github/workflows/release.yml`](../.github/workflows/release.yml) meneruskannya secara otomatis saat Anda memicu rilis.

---

### Langkah 5: Picu Rilis Draft & Verifikasi `latest.json`

1. Pastikan versi sinkron di semua manifest dan sudah di-push ke `main`:
   ```bash
   pnpm run check:version
   ```
2. Picu workflow rilis manual (default membuat **Draft** aman):
   ```bash
   gh workflow run release.yml
   gh run watch
   ```
3. Buka **Releases** di GitHub dan periksa Draft terbaru. Pastikan:
   - Berkas `latest.json` ada.
   - Berkas tanda tangan ada:
     - `TypingFreeX-{VERSION}-gnu-linux-x86_64.AppImage.sig` (ditandatangani **setelah** `sanitize-appimage.sh`)
     - `TypingFreeX-{VERSION}-gnu-linux-x86_64.deb.sig`
     - `TypingFreeX-{VERSION}-windows-x86_64-setup.exe.sig`
     - `TypingFreeX-{VERSION}-windows-x86_64.msi.sig`
   - **Tidak ada** berkas `*-offline-setup.exe.sig`.
   - Di dalam `latest.json`:
     - `windows-x86_64-nsis` dan `windows-x86_64` **wajib** menunjuk ke `TypingFreeX-{VERSION}-windows-x86_64-setup.exe` (~11 MB, `embedBootstrapper`), **bukan** `*-offline-setup.exe` (~295–300 MB).
     - `windows-x86_64-msi` menunjuk ke `TypingFreeX-{VERSION}-windows-x86_64.msi`.
     - `linux-x86_64-appimage` dan `linux-x86_64` menunjuk ke `.AppImage`.
     - `linux-x86_64-deb` menunjuk ke `.deb`.
   - Log build GNU/Linux dan Windows **bebas** dari warning `Failed to add bundler type: __TAURI_BUNDLE_TYPE`.
4. Setelah semua sesuai, publikasikan Draft Release.

---

### Langkah 6: Uji Coba Update Nyata (End-to-End)

Gunakan rilis uji `vX.Y.Z` -> `vX.Y.Z+1` untuk memverifikasi perilaku nyata:

| Platform / Format | Yang Harus Diverifikasi |
| :--- | :--- |
| **Windows (instal awal offline ~295–300 MB)** | Buat profil & selesaikan 1 tes ketik -> buka menu **Check for Updates...** -> dialog menampilkan ukuran ringan (~11 MB) -> klik Update -> progress bar, `%`, dan ukuran berjalan nyata -> NSIS `/P /UPDATE /R` melewati unduhan WebView2 -> aplikasi restart pada versi baru dan seluruh data profil/riwayat/pengaturan utuh. |
| **Windows (`.msi`)** | Update berjalan melalui mode `passive` via `windows-x86_64-msi` tanpa menghapus data pengguna. |
| **GNU/Linux AppImage** | Swap user-space tanpa password root; klik **Restart to Finish Update**; membatalkan unduhan di tengah jalan membiarkan AppImage lama utuh. |
| **GNU/Linux `.deb`** | Prompt password `pkexec` muncul; membatalkan prompt membuat aplikasi tetap berjalan normal tanpa kehilangan data; otentikasi memasang versi baru lalu siap restart. |
| **GNU/Linux Flatpak** | Tombol update in-app **disembunyikan**; muncul catatan jujur Flatpak dan tombol **Official Download Website**. |
| **Putus jaringan di tengah unduhan** | Muncul pesan error jaringan, tombol **Retry Update** berfungsi, dan data SQLite + aplikasi lama tetap aman 100%. |

---

### Troubleshooting Singkat

| Masalah | Penyebab Umum & Solusi |
| :--- | :--- |
| `curl [28]` / `download of sy/st/system-configuration-sys failed` | Stall HTTP/2 / batas low-speed 10 B/dtk pada sparse index (`index.crates.io`). Jalankan `bash scripts/ci/resolve-rust-deps.sh --verify` (memakai `CARGO_HTTP_MULTIPLEXING=false`, `CARGO_HTTP_LOW_SPEED_LIMIT=0`, `CARGO_HTTP_TIMEOUT=120`, `CARGO_NET_RETRY=5`). Jika masih terblokir, coba `--git-index`. |
| `cannot update the lock file ... because --locked was passed` | Terjadi bila `cargo clippy --locked` / `cargo test --locked` dijalankan setelah `cargo check` gagal. Selalu gunakan `--verify` atau rantai `&&`. |
| `latest.json` tidak muncul di Draft Release | `TAURI_SIGNING_PRIVATE_KEY` belum disetel di GitHub Secrets, atau salah nama secret (pastikan huruf besar persis). |
| Error `Signed version mismatch` saat generate manifest | Versi di `--app-version` saat `tauri signer sign` tidak sama dengan `package.json`. Pastikan `pnpm run check:version` lulus. |
| Error `Invalid signature format` di aplikasi | `pubkey` di `src-tauri/tauri.conf.json` tidak cocok dengan private key di GitHub Secrets, atau file `.AppImage` diubah sesudah penandatanganan. |
| Tombol update in-app tidak muncul padahal sudah di Windows/AppImage | Cek apakah `plugins.updater.pubkey` di `tauri.conf.json` masih kosong (`""`) atau build belum memakai versi yang sudah berisi public key asli. |
| Error `Missing polkit` di Linux `.deb` | Desktop/WM minimal tidak memiliki `pkexec`/`zenity`/`kdialog`. Aplikasi otomatis mengarahkan pengguna ke **Official Download Website**. |

---

<a id="english"></a>
## English

### Quick Overview

Typing FreeX's in-app updater uses the official Rust crate **`tauri-plugin-updater` `2.14.1`** with **no** `@tauri-apps/plugin-updater` JavaScript package and **zero** WebView `updater:*` permissions.

Before production releases can offer in-app updates, complete these 4 one-time steps:
1. Resolve and verify `Cargo.lock`, Clippy, and Rust tests locally (once `crates.io` is reachable).
2. Generate a **Minisign** Ed25519 keypair once (`pnpm tauri signer generate`).
3. Commit only the **public key** (`.pub`) into `plugins.updater.pubkey` in [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json).
4. Store the **private key** (and optional password) in **GitHub Actions Secrets**.

> [!NOTE]
> While `plugins.updater.pubkey` is empty (`""`) or `TAURI_SIGNING_PRIVATE_KEY` is unset in GitHub Secrets, the app runs safely without crashing (in-app update actions stay hidden) and the release workflow cleanly skips generating `latest.json`.

---

### Prerequisites

- **Rust & Cargo** (`rustc` + `cargo`, Rust edition `2024` per `src-tauri/Cargo.toml`).
- **Node.js `>= 22.17.0`** and **`pnpm >= 10.0.0`** (always use `pnpm`, never `npm`/`yarn`).
- **Stable internet access to `crates.io` and `github.com`** for the initial `cargo check`.
- **GitHub CLI (`gh`)** *(optional, recommended for managing secrets and dispatching releases)*.

---

### Step 1: Run Local Rust Resolution & Verification

Because `tauri-plugin-updater = "2.14.1"` was added to [`src-tauri/Cargo.toml`](../src-tauri/Cargo.toml), Cargo must update `src-tauri/Cargo.lock` across all OS targets — including metadata for `system-configuration-sys` (pulled conditionally for macOS by `reqwest 0.13.5` -> `hyper-util 0.1.21` -> `system-configuration 0.7.0`).

Use the modular fail-fast helper [`scripts/ci/resolve-rust-deps.sh`](../scripts/ci/resolve-rust-deps.sh), which disables HTTP/2 multiplexing (`CARGO_HTTP_MULTIPLEXING=false`) and libcurl's 10 B/s low-speed abort (`CARGO_HTTP_LOW_SPEED_LIMIT=0`) with a finite `120s` timeout and separates retryable `cargo fetch` from fail-fast `cargo check --locked`, so `curl [28]` does not abort sparse fetches, compiler errors fail immediately without retries, and `--locked` stages never run after a failed resolution:

```bash
# Recommended one-command fail-fast pipeline (resolve && clippy --locked && test --locked)
bash scripts/ci/resolve-rust-deps.sh --verify
```

Equivalent explicit command (chained with `&&`):

```bash
CARGO_REGISTRIES_CRATES_IO_PROTOCOL=sparse \
CARGO_HTTP_MULTIPLEXING=false \
CARGO_HTTP_LOW_SPEED_LIMIT=0 \
CARGO_HTTP_TIMEOUT=120 \
CARGO_NET_RETRY=5 \
  cargo check --manifest-path src-tauri/Cargo.toml && \
cargo clippy --manifest-path src-tauri/Cargo.toml --locked -- -D warnings && \
cargo test --manifest-path src-tauri/Cargo.toml --locked
```

#### If your network blocks sparse HTTP (`index.crates.io`) completely

Use the explicit **opt-in** `--git-index` fallback (only the Git index honors `CARGO_NET_GIT_FETCH_WITH_CLI=true`, **not** sparse HTTP):

```bash
bash scripts/ci/resolve-rust-deps.sh --verify --git-index
```

> [!WARNING]
> Do not run `cargo clippy --locked` or `cargo test --locked` unconditionally after a failed `cargo check` — `Cargo.lock` has not been updated yet, so `--locked` will always abort (`cannot update the lock file ... because --locked was passed`).

> [!TIP]
> If any compiler or Clippy error appears in the new Rust files (`updater_policy.rs`, `updater_service.rs`, `commands/update.rs`, `db/manager.rs`, or `lib.rs`), share the exact terminal output so it can be fixed cleanly without touching unrelated modules.

#### Re-checking Manifest & Workflow Contracts

```bash
pnpm run check:version
pnpm run license:check
node scripts/ci/verify-workflows.mjs
```

---

### Step 2: Generate Your Minisign Keypair (One-Time)

Tauri v2 cryptographically verifies every update artifact and its version using **Minisign (Ed25519)**.

Run this command **once** on your local machine:

```bash
pnpm tauri signer generate -w ~/.tauri/typing-freex.key
```

When prompted for a password:
- Enter a strong password to encrypt the private key (recommended; store it in a password manager), **or** press Enter for no password.

Two files are created:

| File | Purpose | Safe to commit to Git? |
| :--- | :--- | :--- |
| `~/.tauri/typing-freex.key` | **Private key** (signs release artifacts in CI) | **NEVER** |
| `~/.tauri/typing-freex.key.pub` | **Public key** (embedded in the app to verify updates) | **YES (required and safe)** |

> [!CAUTION]
> **Do not lose or delete `~/.tauri/typing-freex.key`!**
> Keep an encrypted offline backup (password manager or encrypted drive). Losing the private key prevents existing users pinned to the old public key from receiving in-app updates.

---

### Step 3: Commit the Public Key into `src-tauri/tauri.conf.json`

1. Print the public key contents:
   ```bash
   cat ~/.tauri/typing-freex.key.pub
   ```
2. Copy the entire public key text (usually a single base64 line).
3. Paste it into `plugins.updater.pubkey` in [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json):

```json
{
  "plugins": {
    "updater": {
      "pubkey": "PASTE_CONTENTS_OF_TYPING_FREEX_KEY_PUB_HERE",
      "endpoints": [
        "https://github.com/gnurendang/typing-freex/releases/latest/download/latest.json"
      ],
      "requireSignedVersion": true,
      "windows": {
        "installMode": "passive"
      }
    }
  }
}
```

> [!IMPORTANT]
> Keep these security and compatibility invariants intact:
> - `"requireSignedVersion": true` (mitigates CVE-2026-95625 manifest downgrade attacks).
> - `"createUpdaterArtifacts": true` under `"bundle"`.
> - **Zero** `updater:*` permissions in `src-tauri/capabilities/default.json` (mitigates CVE-2026-95624).
> - `strip = false` in `src-tauri/Cargo.toml` (preserves `__TAURI_BUNDLE_TYPE` for multi-bundle targeting).
> - Strictly offline `connect-src` in `app.security.csp` (all update requests execute in Rust).

4. Stage only safe repository files (confirm no `.key` file appears in `git status`):
   ```bash
   git add src-tauri/Cargo.lock src-tauri/tauri.conf.json
   git status
   ```

---

### Step 4: Add the Private Key to GitHub Actions Secrets

Paste or upload the **raw file contents** of `~/.tauri/typing-freex.key` into GitHub Secrets (do **not** store the local file path).

#### Option A: Using GitHub CLI (`gh`) (Recommended)

```bash
# Upload private key contents directly to repository secrets
gh secret set TAURI_SIGNING_PRIVATE_KEY < ~/.tauri/typing-freex.key

# Optional: run only if you set a key password in Step 2
gh secret set TAURI_SIGNING_PRIVATE_KEY_PASSWORD
```

#### Option B: Using GitHub Web UI

1. Open your GitHub repository.
2. Navigate to **Settings** -> **Secrets and variables** -> **Actions**.
3. Click **New repository secret**.
4. Create:
   - **Name**: `TAURI_SIGNING_PRIVATE_KEY`
   - **Secret**: full text contents of `~/.tauri/typing-freex.key`.
5. If you configured a password in Step 2, click **New repository secret** again:
   - **Name**: `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`
   - **Secret**: your private key password.

> [!NOTE]
> [`.github/workflows/gnu-linux-release.yml`](../.github/workflows/gnu-linux-release.yml) and [`.github/workflows/windows-release.yml`](../.github/workflows/windows-release.yml) explicitly declare both secrets (no blanket `secrets: inherit`), and [`.github/workflows/release.yml`](../.github/workflows/release.yml) forwards them automatically.

---

### Step 5: Run a Draft Release & Verify `latest.json`

1. Verify manifest versions match and push your changes to `main`:
   ```bash
   pnpm run check:version
   ```
2. Trigger a manual release build (defaults to safe **Draft** mode):
   ```bash
   gh workflow run release.yml
   gh run watch
   ```
3. Inspect the Draft Release assets on GitHub:
   - `latest.json` is attached.
   - Signature files are present:
     - `TypingFreeX-{VERSION}-gnu-linux-x86_64.AppImage.sig` (signed **after** `sanitize-appimage.sh` repack)
     - `TypingFreeX-{VERSION}-gnu-linux-x86_64.deb.sig`
     - `TypingFreeX-{VERSION}-windows-x86_64-setup.exe.sig`
     - `TypingFreeX-{VERSION}-windows-x86_64.msi.sig`
   - **No** `*-offline-setup.exe.sig` exists.
   - Inside `latest.json`:
     - `windows-x86_64-nsis` and `windows-x86_64` **always** point to `TypingFreeX-{VERSION}-windows-x86_64-setup.exe` (~11 MB, `embedBootstrapper`), **never** `*-offline-setup.exe` (~295–300 MB).
     - `windows-x86_64-msi` points to `TypingFreeX-{VERSION}-windows-x86_64.msi`.
     - `linux-x86_64-appimage` and `linux-x86_64` point to `.AppImage`.
     - `linux-x86_64-deb` points to `.deb`.
   - GNU/Linux and Windows build logs contain **zero** `Failed to add bundler type: __TAURI_BUNDLE_TYPE` warnings.
4. Publish the Draft Release once verified.

---

### Step 6: End-to-End Upgrade Verification Checklist

Test upgrading from a published release `vX.Y.Z` to `vX.Y.Z+1`:

| Platform / Format | Expected Behavior |
| :--- | :--- |
| **Windows (initial ~295–300 MB offline installer)** | Create a profile and save a test -> open **Check for Updates...** -> verify the compact ~11 MB package size -> click Update -> watch real progress bar, `%`, and bytes -> NSIS `/P /UPDATE /R` skips WebView2 re-download -> app relaunches on `vX.Y.Z+1` with all profiles, history, and settings intact. |
| **Windows (`.msi`)** | Updates in `passive` mode via `windows-x86_64-msi` while preserving user data. |
| **GNU/Linux AppImage** | User-space swap without root password; shows **Restart to Finish Update**; cancelling mid-download leaves the old AppImage untouched. |
| **GNU/Linux `.deb`** | Prompts via `pkexec`; cancelling the prompt keeps the running app healthy with zero DB loss; authenticating installs the update and prepares restart. |
| **GNU/Linux Flatpak** | Hides the in-app update button, displays the Flatpak notice, and keeps **Official Download Website** available. |
| **Network drop mid-download** | Shows a clear network error, enables **Retry Update**, and leaves local SQLite data and the installed binary completely untouched. |

---

### Quick Troubleshooting

| Issue | Likely Cause & Fix |
| :--- | :--- |
| `curl [28]` / `download of sy/st/system-configuration-sys failed` | HTTP/2 stall or 10 B/s low-speed timeout on sparse index (`index.crates.io`). Run `bash scripts/ci/resolve-rust-deps.sh --verify` (sets `CARGO_HTTP_MULTIPLEXING=false`, `CARGO_HTTP_LOW_SPEED_LIMIT=0`, `CARGO_HTTP_TIMEOUT=120`, `CARGO_NET_RETRY=5`). Use `--git-index` only if HTTP sparse stays blocked. |
| `cannot update the lock file ... because --locked was passed` | Caused by running `cargo clippy --locked` / `cargo test --locked` after a failed `cargo check`. Always use `--verify` or `&&` chaining. |
| `latest.json` missing from Draft Release | `TAURI_SIGNING_PRIVATE_KEY` is unset or misspelled in GitHub Secrets. |
| `Signed version mismatch` during manifest generation | Version passed to `tauri signer sign --app-version` differs from `package.json`. Run `pnpm run check:version`. |
| `Invalid signature format` inside the app | `plugins.updater.pubkey` does not match `TAURI_SIGNING_PRIVATE_KEY`, or the `.AppImage` was modified after signing. |
| In-app update button hidden on supported OS | Confirm `plugins.updater.pubkey` in `src-tauri/tauri.conf.json` is not empty (`""`) and you are running a build compiled with the real key. |
| Missing `pkexec` on Linux `.deb` | Minimal window managers without `pkexec`/`zenity`/`kdialog` safely fall back to **Official Download Website**. |
