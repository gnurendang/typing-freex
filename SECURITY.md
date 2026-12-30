# Security Policy

## Supported Versions

Security fixes target the latest release in the current `0.1.x` series.

| Version | Status |
| :--- | :--- |
| Latest `0.1.x` | Supported |
| Earlier `0.1.x` releases | Not supported (upgrade to latest) |

## Security Boundaries

Typing FreeX runs core typing, audio, content packs, analytics, and local SQLite storage offline-first with zero telemetry, alongside an optional manual GitHub Releases update check in Rust. Any bypass of the following boundaries is treated as a high-priority security issue:

- **Offline WebView CSP:** `src-tauri/tauri.conf.json` locks `connect-src` to `'self' ipc: http://ipc.localhost https://ipc.localhost` with `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`, and `frame-ancestors 'none'`. `navigator.mediaDevices` is prohibited and audited during build verification.
- **Rust-Only In-App Updater:** `tauri-plugin-updater` `2.14.1` runs exclusively in Rust with `requireSignedVersion: true` (Minisign signature verification). `@tauri-apps/plugin-updater` is not installed in `package.json`, no `updater:*` permissions are granted in `src-tauri/capabilities/default.json`, and automatic background checks are disabled by default (`DEFAULT_AUTO_CHECK_ENABLED = false`).
- **Allowlisted External URLs:** External browser launches are exact-match validated against a compile-time allowlist in both `src/core/external/external-url-policy.ts` and `src-tauri/src/platform/external_url.rs`.
- **Database Import Quarantine:** Imported SQLite backups pass through a read-only quarantine validation pipeline (verifying `application_id` `0x54465258` and schema integrity) before touching active profile data.
- **Safe Rendering:** UI code avoids unsanitized `{@html}` and `innerHTML`; release notes from `CHANGELOG.md` are parsed into typed text/code/strong nodes.

## Reporting a Vulnerability

Do **not** open a public issue for security vulnerabilities.

Report vulnerabilities via **GitHub Private Security Advisories** in the repository at [https://github.com/gnurendang/typing-freex](https://github.com/gnurendang/typing-freex) (Security → Report a vulnerability).

Include, where possible:
- Affected version, OS, and package format (AppImage, DEB, Flatpak, NSIS, MSI, or DMG)
- Minimal reproduction steps or proof of concept
- Impact assessment and suggested remediation (if known)

### Disclosure Timeline

- **Initial acknowledgment:** within 48 hours
- **Triage and reproduction:** within 7 days
- **Fix and disclosure:** 90-day responsible disclosure window
