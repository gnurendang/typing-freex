# Panduan Lengkap Git, GitHub CLI (`gh`), Remote & Token — Typing FreeX

Dokumen ini merupakan referensi operasional terstruktur bagi kontributor dan maintainer **Typing FreeX** untuk mengelola repositori Git, otentikasi SSH/Token, GitHub CLI (`gh`), sinkronisasi versi tunggal, header lisensi AGPL-3.0, hingga dual-remote ke GitHub dan Codeberg.

---

## 1. Prasyarat & Konfigurasi Identitas Git

Pastikan Git (`>= 2.40`) terpasang di sistem:

```bash
git --version
```

Tetapkan nama dan email commit (global atau khusus repositori ini):

```bash
# Konfigurasi global
git config --global user.name "Nama Anda"
git config --global user.email "email@anda.com"
git config --global init.defaultBranch main
git config --global pull.rebase true

# Cek konfigurasi aktif
git config --list --show-origin
```

---

## 2. Otentikasi: SSH Key vs Personal Access Token (PAT)

### Opsi A: SSH Key (Direkomendasikan untuk Harian)

1. Buat pasangan kunci Ed25519 baru:
   ```bash
   ssh-keygen -t ed25519 -C "email@anda.com" -f ~/.ssh/id_ed25519_typing_freex
   ```
2. Aktifkan `ssh-agent` dan tambahkan private key:
   ```bash
   eval "$(ssh-agent -s)"
   ssh-add ~/.ssh/id_ed25519_typing_freex
   ```
3. Tampilkan public key dan salin ke **GitHub → Settings → SSH and GPG keys → New SSH key** (dan/atau **Codeberg → Settings → SSH / GPG Keys**):
   ```bash
   cat ~/.ssh/id_ed25519_typing_freex.pub
   ```
4. Uji koneksi SSH:
   ```bash
   ssh -T git@github.com
   ssh -T git@codeberg.org
   ```

### Opsi B: HTTPS + Fine-Grained Personal Access Token (PAT)

Jika menggunakan HTTPS (bukan SSH):
1. Buka **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Pilih **Only select repositories** → pilih repositori Typing FreeX.
3. Berikan izin minimal (*principle of least privilege*):
   - **Contents**: `Read and write` (untuk push kode, tag, dan rilis)
   - **Actions**: `Read and write` (untuk memicu `workflow_dispatch` lewat `gh`)
   - **Workflows**: `Read and write` (hanya jika mengubah berkas `.github/workflows/*.yml`)
4. Simpan token secara aman di credential helper (JANGAN pernah tulis di dalam kode atau commit):
   ```bash
   git config --global credential.helper store
   ```

---

## 3. Manajemen Remote (GitHub & Codeberg)

### Clone Repositori Baru

```bash
# Via SSH
git clone git@github.com:OWNER/typing_freex.git
cd typing_freex

# Atau via HTTPS
git clone https://github.com/OWNER/typing_freex.git
```

### Menambah, Mengubah, dan Mengecek Remote

```bash
# Lihat semua remote yang terdaftar
git remote -v

# Tambah remote origin (GitHub) jika memulai dari repo lokal
git remote add origin git@github.com:OWNER/typing_freex.git

# Tambah remote kedua untuk Codeberg
git remote add codeberg git@codeberg.org:OWNER/typing_freex.git

# Mengubah URL remote (misalnya dari HTTPS ke SSH)
git remote set-url origin git@github.com:OWNER/typing_freex.git

# Menghapus remote yang tidak dipakai
git remote remove nama-remote
```

---

## 4. Alur Kerja Harian (Branch, Add, Commit, Push)

### Strategi Branch

| Branch | Tujuan |
| :--- | :--- |
| `main` | Branch produksi stabil, selalu lulus quality gate. |
| `feat/<nama-fitur>` | Pengembangan fitur baru terisolasi. |
| `fix/<nama-bug>` | Perbaikan bug terarah. |
| `chore/<topik>` | Pemeliharaan CI/CD, dokumentasi, atau dependensi. |

### Langkah Kerja Harian

