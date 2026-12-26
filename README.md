# Tauri v2 — Cross-Platform App Template

A modern, batteries-included template for building **Android, macOS (14+), Linux, and Windows** apps with **Rust + Tauri v2 + SolidJS 2.0 + TypeScript + UnoCSS (`presetWind4`)**.

## Tech Stack

| Layer                       | Technology                                                                                                          |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| **Runtime**                 | Rust (Edition 2024, Rust 1.85+) + Tauri v2                                                                          |
| **Target Platforms**        | Android (`apk`), macOS 14+ (`dmg`), Linux (`deb`, `rpm`, `AppImage`, `pacman`), Windows (`exe` via NSIS)            |
| **Package Manager**         | pnpm                                                                                                                |
| **Build Tool**              | Vite                                                                                                                |
| **Frontend**                | TypeScript + SolidJS 2.0                                                                                            |
| **Styling**                 | UnoCSS (`preset-wind4`, `transformer-variant-group`, `transformer-directives`) + CVA + `clsx` + `unocss-merge`     |
| **Icons**                   | `@unocss/preset-icons` (`@iconify-json/lucide`) + `<AppIcon />`                                                     |
| **Animation**               | AutoAnimate + Web Animations API (`~/lib/animate`)                                                                  |
| **Mobile Haptics**          | `@tauri-apps/plugin-haptics` (Android native, safe no-op on desktop/web)                                            |
| **Routing**                 | `@solidjs/router`                                                                                                   |
| **i18n**                    | `@solid-primitives/i18n` (type-safe dot-path keys + locale parity tests)                                            |
| **Testing & Smoke Gate**    | Vitest (`pnpm test`), headless Chrome/Edge UI & memory smoke test (`pnpm test:ui`), `cargo test`                    |
| **Linting & Type Checking** | `tsc --noEmit` (live worker via `vite-plugin-checker`), `@biomejs/biome`, `rustfmt`, `cargo clippy`                 |

## Quick Start

### 1. Rename the app

Run the rename script to update the display name, reverse-DNS bundle identifier, package slug, and Rust library name across all config and locale files:

```bash
pnpm rename "Super Notes" com.yourname.supernotes
pnpm install
```

### 2. Develop & Build (Desktop: macOS, Linux, Windows)

```bash
# Run desktop app in development mode
pnpm tauri dev

# Build installers for the current OS:
#   Linux   → .deb, .rpm, .AppImage, pacman (src-tauri/tauri.linux.conf.json)
#   macOS   → .dmg                          (src-tauri/tauri.macos.conf.json)
#   Windows → .exe (NSIS)                   (src-tauri/tauri.windows.conf.json)
pnpm tauri build
```

### 3. Develop & Build (Android)

Ensure the Android SDK/NDK and Rust Android targets are installed (see the [Tauri Android prerequisites](https://v2.tauri.app/start/prerequisites/#android)):

```bash
# Initialize the Android project (generated under src-tauri/gen/android/)
pnpm tauri android init

# Run on an emulator or connected device
pnpm tauri android dev

# Build release APK
pnpm android:apk
```

## Available Scripts

| Command            | Description                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `pnpm dev`         | Start the Vite frontend dev server on `http://localhost:1420`                                   |
| `pnpm build`       | Run `tsc --noEmit` and build the production frontend bundle                                     |
| `pnpm typecheck`   | Run TypeScript strict type checking (`tsc --noEmit`)                                            |
| `pnpm lint`        | Check formatting and lints with Biome                                                           |
| `pnpm lint:fix`    | Auto-fix Biome formatting and lint issues                                                       |
| `pnpm test`        | Run Vitest unit tests (`src/**/*.test.{ts,tsx}`)                                                |
| `pnpm test:ui`     | Run headless Chrome/Edge Android + Desktop UI, SolidJS 2.0 reactivity, and memory smoke checks  |
| `pnpm rename`      | Rename display name, bundle ID, package slug, and Rust lib name across all platforms            |
| `pnpm check`       | Run all frontend, UI smoke, bundle-size, and Rust checks (`--skip-ui` skips the browser gate)   |
| `pnpm android:apk` | Build an Android release `.apk`                                                                 |
| `pnpm tauri <cmd>` | Run Tauri CLI commands (`dev`, `build`, `icon`, `android`, etc.)                                |

Rust verification (inside `src-tauri/`):

```bash
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Weekly Automatic Dependency Updates

This template ships with `.github/workflows/update.yml` (calling `.github/scripts/update.sh`), which runs every Monday and on manual `workflow_dispatch`:
- Updates npm packages (`pnpm update --latest`) and Rust crates (`cargo upgrade --incompatible && cargo update`).
- Runs the full verification suite (`pnpm lint`, `pnpm test`, `pnpm build`, `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test`).
- Commits updated manifest and lock files to the default branch **only if every check passes**.

> **Note for apps created from this template:** If you do **not** want automatic weekly major dependency updates in your generated app repository, simply delete `.github/workflows/update.yml` (and optionally `.github/scripts/update.sh`).

## AI Agent Configuration

Works with any agent supporting `AGENTS.md` and the open Agent Skills (`SKILL.md`) format:
- **[AGENTS.md](./AGENTS.md)** — Workspace overview and verification commands.
- **[.agents/rules/ui-stack.md](./.agents/rules/ui-stack.md)** — SolidJS 2.0, UnoCSS (`presetWind4`), CVA, Biome, and Rust coding standards.
- **[.agents/skills/frontend-design/SKILL.md](./.agents/skills/frontend-design/SKILL.md)** — Cross-platform responsive UI design workflow.
- **[.agents/skills/release-audit/SKILL.md](./.agents/skills/release-audit/SKILL.md)** — Pre-release audit checklist paired with `pnpm check`.

## License

[MIT](./LICENSE)
