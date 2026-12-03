# Typing FreeX — Offline Typing Test Engine
# Copyright (C) 2026 Typing FreeX Contributors
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.
#
# Rootless Podman OCI Containerfile for Typing FreeX (Tauri v2 + Rust 2024 + Svelte 5 + PNPM).
# Targets:
#   - dev              : Local GUI/Audio/CLI development (ubuntu:24.04, Mesa/Wayland/X11/PipeWire/Pulse)
#   - portable-builder : Reproducible glibc 2.35+ AppImage & DEB builder (ubuntu:22.04 CI parity)

# ---------------------------------------------------------------------------
# Stage 1: Build google/addlicense statically without shipping Go in dev image
# ---------------------------------------------------------------------------
FROM docker.io/library/golang:1.25-alpine AS addlicense-builder

RUN go install github.com/google/addlicense@v1.2.0

# ---------------------------------------------------------------------------
# Stage 2: Development base (ubuntu:24.04, matches GitHub quality-gate.yml)
# ---------------------------------------------------------------------------
FROM docker.io/library/ubuntu:24.04 AS dev-base

ARG TARGETARCH
ARG NODE_VERSION=24.18.0
ARG PNPM_VERSION=12.11.2
ARG APT_SINGLE_UID=0

ENV DEBIAN_FRONTEND=noninteractive \
    RUSTUP_HOME=/usr/local/rustup \
    CARGO_HOME=/usr/local/cargo \
    PATH=/usr/local/cargo/bin:/usr/local/bin:${PATH}

