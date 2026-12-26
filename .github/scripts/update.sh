#!/usr/bin/env bash
set -euo pipefail

# ─── Tauri Template — Update Dependencies ───────────────────────────────────
# Updates all npm and Rust dependencies to their latest versions,
# including major version bumps (`cargo upgrade --incompatible` updates
# Cargo.toml semver constraints, `cargo update` refreshes Cargo.lock).
# Then verifies frontend lint, unit tests, and typechecked build, plus Rust
# `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and
# `cargo test`.
#
# Exit non-zero on any failure (so this can be wired into CI / pre-commit).
# Runs weekly via .github/workflows/update.yml, which commits the result to
# the default branch only if every check below passes.
#
# Usage (local):
#   ./.github/scripts/update.sh
# ─────────────────────────────────────────────────────────────────────────────

ROOT_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT_DIR"

echo "╭──────────────────────────────────────────╮"
echo "│  Updating template dependencies          │"
echo "╰──────────────────────────────────────────╯"
echo ""

# ── npm dependencies ─────────────────────────────────────────────────────────
echo "→ Updating npm packages..."
pnpm update --latest
echo "  ✓ npm packages updated"
echo ""

# ── Rust dependencies ────────────────────────────────────────────────────────
# `cargo upgrade --incompatible` bumps Cargo.toml version constraints to the
# latest available (including SemVer-incompatible major versions). `cargo update`
# then refreshes the lock file.
echo "→ Upgrading Rust crates..."
if ! command -v cargo-upgrade >/dev/null 2>&1; then
  echo "Error: cargo-edit is required (install with: cargo install cargo-edit --locked)" >&2
  exit 1
fi
(cd src-tauri && cargo upgrade --incompatible && cargo update)
echo "  ✓ Rust crates upgraded"
echo ""

# ── Verify frontend ──────────────────────────────────────────────────────────
# `pnpm build` already runs `tsc --noEmit` (the TS gate), so we run Biome lint,
# Vitest unit tests, and the full typechecked production build once each.
echo "→ Verifying frontend lints..."
pnpm lint
echo "  ✓ lint passes"
echo ""

echo "→ Verifying frontend unit tests..."
pnpm test
echo "  ✓ unit tests pass"
echo ""

echo "→ Verifying frontend build (incl. typecheck)..."
pnpm build
echo "  ✓ Frontend builds cleanly"
echo ""

# ── Verify Rust ──────────────────────────────────────────────────────────────
# `cargo fmt --check` fails if any Rust file isn't formatted.
# `cargo clippy --all-targets -- -D warnings` promotes clippy warnings to hard
# failures (symmetric with the TS/Biome gate).
echo "→ Verifying Rust formatting..."
(cd src-tauri && cargo fmt --check)
echo "  ✓ cargo fmt passes"
echo ""

echo "→ Verifying Rust lints..."
(cd src-tauri && cargo clippy --all-targets -- -D warnings)
echo "  ✓ cargo clippy passes"
echo ""

echo "→ Verifying Rust unit tests..."
(cd src-tauri && cargo test)
echo "  ✓ cargo test passes"
echo ""

echo "╭──────────────────────────────────────────╮"
echo "│  All dependencies updated!               │"
echo "╰──────────────────────────────────────────╯"
echo ""
echo "  To also verify the full Tauri build, run:"
echo "    pnpm tauri build"
