/**
 * Cross-platform full verification runner (`pnpm check`).
 *
 * Runs every frontend and Rust verification gate sequentially and enforces
 * TypeScript compile-time and JS entry-bundle budgets. Works identically on
 * Linux, macOS, Windows, CI, and any AI coding agent.
 *
 * Usage:
 *   pnpm check            # run all frontend, UI smoke, and Rust gates
 *   pnpm check --skip-ui  # skip headless browser UI smoke test (e.g. headless CI)
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const TAURI_DIR = path.join(PROJECT_ROOT, 'src-tauri');

const skipUi = process.argv.includes('--skip-ui');
const MAX_TSC_SECONDS = Number.parseFloat(process.env.CHECK_MAX_TSC_SECONDS || '10');
const MAX_ENTRY_CHUNK_KB = Number.parseFloat(process.env.CHECK_MAX_ENTRY_KB || '500');

const gates = [
  { label: 'Frontend Biome lint', cmd: 'pnpm', args: ['lint'], cwd: PROJECT_ROOT },
  {
    label: `Frontend TypeScript check (<= ${MAX_TSC_SECONDS}s)`,
    cmd: 'pnpm',
    args: ['typecheck'],
    cwd: PROJECT_ROOT,
    maxSeconds: MAX_TSC_SECONDS,
  },
  { label: 'Frontend unit tests', cmd: 'pnpm', args: ['test'], cwd: PROJECT_ROOT },
  ...(!skipUi
    ? [{ label: 'Frontend UI smoke gate', cmd: 'pnpm', args: ['test:ui'], cwd: PROJECT_ROOT }]
    : []),
  {
    label: 'Frontend production build',
    cmd: 'pnpm',
    args: ['exec', 'vite', 'build'],
    cwd: PROJECT_ROOT,
  },
  { label: 'Rust cargo fmt', cmd: 'cargo', args: ['fmt', '--check'], cwd: TAURI_DIR },
  {
    label: 'Rust cargo clippy',
    cmd: 'cargo',
    args: ['clippy', '--all-targets', '--', '-D', 'warnings'],
    cwd: TAURI_DIR,
  },
  { label: 'Rust cargo test', cmd: 'cargo', args: ['test'], cwd: TAURI_DIR },
];

const results = [];
let hasFailure = false;

for (const gate of gates) {
  console.log(`\n→ ${gate.label}...`);
  const t0 = performance.now();
  const proc = spawnSync(gate.cmd, gate.args, {
    cwd: gate.cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  const seconds = (performance.now() - t0) / 1000;
  let ok = proc.status === 0;
  let note = '';

  if (!ok) {
    note = `exit code ${proc.status ?? 'unknown'}`;
  } else if (gate.maxSeconds && seconds > gate.maxSeconds) {
    ok = false;
    note = `took ${seconds.toFixed(1)}s (> ${gate.maxSeconds}s budget — profile with \`pnpm exec tsc --noEmit --diagnostics\`)`;
  }

  results.push({ label: gate.label, ok, seconds, note });
  if (!ok) hasFailure = true;
}

// Verify production JS entry chunk stays within budget
const distAssets = path.join(PROJECT_ROOT, 'dist', 'assets');
if (existsSync(distAssets)) {
  const jsFiles = readdirSync(distAssets)
    .filter((f) => f.endsWith('.js'))
    .map((f) => ({ name: f, kb: statSync(path.join(distAssets, f)).size / 1024 }))
    .sort((a, b) => b.kb - a.kb);

  const oversized = jsFiles.filter((f) => f.name.startsWith('index-') && f.kb > MAX_ENTRY_CHUNK_KB);
  const top3 = jsFiles
    .slice(0, 3)
    .map((f) => `${f.name} (${f.kb.toFixed(1)} kB)`)
    .join(', ');

  const ok = oversized.length === 0;
  const note = ok
    ? top3
    : oversized.map((f) => `${f.name} (${f.kb.toFixed(1)} kB > ${MAX_ENTRY_CHUNK_KB} kB)`).join(', ');
  results.push({
    label: `Frontend entry bundle <= ${MAX_ENTRY_CHUNK_KB} kB`,
    ok,
    seconds: 0,
    note,
  });
  if (!ok) hasFailure = true;
}

console.log('\n── Verification Summary ─────────────────────────────────────');
for (const r of results) {
  const status = r.ok ? 'PASS' : 'FAIL';
  const timing = r.seconds > 0 ? ` (${r.seconds.toFixed(2)}s)` : '';
  const detail = r.note ? ` — ${r.note}` : '';
  console.log(`  [${status}] ${r.label}${timing}${detail}`);
}

if (hasFailure) {
  process.exit(1);
}
console.log('\n✅ All verification gates passed.');