```bash
# 1. Pastikan main terbaru sebelum membuat branch
git checkout main
git pull origin main

# 2. Buat branch baru
git checkout -b feat/nama-fitur

# 3. Periksa status berkas yang berubah
git status
git diff

# 4. Pastikan header lisensi AGPL-3.0 lengkap pada source code baru
pnpm run license:add
pnpm run license:check

# 5. Jalankan gerbang verifikasi lokal (wajib 0 error, 0 warning)
pnpm typecheck && pnpm lint && pnpm test && pnpm run check:i18n && pnpm run check:budget
pnpm run check:version

# 6. Stage berkas secara selektif (hindari git add . membabi buta jika ada file sensitif)
git add path/file-1 path/file-2
git status

# 7. Commit dengan format Conventional Commits
git commit -m "feat(ci): add modular workflow dispatch pipeline"

# 8. Push ke GitHub (dan opsional ke Codeberg)
git push -u origin feat/nama-fitur
# git push -u codeberg feat/nama-fitur
```

> [!NOTE]
> Karena semua workflow di Typing FreeX memakai **manual `workflow_dispatch`**, perintah `git push` **TIDAK** akan memicu GitHub Actions atau Forgejo Actions secara otomatis. Anda memegang kendali penuh kapan CI/Release dijalankan.

### Format Conventional Commits

| Prefix | Kapan Dipakai |
| :--- | :--- |
| `feat(scope):` | Menambah fitur baru yang terlihat pengguna. |
| `fix(scope):` | Memperbaiki bug. |
| `refactor(scope):` | Merapikan kode tanpa mengubah perilaku. |
| `perf(scope):` | Meningkatkan performa atau mengecilkan ukuran bundle. |
| `ci(scope):` | Perubahan workflow GitHub Actions / Codeberg / skrip build. |
| `docs(scope):` | Perubahan dokumentasi `.md`. |
| `chore(scope):` | Tugas rutin (bump versi, lisensi, konfigurasi). |

---

## 5. Manajemen Versi Tunggal (Single Source of Truth)

Versi aplikasi **Typing FreeX** hanya dikelola dari **satu tempat**, yaitu [`package.json`](../package.json). Jangan pernah mengubah angka `"version"` secara terpisah di file lain agar tidak terjadi *version mismatch* saat build atau rilis.

Gunakan [`scripts/sync-version.sh`](../scripts/sync-version.sh) untuk mengecek, membaca, atau menaikkan versi secara atomik ke [`package.json`](../package.json), [`src-tauri/tauri.conf.json`](../src-tauri/tauri.conf.json), dan [`src-tauri/Cargo.toml`](../src-tauri/Cargo.toml) sekaligus:

```bash
# Lihat versi & tag aplikasi saat ini secara otomatis (tanpa membuka package.json)
bash scripts/sync-version.sh --print   # contoh output: 0.1.0
bash scripts/sync-version.sh --tag     # contoh output: v0.1.0

# Cek apakah ketiga berkas versi sudah sinkron
pnpm run check:version

# Naikkan versi otomatis sesuai SemVer:
bash scripts/sync-version.sh --bump patch   # perbaikan bug kecil  (mis. 0.1.0 -> 0.1.1)
bash scripts/sync-version.sh --bump minor   # fitur baru           (mis. 0.1.0 -> 0.2.0)
bash scripts/sync-version.sh --bump major   # perubahan besar      (mis. 0.1.0 -> 1.0.0)

# Atau sinkronkan jika Anda baru mengedit "version" di package.json secara manual:
pnpm run sync:version
```

Setelah versi diperbarui, segarkan `Cargo.lock` dan catat perubahan di [`CHANGELOG.md`](../CHANGELOG.md):

```bash
cargo check --manifest-path src-tauri/Cargo.toml
```

---

## 6. Tagging SemVer Otomatis (Annotated Tags)

Git tag adalah penanda titik rilis pada riwayat commit. Di Typing FreeX, nama tag selalu **`v` + versi aplikasi di `package.json`** (misalnya jika `package.json` berisi `"0.1.0"`, maka tag-nya otomatis `v0.1.0`).

Anda **tidak perlu mengetik nomor tag secara manual** — ambil langsung dari `scripts/sync-version.sh --tag` agar tidak pernah salah ketik:

```bash
# 1. Ambil tag otomatis sesuai versi aplikasi saat ini
TAG="$(bash scripts/sync-version.sh --tag)"

# 2. Buat annotated tag secara otomatis
git tag -a "$TAG" -m "Release Typing FreeX $TAG"

# 3. Verifikasi daftar tag dan detailnya
git tag -l -n5
git show "$TAG" --no-patch

# 4. Push tag ke GitHub (dan opsional ke Codeberg)
git push origin "$TAG"
# git push codeberg "$TAG"
```

