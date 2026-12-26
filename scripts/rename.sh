#!/usr/bin/env bash
set -euo pipefail

# ─── Tauri Template — Rename Script ─────────────────────────────────────────
# Renames the app across all config and starter locale files.
#
# Usage:
#   ./scripts/rename.sh "Super Notes" com.yourname.supernotes
#
# This updates:
#   - src-tauri/tauri.conf.json    (productName, identifier, window title)
#   - src-tauri/Cargo.toml         (package name, lib name)
#   - src-tauri/src/main.rs        (lib crate reference)
#   - package.json                 (name)
#   - index.html                   (title tag)
#   - src/i18n/locales/{en,es}.ts  (common.appName)
# ─────────────────────────────────────────────────────────────────────────────

if [ $# -lt 2 ]; then
  echo "Usage: $0 <App Display Name> <Bundle Identifier>"
  echo ""
  echo "Example:"
  echo "  $0 \"Super Notes\" com.yourname.supernotes"
  exit 1
fi

APP_NAME="$1"
IDENTIFIER="$2"

# Validate Android-compatible reverse-DNS identifier (letters, digits, underscores, dots)
if ! printf '%s' "$IDENTIFIER" | grep -Eq '^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$'; then
  echo "Error: Identifier '$IDENTIFIER' must be a valid reverse-DNS ID (e.g. com.yourname.supernotes)."
  echo "Avoid hyphens or spaces — Android requires valid Java package segments."
  exit 1
fi

if printf '%s' "$APP_NAME" | grep -q '"'; then
  echo "Error: App Display Name cannot contain double quotes (\")."
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TAURI_CONF="$ROOT_DIR/src-tauri/tauri.conf.json"

if ! grep -q '"identifier": "com.example.myapp"' "$TAURI_CONF"; then
  echo "Error: Template appears to have already been renamed (com.example.myapp not found in src-tauri/tauri.conf.json)."
  exit 1
fi

# Escape special sed replacement characters (`\`, `&`, `/`)
# e.g. "Notes & Tasks" stays literal instead of expanding `&`
sed_escape() {
  printf '%s' "$1" | sed 's/[\\&/]/\\&/g'
}

html_escape() {
  printf '%s' "$1" | sed 's/&/\&amp;/g; s/</\&lt;/g; s/>/\&gt;/g'
}

APP_NAME_ESC=$(sed_escape "$APP_NAME")
APP_NAME_HTML_ESC=$(sed_escape "$(html_escape "$APP_NAME")")
IDENTIFIER_ESC=$(sed_escape "$IDENTIFIER")

# Derive kebab-case slug from display name (e.g. "Notes & Tasks" -> "notes-tasks")
SLUG=$(printf '%s' "$APP_NAME" | tr '[:upper:]' '[:lower:]' | sed 's/[ _]/-/g; s/[^a-z0-9-]//g; s/--*/-/g; s/^-//; s/-$//')
case "$SLUG" in
  [0-9]*|"") CARGO_SLUG="app-${SLUG:-tauri}" ;;
  *) CARGO_SLUG="$SLUG" ;;
esac
PKG_SLUG="${SLUG:-$CARGO_SLUG}"
LIB_BASE=$(printf '%s' "$CARGO_SLUG" | sed 's/-/_/g')
LIB_NAME="${LIB_BASE}_lib"

echo "╭──────────────────────────────────────────╮"
echo "│  Renaming template                       │"
echo "╰──────────────────────────────────────────╯"
echo ""
echo "  Display name:  $APP_NAME"
echo "  Identifier:    $IDENTIFIER"
echo "  Package slug:  $PKG_SLUG"
echo "  Rust lib name: $LIB_NAME"
echo ""

# ── src-tauri/tauri.conf.json ────────────────────────────────────────────────
sed "s/\"productName\": \"My Tauri App\"/\"productName\": \"$APP_NAME_ESC\"/" "$TAURI_CONF" \
  | sed "s/\"identifier\": \"com.example.myapp\"/\"identifier\": \"$IDENTIFIER_ESC\"/" \
  | sed "s/\"title\": \"My Tauri App\"/\"title\": \"$APP_NAME_ESC\"/" \
  > "$TAURI_CONF.tmp" && mv "$TAURI_CONF.tmp" "$TAURI_CONF"
echo "  ✓ src-tauri/tauri.conf.json"

# ── src-tauri/Cargo.toml ────────────────────────────────────────────────────
CARGO_TOML="$ROOT_DIR/src-tauri/Cargo.toml"
sed "s/^name = \"my-tauri-app\"/name = \"$CARGO_SLUG\"/" "$CARGO_TOML" \
  | sed "s/^name = \"my_tauri_app_lib\"/name = \"$LIB_NAME\"/" \
  > "$CARGO_TOML.tmp" && mv "$CARGO_TOML.tmp" "$CARGO_TOML"
echo "  ✓ src-tauri/Cargo.toml"

# ── src-tauri/src/main.rs ───────────────────────────────────────────────────
MAIN_RS="$ROOT_DIR/src-tauri/src/main.rs"
sed "s/my_tauri_app_lib::run()/$LIB_NAME::run()/" "$MAIN_RS" \
  > "$MAIN_RS.tmp" && mv "$MAIN_RS.tmp" "$MAIN_RS"
echo "  ✓ src-tauri/src/main.rs"

# ── package.json ─────────────────────────────────────────────────────────────
PKG_JSON="$ROOT_DIR/package.json"
sed "s/\"name\": \"my-tauri-app\"/\"name\": \"$PKG_SLUG\"/" "$PKG_JSON" \
  > "$PKG_JSON.tmp" && mv "$PKG_JSON.tmp" "$PKG_JSON"
echo "  ✓ package.json"

# ── index.html ───────────────────────────────────────────────────────────────
INDEX_HTML="$ROOT_DIR/index.html"
sed "s/<title>My Tauri App<\/title>/<title>$APP_NAME_HTML_ESC<\/title>/" "$INDEX_HTML" \
  > "$INDEX_HTML.tmp" && mv "$INDEX_HTML.tmp" "$INDEX_HTML"
echo "  ✓ index.html"

# ── src/i18n/locales/{en,es}.ts ──────────────────────────────────────────────
for LOC_FILE in "$ROOT_DIR/src/i18n/locales/en.ts" "$ROOT_DIR/src/i18n/locales/es.ts"; do
  if [ -f "$LOC_FILE" ]; then
    sed "s/appName: \"My Tauri App\"/appName: \"$APP_NAME_ESC\"/; s/appName: \"Mi App Tauri\"/appName: \"$APP_NAME_ESC\"/" "$LOC_FILE" \
      > "$LOC_FILE.tmp" && mv "$LOC_FILE.tmp" "$LOC_FILE"
    echo "  ✓ ${LOC_FILE#$ROOT_DIR/}"
  fi
done

echo ""
echo "  Done! Run 'pnpm install' to get started."
