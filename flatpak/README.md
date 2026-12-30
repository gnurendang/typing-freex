# Typing FreeX — Flatpak Packaging

Direktori ini memuat spesifikasi kemasan Flatpak resmi untuk Typing FreeX (`com.typing_freex.app`).

## Arsitektur Kemasan

- **Runtime**: `org.gnome.Platform//51` (Menyediakan WebKitGTK 4.1 dan GTK3 tanpa overhead kompilasi)
- **SDK**: `org.gnome.Sdk//51`
- **Model**: Post-build packaging dari binary Tauri rilis mandiri (`src-tauri/target/release/typing_freex`)
- **Isolasi**: Offline-first, tanpa telemetri, sandbox XDG (data lokal di `~/.var/app/com.typing_freex.app/`); izin `--share=network` hanya dipakai untuk pemeriksaan pembaruan manual opsional via GitHub Releases di Rust

## Cara Membangun Secara Mandiri (Lokal)

Gunakan skrip resmi `scripts/ci/build-flatpak.sh` (otomatis melakukan stage ikon `32/48/64/128/256/512` + SVG dan preflight AppStream):

```bash
# 1. Pastikan flatpak, flatpak-builder, ostree, dan elfutils terpasang
flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak install --user -y flathub org.gnome.Platform//51 org.gnome.Sdk//51

# 2. Preflight metadata & toolchain
bash scripts/ci/verify-flatpak-preflight.sh --all

# 3. Bangun binary rilis dan bundle Flatpak v0.1.6
pnpm tauri build --no-bundle -- --locked
bash scripts/ci/build-flatpak.sh 0.1.6 src-tauri/target/release/typing_freex raw-artifacts x86_64

# 4. Uji instalasi bundle
flatpak install --user ./raw-artifacts/TypingFreeX-0.1.6-gnu-linux-x86_64.flatpak
flatpak run com.typing_freex.app
```