> [!TIP]
> **Pemula lupa membuat tag lokal?** Tidak masalah. Jika Anda memicu workflow rilis dengan `gh workflow run release.yml`, workflow akan otomatis membaca versi dari `package.json` dan menautkan tag yang sesuai saat rilis dipublikasikan di GitHub.

### Menghapus Tag yang Keliru

```bash
# Ambil tag versi saat ini (atau ganti isi variabel TAG jika ingin menghapus tag lama)
TAG="$(bash scripts/sync-version.sh --tag)"

# Hapus tag lokal
git tag -d "$TAG"

# Hapus tag di GitHub (dan opsional di Codeberg)
git push --delete origin "$TAG"
# git push --delete codeberg "$TAG"
```

---

## 7. Panduan GitHub CLI (`gh`) untuk Pemula

GitHub CLI (`gh`) memungkinkan Anda menjalankan dan memantau GitHub Actions langsung dari terminal tanpa harus bolak-balik membuka browser.

### Instalasi & Login (Sekali Saja)

```bash
# Debian / Ubuntu
sudo apt-get update && sudo apt-get install -y gh

# Login interaktif (pilih GitHub.com -> SSH/HTTPS -> Login via web browser)
gh auth login

# Pastikan akun sudah terhubung dengan benar
gh auth status
```

### Rekomendasi Utama: Perintah `gh` All-Rounder, Aman & Stabil

Jika Anda pemula dan tidak ingin menghafal banyak perintah, cukup hafalkan **2 perintah utama** (ditambah 1 perintah pemantau) berikut:

| Tujuan Anda | Perintah `gh` yang Disarankan | Kenapa Aman, Stabil & All-Rounder? |
| :--- | :--- | :--- |
| **Cek kesehatan kode harian / sebelum rilis** *(tanpa membuat rilis)* | `gh workflow run ci.yml -f run_windows=true` | Menjalankan **semua pemeriksaan sekaligus** (lisensi AGPL-3.0, konsistensi versi, lint, typecheck, i18n, Vitest, Rust clippy/test, build produksi, bundle budget) di **Linux + Windows**. **100% read-only** — tidak mengubah kode atau membuat rilis apa pun. |
| **Bangun & siapkan rilis desktop lengkap** *(paling lengkap & aman)* | `gh workflow run release.yml` | **Satu perintah sapu jagat** tanpa perlu mengetik tag: otomatis membaca versi aplikasi saat ini dari `package.json` → menjalankan seluruh quality gate + license check → membangun semua installer **Linux** (Flatpak, AppImage, DEB) & **Windows** (`.exe`, `.msi`) → membuat checksum + changelog → menyimpannya sebagai **Draft** (tersembunyi) agar bisa Anda periksa dulu sebelum dipublikasikan ke publik. |
| **Pantau proses secara live** | `gh run watch` | Menampilkan progres workflow langsung di terminal sampai selesai (hijau/merah). |

> [!TIP]
> **Apa arti `-f` pada perintah `gh workflow run`?**
> Flag `-f` (*field*) dipakai untuk mengirim pilihan input ke workflow (sama seperti mengisi formulir **Run workflow** di website GitHub).
> - Untuk `release.yml`, Anda **tidak perlu** mengisi `-f tag=...` karena sudah **otomatis mengambil versi dari `package.json`**, dan **tidak perlu** menulis `-f draft=true` karena mode **Draft sudah aktif secara default** agar aman bagi pemula.
> - Workflow kecil seperti `license-check.yml` **sudah otomatis tercakup** di dalam `release.yml`, dan build Flatpak sudah menyatu di dalam `gnu-linux-release.yml`, sehingga pemula jarang perlu menjalankannya satu per satu.

### Daftar Lengkap Perintah Workflow Manual via `gh`

```bash
# === PALING SERING DIPAKAI (REKOMENDASI UTAMA) ===

# 1. Cek kualitas lengkap Linux + Windows (All-Rounder Harian, 100% aman read-only)
gh workflow run ci.yml -f run_windows=true

# 2. Pipeline Rilis Penuh dalam mode Draft aman (All-Rounder Rilis, tag otomatis dari package.json)
gh workflow run release.yml

# 3. Pantau progres workflow yang baru dijalankan secara live
gh run watch

# === OPSIONAL / KEBUTUHAN KHUSUS ===

# 4. Cek kualitas cepat (Linux saja — lebih cepat dari nomor 1)
gh workflow run ci.yml

# 5. Publikasikan Rilis langsung ke publik tanpa lewat Draft (gunakan hanya jika sudah 100% yakin)
gh workflow run release.yml -f draft=false

# 6. Rilis versi uji coba (Pre-release dalam mode Draft, tag tetap otomatis dari package.json)
gh workflow run release.yml -f prerelease=true

# 7. Hanya cek header lisensi AGPL-3.0 (untuk debug cepat)
gh workflow run license-check.yml

# 8. Hanya uji build Flatpak GNU/Linux tanpa AppImage/DEB/Windows/macOS
gh workflow run gnu-linux-release.yml -f build_appimage_deb=false -f build_flatpak=true

# 9. Hanya pemindaian keamanan statis CodeQL (sudah terjadwal otomatis tiap Senin)
gh workflow run codeql.yml
```

