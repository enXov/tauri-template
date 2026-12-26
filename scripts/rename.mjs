/**
 * Cross-platform template rename script (`pnpm rename`).
 *
 * Works identically on Linux, macOS, and Windows (PowerShell, CMD, Git Bash).
 *
 * Usage:
 *   pnpm rename "Super Notes" com.yourname.supernotes
 *
 * Updates:
 *   - src-tauri/tauri.conf.json    (productName, identifier, window title)
 *   - src-tauri/Cargo.toml         (package name, lib name)
 *   - src-tauri/src/main.rs        (lib crate reference)
 *   - package.json                 (name)
 *   - index.html                   (title tag)
 *   - src/i18n/locales/{en,es}.ts  (common.appName)
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
if (args.length < 2) {
  console.error('Usage: pnpm rename <App Display Name> <Bundle Identifier>');
  console.error('');
  console.error('Example:');
  console.error('  pnpm rename "Super Notes" com.yourname.supernotes');
  process.exit(1);
}

const [appName, identifier] = args;

// Validate Android-compatible reverse-DNS identifier (letters, digits, underscores, dots)
if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(identifier)) {
  console.error(
    `Error: Identifier "${identifier}" must be a valid reverse-DNS ID (e.g. com.yourname.supernotes).`,
  );
  console.error('Avoid hyphens or spaces — Android requires valid Java package segments.');
  process.exit(1);
}

if (/["\r\n]/.test(appName) || !appName.trim()) {
  console.error('Error: App Display Name cannot be empty or contain double quotes or newlines.');
  process.exit(1);
}

const tauriConfPath = path.join(ROOT_DIR, 'src-tauri', 'tauri.conf.json');
const tauriConfRaw = readFileSync(tauriConfPath, 'utf8');
if (!tauriConfRaw.includes('"identifier": "com.example.myapp"')) {
  console.error(
    'Error: Template appears to have already been renamed ("com.example.myapp" not found in src-tauri/tauri.conf.json).',
  );
  process.exit(1);
}

const escapeJsonString = (value) => JSON.stringify(value).slice(1, -1);
const escapeHtml = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const appNameJson = escapeJsonString(appName);
const appNameHtml = escapeHtml(appName);
const identifierJson = escapeJsonString(identifier);

// Derive kebab-case slug from display name (e.g. "Notes & Tasks" -> "notes-tasks")
const slug = appName
  .toLowerCase()
  .replace(/[ _]/g, '-')
  .replace(/[^a-z0-9-]/g, '')
  .replace(/-+/g, '-')
  .replace(/^-|-$/g, '');

const cargoSlug = !slug || /^[0-9]/.test(slug) ? `app-${slug || 'tauri'}` : slug;
const pkgSlug = slug || cargoSlug;
const libName = `${cargoSlug.replace(/-/g, '_')}_lib`;

console.log('╭──────────────────────────────────────────╮');
console.log('│  Renaming template                       │');
console.log('╰──────────────────────────────────────────╯');
console.log('');
console.log(`  Display name:  ${appName}`);
console.log(`  Identifier:    ${identifier}`);
console.log(`  Package slug:  ${pkgSlug}`);
console.log(`  Rust lib name: ${libName}`);
console.log('');

function updateFile(relPath, replacer) {
  const fullPath = path.join(ROOT_DIR, relPath);
  if (!existsSync(fullPath)) return;
  const before = readFileSync(fullPath, 'utf8');
  const after = replacer(before);
  writeFileSync(fullPath, after, 'utf8');
  console.log(`  ✓ ${relPath}`);
}

updateFile('src-tauri/tauri.conf.json', (src) =>
  src
    .replaceAll('"productName": "My Tauri App"', () => `"productName": "${appNameJson}"`)
    .replaceAll('"identifier": "com.example.myapp"', () => `"identifier": "${identifierJson}"`)
    .replaceAll('"title": "My Tauri App"', () => `"title": "${appNameJson}"`),
);

updateFile('src-tauri/Cargo.toml', (src) =>
  src
    .replace(/^name = "my-tauri-app"/m, () => `name = "${cargoSlug}"`)
    .replace(/^name = "my_tauri_app_lib"/m, () => `name = "${libName}"`),
);

updateFile('src-tauri/src/main.rs', (src) =>
  src.replaceAll('my_tauri_app_lib::run()', () => `${libName}::run()`),
);

updateFile('package.json', (src) =>
  src.replace('"name": "my-tauri-app"', () => `"name": "${pkgSlug}"`),
);

updateFile('index.html', (src) =>
  src.replace('<title>My Tauri App</title>', () => `<title>${appNameHtml}</title>`),
);

updateFile('src/i18n/locales/en.ts', (src) =>
  src.replaceAll('appName: "My Tauri App"', () => `appName: "${appNameJson}"`),
);

updateFile('src/i18n/locales/es.ts', (src) =>
  src.replaceAll('appName: "Mi App Tauri"', () => `appName: "${appNameJson}"`),
);

console.log('');
console.log("  Done! Run 'pnpm install' to get started.");