# Install Tauri v2, WebKitGTK 4.1, CPAL audio, Wayland/X11, and Mesa DRI runtime libs
RUN set -eu; \
    APT_SANDBOX=""; \
    if [ "${APT_SINGLE_UID}" = "1" ]; then \
      APT_SANDBOX="-o APT::Sandbox::User=root"; \
      dpkg-divert --local --rename --add /usr/bin/chown; \
      printf '#!/bin/sh\nchown.distrib "$@" 2>/dev/null || true\n' > /usr/bin/chown; \
      chmod 0755 /usr/bin/chown; \
    fi; \
    apt-get ${APT_SANDBOX} update && apt-get ${APT_SANDBOX} install -y --no-install-recommends \
      build-essential \
      pkg-config \
      libssl-dev \
      libwebkit2gtk-4.1-dev \
      libayatana-appindicator3-dev \
      librsvg2-dev \
      libgtk-3-dev \
      libxdo-dev \
      libasound2-dev \
      libpulse-dev \
      patchelf \
      ca-certificates \
      curl \
      wget \
      file \
      git \
      xz-utils \
      libgl1-mesa-dri \
      libegl-mesa0 \
      libwayland-client0 \
      libxkbcommon0 \
      libpulse0 \
      gstreamer1.0-plugins-base \
      gstreamer1.0-plugins-good \
      gstreamer1.0-alsa \
      gstreamer1.0-pulseaudio \
      dbus-x11; \
    if [ "${APT_SINGLE_UID}" = "1" ]; then \
      rm -f /usr/bin/chown; \
      dpkg-divert --local --rename --remove /usr/bin/chown; \
    fi; \
    rm -rf /var/lib/apt/lists/*

# Install pinned Node.js matching .node-version (multi-arch safe, glibc >= 2.28)
RUN case "${TARGETARCH}" in \
      amd64) NODE_ARCH="x64" ;; \
      arm64) NODE_ARCH="arm64" ;; \
      *) echo "Unsupported TARGETARCH: ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
    && curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz" -o /tmp/node.tar.xz \
    && tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 --no-same-owner \
    && rm -f /tmp/node.tar.xz \
    && npm install -g "pnpm@${PNPM_VERSION}" \
    && node --version && pnpm --version

# Install Rust toolchain matching rust-toolchain.toml
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --default-toolchain stable --profile minimal --component clippy,rustfmt \
    && chmod -R a+rX /usr/local/rustup /usr/local/cargo \
    && rustc --version && cargo --version

COPY --from=addlicense-builder /go/bin/addlicense /usr/local/bin/addlicense

# ---------------------------------------------------------------------------
# Stage 3: Rootless developer user & cache directories
# ---------------------------------------------------------------------------
FROM dev-base AS dev

ARG DEV_USER=dev
ARG DEV_UID=1000
ARG DEV_GID=1000
ARG APT_SINGLE_UID=0

# Reuse/create UID & GID cleanly even when GID already exists independently of UID
RUN set -eu; \
    if getent group "${DEV_GID}" >/dev/null 2>&1; then \
      OLD_GROUP="$(getent group "${DEV_GID}" | cut -d: -f1)"; \
      if [ "${OLD_GROUP}" != "${DEV_USER}" ]; then groupmod -n "${DEV_USER}" "${OLD_GROUP}"; fi; \
    else \
      groupadd --gid "${DEV_GID}" "${DEV_USER}"; \
    fi; \
    if getent passwd "${DEV_UID}" >/dev/null 2>&1; then \
      OLD_USER="$(getent passwd "${DEV_UID}" | cut -d: -f1)"; \
      if [ "${OLD_USER}" != "${DEV_USER}" ]; then \
        if [ "${APT_SINGLE_UID}" = "1" ]; then \
          usermod -l "${DEV_USER}" -g "${DEV_GID}" -d "/home/${DEV_USER}" "${OLD_USER}"; \
        else \
          usermod -l "${DEV_USER}" -g "${DEV_GID}" -d "/home/${DEV_USER}" -m "${OLD_USER}"; \
        fi; \
      fi; \
    else \
      useradd --uid "${DEV_UID}" --gid "${DEV_GID}" -m -s /bin/bash "${DEV_USER}"; \
    fi; \
    mkdir -p \
      /workspace/node_modules \
      /workspace/src-tauri/target \
      /pnpm-store \
      /cargo \
      "/home/${DEV_USER}/.local/share" \
      "/home/${DEV_USER}/.config" \
      "/home/${DEV_USER}/.cache"; \
    if [ "${APT_SINGLE_UID}" = "1" ]; then \
      chown -R "${DEV_UID}:${DEV_GID}" /workspace /pnpm-store /cargo "/home/${DEV_USER}" 2>/dev/null || true; \
      chmod 0777 /workspace /workspace/node_modules /workspace/src-tauri/target /pnpm-store /cargo; \
      chmod -R 0777 "/home/${DEV_USER}"; \
    else \
      chown -R "${DEV_UID}:${DEV_GID}" \
        /workspace \
        /pnpm-store \
        /cargo \
        "/home/${DEV_USER}"; \
    fi

USER ${DEV_USER}
WORKDIR /workspace

ENV HOME="/home/${DEV_USER}" \
    CARGO_HOME=/cargo \
    PNPM_STORE_DIR=/pnpm-store \
    npm_config_store_dir=/pnpm-store \
    TAURI_DEV_HOST=0.0.0.0 \
    CARGO_TERM_COLOR=always \
    TYPING_FREEX_IN_CONTAINER=1

EXPOSE 1420 1421

CMD ["sleep", "infinity"]

# ---------------------------------------------------------------------------
# Stage 4: Portable glibc 2.35+ release builder (ubuntu:22.04 CI parity)
# ---------------------------------------------------------------------------
FROM docker.io/library/ubuntu:22.04 AS portable-builder

ARG TARGETARCH
ARG NODE_VERSION=24.18.0
ARG PNPM_VERSION=12.11.2
ARG APT_SINGLE_UID=0

ENV DEBIAN_FRONTEND=noninteractive \
    RUSTUP_HOME=/usr/local/rustup \
    CARGO_HOME=/usr/local/cargo \
    CARGO_INCREMENTAL=0 \
    CARGO_TERM_COLOR=always \
    APPIMAGE_EXTRACT_AND_RUN=1 \
    TYPING_FREEX_IN_CONTAINER=1 \
    PATH=/usr/local/cargo/bin:/usr/local/bin:${PATH}

RUN set -eu; \
    APT_SANDBOX=""; \
    if [ "${APT_SINGLE_UID}" = "1" ]; then \
      APT_SANDBOX="-o APT::Sandbox::User=root"; \
      dpkg-divert --local --rename --add /usr/bin/chown; \
      printf '#!/bin/sh\nchown.distrib "$@" 2>/dev/null || true\n' > /usr/bin/chown; \
      chmod 0755 /usr/bin/chown; \
    fi; \
    apt-get ${APT_SANDBOX} update && apt-get ${APT_SANDBOX} install -y --no-install-recommends \
      ca-certificates \
      curl \
      wget \
      file \
      git \
      xz-utils \
      build-essential \
      pkg-config \
      libssl-dev \
      libwebkit2gtk-4.1-dev \
      libayatana-appindicator3-dev \
      librsvg2-dev \
      libgtk-3-dev \
      libxdo-dev \
      libasound2-dev \
      libpulse-dev \
      patchelf; \
    if [ "${APT_SINGLE_UID}" = "1" ]; then \
      rm -f /usr/bin/chown; \
      dpkg-divert --local --rename --remove /usr/bin/chown; \
    fi; \
    rm -rf /var/lib/apt/lists/*

RUN case "${TARGETARCH}" in \
      amd64) NODE_ARCH="x64" ;; \
      arm64) NODE_ARCH="arm64" ;; \
      *) echo "Unsupported TARGETARCH: ${TARGETARCH}" >&2; exit 1 ;; \
    esac \
    && curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-${NODE_ARCH}.tar.xz" -o /tmp/node.tar.xz \
    && tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 --no-same-owner \
    && rm -f /tmp/node.tar.xz \
    && npm install -g "pnpm@${PNPM_VERSION}"

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
    | sh -s -- -y --default-toolchain stable --profile minimal --component clippy,rustfmt \
    && chmod -R a+rX /usr/local/rustup /usr/local/cargo \
    && mkdir -p /tmp/portable-home/.cache /tmp/portable-home/.local/share \
    && chmod -R 0777 /tmp/portable-home

ENV HOME=/tmp/portable-home \
    XDG_CACHE_HOME=/tmp/portable-home/.cache \
    XDG_DATA_HOME=/tmp/portable-home/.local/share

WORKDIR /workspace
CMD ["bash"]