> [!NOTE]
> Jika pada kasus khusus Anda ingin memaksa target tag lama secara manual, opsi override `-f tag=vX.Y.Z` tetap tersedia (misalnya `gh workflow run release.yml -f tag="$(bash scripts/sync-version.sh --tag)"`). Namun untuk penggunaan normal, **biarkan otomatis** dengan cukup mengetik `gh workflow run release.yml`.

### Memantau Status & Log Workflow

```bash
# Lihat 10 riwayat run terbaru beserta statusnya
gh run list --limit 10

# Pantau progress workflow yang sedang berjalan secara live
gh run watch

# Lihat log error saja jika ada workflow yang gagal (ambil RUN_ID dari gh run list)
gh run view <RUN_ID> --log-failed
```

### Mengelola GitHub Releases via `gh` (Tanpa Ketik Tag Manual)

```bash
# Daftar seluruh rilis yang ada di GitHub
gh release list

# Lihat detail & daftar berkas dari rilis TERBARU secara otomatis
gh release view

# Lihat detail rilis sesuai versi aplikasi di package.json saat ini (termasuk Draft)
gh release view "$(bash scripts/sync-version.sh --tag)"

# Publikasikan Draft rilis versi saat ini ke publik setelah selesai ditinjau
gh release edit "$(bash scripts/sync-version.sh --tag)" --draft=false

# Unduh seluruh aset dari rilis TERBARU ke folder ./downloads
gh release download --dir ./downloads

# Atau unduh aset sesuai versi aplikasi saat ini
gh release download "$(bash scripts/sync-version.sh --tag)" --dir ./downloads
```

---

## 8. Header Lisensi AGPL-3.0 Otomatis (`google/addlicense` + `.svelte`)

Setiap file kode sumber (termasuk `.ts`, `.svelte.ts`, `.svelte`, `.rs`, `.css`, `.sh`, dan `.sql`) wajib menyertakan header lisensi `AGPL-3.0-only` sesuai [`license-header.txt`](../license-header.txt). Perintah `license:add` dan `license:check` otomatis menjalankan `google/addlicense` sekaligus [`scripts/license-svelte.mjs`](../scripts/license-svelte.mjs) untuk komponen `.svelte`.

```bash
# Instalasi satu kali (membutuhkan Go >= 1.21)
go install github.com/google/addlicense@v1.2.0

# Pastikan GOPATH/bin masuk ke PATH
export PATH="$(go env GOPATH)/bin:${PATH}"

# Tambahkan header ke berkas baru (idempoten, aman dijalankan berulang)
pnpm run license:add

# Validasi kepatuhan tanpa mengubah berkas (mode CI)
pnpm run license:check
```

---

## 9. Troubleshooting Umum

| Masalah | Penyebab | Solusi |
| :--- | :--- | :--- |
| `Permission denied (publickey)` | SSH key belum ditambahkan ke `ssh-agent` atau akun GitHub/Codeberg. | Jalankan `ssh-add ~/.ssh/id_ed25519_typing_freex` lalu uji `ssh -T git@github.com`. |
| `refusing to allow a Personal Access Token to create or update workflow` | Token tidak memiliki izin `Workflows: Read and write`. | Perbarui izin Fine-Grained PAT atau gunakan SSH key. |
| `gh workflow run` gagal `404` | File workflow belum ada di default branch (`main`). | Push berkas `.github/workflows/*.yml` ke `main` terlebih dahulu. |
| `non-fast-forward` saat push | Branch remote memiliki commit yang belum ada di lokal. | Jalankan `git pull --rebase origin main` sebelum `git push`. |
| `ERROR: Version mismatch detected!` | Versi di `package.json`, `tauri.conf.json`, dan `Cargo.toml` berbeda. | Jalankan `pnpm run sync:version`. |
