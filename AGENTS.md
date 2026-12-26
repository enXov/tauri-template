# Tauri v2 — Cross-Platform App Workspace

This repository is a **Rust + Tauri v2 + SolidJS 2.0 + TypeScript + UnoCSS (`presetWind4`)** template for building cross-platform apps targeting **Android, macOS (14+), Linux, and Windows**.

## Where Everything Lives

- **Coding rules:** `.agents/rules/ui-stack.md` — SolidJS 2.0, UnoCSS (`presetWind4`), CVA, Biome, TypeScript, and Rust coding standards.
- **Agent skills (`.agents/skills/`):**
  - `frontend-design` — Cross-platform responsive UI design workflow for Android, macOS, Linux, and Windows.
  - `release-audit` — Pre-release code, reactivity, i18n, performance, memory, and Rust audit workflow.
- **Utility scripts:**
  - `scripts/rename.mjs` (`pnpm rename`) — Cross-platform renamer for display name, bundle identifier, package slug, and Rust lib name across all config files.
  - `scripts/ui-smoke.mjs` (`pnpm test:ui`) — Headless Chrome/Edge runtime, SolidJS 2.0 reactivity, Android/Desktop layout, theme, i18n, and memory smoke checks.
  - `scripts/check.mjs` (`pnpm check`) — Full cross-platform verification suite (frontend + UI smoke + bundle size + Rust `fmt`, `clippy`, `test`).

## Verification Commands

- **All gates:** `pnpm check` (or `pnpm check --skip-ui` without a browser)
- **Frontend:** `pnpm lint && pnpm typecheck && pnpm test && pnpm test:ui && pnpm build`
- **Backend (inside `src-tauri/`):** `cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test`
