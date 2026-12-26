/**
 * Automated UI, Layout, Reactivity & Memory Smoke Gate (`pnpm test:ui`)
 *
 * Launches a temporary Vite dev server (unless UI_SMOKE_BASE_URL is set) and runs
 * headless Chrome, Chromium, or Microsoft Edge via `puppeteer-core` to verify:
 *
 *  1. Zero runtime errors (`pageerror`, `console.error`, ResizeObserver loop errors)
 *  2. Zero app-owned SolidJS 2.0 reactivity diagnostics originating in `src/`
 *     (upstream `node_modules/` warnings are logged as info)
 *  3. Zero failed local HTTP requests (`>= 400`) and zero broken `<img>` elements
 *  4. Native WebView ergonomics (`user-select: none` on UI chrome, `text` on inputs)
 *     + Light/Dark theme switch verification
 *  5. Cross-platform viewport sweeps — Android mobile (`412×915`) and Desktop (`1280×800`):
 *     - Zero horizontal overflow across target locales (incl. long locales & RTL)
 *     - Zero vertical scroll on optional `[data-no-scroll="true"]` views
 *     - Opened `[role="dialog"]` / drawer bounding boxes strictly inside the viewport
 *     - RTL `dir="rtl"` verification for RTL locales (`ar`, `he`, `fa`, `ur`)
 *     - Zero leaked raw i18n keys in rendered text
 *  6. Interactive route & workspace flows (`verifyAppFlows` hook)
 *  7. WebView memory & DOM node budget via CDP `Performance.getMetrics()`
 *
 * Usage:
 *   pnpm test:ui                                        # auto-starts Vite dev on a free port
 *   UI_SMOKE_BASE_URL=http://localhost:1420 pnpm test:ui # reuse an already-running dev server
 *   UI_SMOKE_LOCALES=en,es pnpm test:ui                 # test specific locales
 */

import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

// ─── Configuration ──────────────────────────────────────────────────────────

/** Routes to smoke-test across viewports and themes. */
const ROUTES = ['/'];

/** Locales to verify in smoke tests. */
const DEFAULT_LOCALES = ['en'];

const ENV_LOCALES = (process.env.UI_SMOKE_LOCALES || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const LOCALES = ENV_LOCALES.length > 0 ? ENV_LOCALES : DEFAULT_LOCALES;

const RTL_LOCALES = new Set(['ar', 'he', 'fa', 'ur']);

/** Cross-platform viewports: Android mobile + Desktop window. */
const VIEWPORTS = [
  {
    name: 'android',
    viewport: {
      width: 412,
      height: 915,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    },
    safeTopPx: 36,
    safeBottomPx: 24,
  },
  {
    name: 'desktop',
    viewport: {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      isMobile: false,
      hasTouch: false,
    },
    safeTopPx: 0,
    safeBottomPx: 0,
  },
];

/** WebView dev-mode guardrails (generous for Vite HMR, strict enough to catch leaks). */
const MAX_JS_HEAP_MB = Number.parseFloat(process.env.UI_SMOKE_MAX_HEAP_MB || '65');
const MAX_HEAP_LEAK_MB = Number.parseFloat(process.env.UI_SMOKE_MAX_HEAP_LEAK_MB || '12');
const MAX_DOM_NODES = Number.parseInt(process.env.UI_SMOKE_MAX_NODES || '3500', 10);
const MAX_NODE_LEAK_DELTA = Number.parseInt(process.env.UI_SMOKE_MAX_NODE_LEAK || '300', 10);
const MAX_LISTENER_LEAK_DELTA = Number.parseInt(process.env.UI_SMOKE_MAX_LISTENER_LEAK || '60', 10);

/** SolidJS 2.0 dev diagnostic codes that indicate reactivity bugs or leaks. */
const SOLID_DIAGNOSTIC_RE =
  /\[(STRICT_READ_UNTRACKED|PENDING_ASYNC_UNTRACKED_READ|UNTRACKED_READ_AFTER_AWAIT|PENDING_ASYNC_FORBIDDEN_SCOPE|CAUGHT_REACTIVE_READ|REACTIVE_WRITE_IN_OWNED_SCOPE|ASYNC_STORE_SETTER|STORE_WRITE_OUTSIDE_SETTER|ACTION_CALLED_IN_OWNED_SCOPE|NO_OWNER_EFFECT|NO_OWNER_BOUNDARY|NO_OWNER_CLEANUP|CLEANUP_IN_FORBIDDEN_SCOPE|SETTLED_CLEANUP_UNOWNED|ON_FLUSH_IN_OWNED_SCOPE|RUN_WITH_DISPOSED_OWNER|MISSING_EFFECT_FN|PRIMITIVE_IN_EFFECT_CALLBACK|PRIMITIVE_IN_FORBIDDEN_SCOPE|REACTIVITY_HALTED|INVARIANT_VIOLATION|GRAPH_GROWTH|EFFECT_WRITES_OWN_SOURCE|EFFECT_RELAY_TEAR|HOT_SCOPE_RERUNS|HOT_SCOPE_FANOUT|HOT_SCOPE_TIME|IMMUTABLE_UPDATE_IN_STORE|UNSTABLE_LIST_IDENTITY)\]/;

/** Derive i18n top-level namespaces dynamically from `src/i18n/locales/en.ts`. */
function buildRawI18nKeyRegex() {
  const namespaces = new Set(['common', 'theme', 'home', 'settings', 'errors']);
  const enPath = path.join(PROJECT_ROOT, 'src', 'i18n', 'locales', 'en.ts');
  try {
    const src = readFileSync(enPath, 'utf8');
    const blockMatch = src.match(/const\s+en\s*=\s*\{([\s\S]*)\}\s*as\s+const/);
    if (blockMatch) {
      for (const m of blockMatch[1].matchAll(/^\s{2}([a-zA-Z][a-zA-Z0-9_]*)\s*:\s*\{/gm)) {
        namespaces.add(m[1]);
      }
    }
  } catch {
    // Keep baseline namespaces if en.ts is absent or structured differently
  }
  return new RegExp(`\\b(?:${Array.from(namespaces).join('|')})\\.[a-z][a-zA-Z0-9_]+\\b`);
}
const RAW_I18N_KEY_RE = buildRawI18nKeyRegex();

// ─── Browser-Side Bootstrap & Tauri v2 IPC Mock ─────────────────────────────

function installSmokeBootstrap() {
  globalThis.__VITE_PLUGIN_CHECKER_PAGE__ = true;

  window.__TAURI_INTERNALS__ = window.__TAURI_INTERNALS__ || {};
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = window.__TAURI_EVENT_PLUGIN_INTERNALS__ || {};

  const callbacks = new Map();
  let nextCallbackId = 1;

  window.__TAURI_INTERNALS__.transformCallback = (callback, once = false) => {
    const id = nextCallbackId++;
    callbacks.set(id, (data) => {
      if (once) callbacks.delete(id);
      return callback && callback(data);
    });
    return id;
  };
  window.__TAURI_INTERNALS__.unregisterCallback = (id) => {
    callbacks.delete(id);
  };
  window.__TAURI_INTERNALS__.runCallback = (id, data) => {
    const cb = callbacks.get(id);
    if (cb) cb(data);
  };
  window.__TAURI_INTERNALS__.callbacks = callbacks;
  window.__TAURI_INTERNALS__.metadata = {
    currentWindow: { label: 'main' },
    currentWebview: { windowLabel: 'main', label: 'main' },
  };
  window.__TAURI_INTERNALS__.convertFileSrc = (filePath, protocol = 'asset') =>
    `${protocol}://localhost/${encodeURIComponent(filePath)}`;
  window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener = (_event, id) => {
    callbacks.delete(id);
  };

  window.__TAURI_INTERNALS__.invoke = async (cmd, args) => {
    switch (cmd) {
      case 'greet':
        return `Hello, ${args?.name || 'World'}!`;
      case 'plugin:event|listen':
        return args?.handler ?? 1;
      case 'plugin:event|unlisten':
      case 'plugin:haptics|vibrate':
      case 'plugin:haptics|impact_feedback':
      case 'plugin:haptics|notification_feedback':
      case 'plugin:haptics|selection_feedback':
        return null;
      default:
        return null;
    }
  };
}

// ─── App-Specific Behavioral Flows (Extend as your app grows) ───────────────

/**
 * Add your app's interactive smoke & memory-leak flows here:
 *  1. Navigate across routes and confirm active workspace state stays intact.
 *  2. Open primary dialogs/sheets and call `await helpers.assertOpenDialogsInViewport()`.
 *  3. Check `[data-no-scroll="true"]` views with `await helpers.assertNoScroll()`.
 *  4. Repeat heavy user flows 2–3× so post-GC heap, DOM node, and listener deltas catch leaks.
 */
async function verifyAppFlows(_page, _helpers) {
  // Starter template has only `/` with no modals or multi-route state yet.
}

// ─── Helpers & Infrastructure ───────────────────────────────────────────────

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    // Linux — Chrome, Chromium, Microsoft Edge
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge-stable',
    '/usr/bin/microsoft-edge',
    // macOS — Chrome, Microsoft Edge
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    // Windows — Chrome, Microsoft Edge
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    `Chrome, Chromium, or Microsoft Edge executable not found. Set CHROME_PATH to a Chromium-based browser. Checked: ${candidates.join(', ')}`,
  );
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

async function startTempViteServer() {
  const port = await getFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const proc = spawn(
    'pnpm',
    ['exec', 'vite', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    {
      cwd: PROJECT_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: '0' },
      shell: process.platform === 'win32',
    },
  );

  let stderrBuf = '';
  proc.stderr.on('data', (chunk) => {
    stderrBuf += chunk.toString();
  });

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Vite exited prematurely (${proc.exitCode}): ${stderrBuf.trim()}`);
    }
    try {
      const res = await fetch(baseUrl);
      if (res.ok) return { baseUrl, proc };
    } catch {
      // Server still booting
    }
    await sleep(200);
  }

  proc.kill('SIGTERM');
  throw new Error(`Timed out waiting for Vite dev server on ${baseUrl}. stderr:\n${stderrBuf}`);
}

async function stopProcess(proc) {
  if (!proc || proc.exitCode !== null) return;
  try {
    proc.kill('SIGTERM');
    await Promise.race([
      new Promise((resolve) => proc.once('exit', resolve)),
      sleep(3000),
    ]);
  } catch {
    // Ignore
  }
  if (proc.exitCode === null && !proc.killed) {
    try {
      proc.kill('SIGKILL');
    } catch {
      // Already exited
    }
  }
}

async function shutdownBrowser(browser) {
  if (!browser) return;
  const proc = browser.process();
  try {
    await Promise.race([browser.close(), sleep(3000)]);
  } catch {
    // Ignore teardown errors
  }
  if (proc && !proc.killed) {
    try {
      proc.kill('SIGKILL');
    } catch {
      // Already exited
    }
  }
}

function buildSafeAreaCss(safeTopPx, safeBottomPx) {
  return `
    .pt-safe { padding-top: ${safeTopPx}px !important; }
    .pb-safe { padding-bottom: ${safeBottomPx}px !important; }
    .py-safe { padding-top: ${safeTopPx}px !important; padding-bottom: ${safeBottomPx}px !important; }
    .p-safe { padding-top: ${safeTopPx}px !important; padding-bottom: ${safeBottomPx}px !important; }
    .min-h-screen-safe { min-height: calc(100dvh - ${safeTopPx}px - ${safeBottomPx}px) !important; }
    .h-screen-safe { height: calc(100dvh - ${safeTopPx}px - ${safeBottomPx}px) !important; }
    vite-plugin-checker-error-overlay, vite-error-overlay { display: none !important; }
  `;
}

function isUpstreamOnlySolidWarning(text) {
  const atLines = text.match(/^\s*at\s+.+$/gm) || [];
  return atLines.length > 0 && atLines.every((line) => line.includes('/node_modules/'));
}

function createAssertionHelpers(page, failures, contextLabel) {
  const fail = (msg) => {
    failures.push(`[${contextLabel()}] ${msg}`);
  };

  return {
    fail,

    async assertNoHorizontalOverflow() {
      const info = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      if (info.scrollWidth > info.innerWidth + 1) {
        fail(`Horizontal overflow detected: scrollWidth=${info.scrollWidth} > innerWidth=${info.innerWidth}`);
      }
    },

    async assertNoBrokenImages() {
      const broken = await page.evaluate(() =>
        Array.from(document.querySelectorAll('img'))
          .filter((img) => {
            const style = getComputedStyle(img);
            return style.display !== 'none' && style.visibility !== 'hidden';
          })
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || '(no src)'),
      );
      if (broken.length > 0) {
        fail(`Broken visible <img> element(s): ${broken.join(', ')}`);
      }
    },

    async assertNoRawI18nKeys() {
      const matches = await page.evaluate((patternSrc) => {
        const re = new RegExp(patternSrc, 'g');
        const text = document.body?.innerText || '';
        return Array.from(new Set(text.match(re) || [])).slice(0, 5);
      }, RAW_I18N_KEY_RE.source);
      if (matches.length > 0) {
        fail(`Raw untranslated i18n key(s) leaked into UI: ${matches.join(', ')}`);
      }
    },

    async assertNativeWebViewSelection() {
      const res = await page.evaluate(() => {
        const bodyStyle = getComputedStyle(document.body);
        const bodySelect = bodyStyle.userSelect || bodyStyle.webkitUserSelect || '';
        const inputs = Array.from(document.querySelectorAll('input, textarea, [contenteditable="true"]'))
          .filter((el) => {
            const s = getComputedStyle(el);
            return s.display !== 'none' && s.visibility !== 'hidden' && el.type !== 'hidden';
          })
          .map((el) => {
            const s = getComputedStyle(el);
            return {
              tag: el.tagName.toLowerCase(),
              userSelect: s.userSelect || s.webkitUserSelect || '',
            };
          });
        return { bodySelect, inputs };
      });
      if (res.bodySelect !== 'none') {
        fail(`Expected native non-selectable UI chrome (body user-select: none), got "${res.bodySelect}"`);
      }
      for (const inp of res.inputs) {
        if (inp.userSelect === 'none') {
          fail(`Editable <${inp.tag}> has user-select: none (breaks native WebView input focus/paste)`);
        }
      }
    },

    async assertNoScroll(selector = '[data-no-scroll="true"]') {
      const results = await page.evaluate((sel) => {
        const els = Array.from(document.querySelectorAll(sel));
        return els
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          })
          .map((el) => ({
            id: el.id || el.getAttribute('data-screen') || el.tagName.toLowerCase(),
            scrollHeight: el.scrollHeight,
            clientHeight: el.clientHeight,
            docScrollHeight: document.documentElement.scrollHeight,
            innerHeight: window.innerHeight,
          }));
      }, selector);

      for (const r of results) {
        if (r.scrollHeight > r.clientHeight + 2) {
          fail(
            `Zero-scroll violation in "${r.id}": scrollHeight=${r.scrollHeight}px > clientHeight=${r.clientHeight}px`,
          );
        }
        if (r.docScrollHeight > r.innerHeight + 2) {
          fail(
            `Document vertical scroll violation while "${r.id}" is shown: docScrollHeight=${r.docScrollHeight}px > innerHeight=${r.innerHeight}px`,
          );
        }
      }
    },

    async assertOpenDialogsInViewport() {
      const dialogs = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"]'));
        return els
          .filter((el) => {
            const s = getComputedStyle(el);
            return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
          })
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              label: el.getAttribute('aria-label') || el.id || 'dialog',
              width: r.width,
              height: r.height,
              top: r.top,
              bottom: r.bottom,
              left: r.left,
              right: r.right,
              innerWidth: window.innerWidth,
              innerHeight: window.innerHeight,
            };
          });
      });

      for (const d of dialogs) {
        const onScreen =
          d.width > 20 &&
          d.height > 20 &&
          d.top < d.innerHeight - 20 &&
          d.bottom > 20 &&
          d.left < d.innerWidth - 20 &&
          d.right > 20;
        if (!onScreen) {
          fail(
            `Open dialog "${d.label}" rendered off-screen or collapsed (rect: ${Math.round(d.left)},${Math.round(d.top)} ${Math.round(d.width)}×${Math.round(d.height)} in ${d.innerWidth}×${d.innerHeight})`,
          );
        }
      }
    },
  };
}

async function getPerformanceMetrics(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  const map = Object.fromEntries(metrics.map((m) => [m.name, m.value]));
  return {
    jsHeapMb: (map.JSHeapUsedSize || 0) / (1024 * 1024),
    nodes: map.Nodes || 0,
    listeners: map.JSEventListeners || 0,
  };
}

// ─── Main Runner ────────────────────────────────────────────────────────────

async function main() {
  const browserPath = findBrowserExecutable();
  let server = null;
  let baseUrl = process.env.UI_SMOKE_BASE_URL || '';
  let browser = null;

  const failures = [];
  const upstreamWarnings = [];
  let currentContext = 'boot';
  const contextLabel = () => currentContext;

  const handleSignal = async (signal) => {
    console.error(`\n⚠️ Received ${signal}, shutting down smoke test...`);
    await shutdownBrowser(browser);
    await stopProcess(server?.proc);
    process.exit(130);
  };
  process.once('SIGINT', () => void handleSignal('SIGINT'));
  process.once('SIGTERM', () => void handleSignal('SIGTERM'));

  try {
    if (!baseUrl) {
      console.log('🚀 Starting temporary Vite dev server for UI smoke gate...');
      server = await startTempViteServer();
      baseUrl = server.baseUrl;
    }
    console.log(
      `🔎 Running UI smoke gate against ${baseUrl} (viewports: ${VIEWPORTS.map((v) => v.name).join(', ')}; locales: ${LOCALES.join(', ')})`,
    );

    browser = await puppeteer.launch({
      headless: true,
      executablePath: browserPath,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-gpu',
        '--disable-dev-shm-usage',
        '--disable-extensions',
        '--disable-background-networking',
        '--renderer-process-limit=2',
      ],
    });

    const page = await browser.newPage();
    await page.evaluateOnNewDocument(installSmokeBootstrap);

    const cdp = await page.createCDPSession();
    await cdp.send('Performance.enable');
    await cdp.send('HeapProfiler.enable');

    page.on('pageerror', (err) => {
      failures.push(`[${currentContext}] Uncaught pageerror: ${err?.message || String(err)}`);
    });

    page.on('response', (res) => {
      const url = res.url();
      if (
        (url.startsWith(baseUrl) || url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')) &&
        res.status() >= 400 &&
        !url.endsWith('/favicon.ico')
      ) {
        failures.push(`[${currentContext}] Local HTTP ${res.status()} on ${url}`);
      }
    });

    page.on('console', (msg) => {
      const type = msg.type();
      const text = msg.text();
      const locUrl = msg.location()?.url || '';

      if (type === 'error') {
        if (locUrl.endsWith('/favicon.ico')) return;
        failures.push(`[${currentContext}] console.error: ${text}`);
        return;
      }

      if (type === 'warning' && SOLID_DIAGNOSTIC_RE.test(text)) {
        if (isUpstreamOnlySolidWarning(text)) {
          upstreamWarnings.push(`[${currentContext}] ${text.split('\n')[0]}`);
        } else {
          failures.push(`[${currentContext}] SolidJS 2.0 diagnostic in app code: ${text}`);
        }
      }
    });

    const helpers = createAssertionHelpers(page, failures, contextLabel);

    // 1. Viewport (Android + Desktop) × Locale × Theme × Route sweep
    for (const vp of VIEWPORTS) {
      await page.setViewport(vp.viewport);
      for (const locale of LOCALES) {
        const themes = locale === LOCALES[0] ? ['dark', 'light'] : ['dark'];
        for (const theme of themes) {
          for (const route of ROUTES) {
            currentContext = `${vp.name}/${locale}/${theme}${route}`;
            const docScript = await page.evaluateOnNewDocument(
              (loc, th) => {
                try {
                  localStorage.setItem('language', loc);
                  localStorage.setItem('theme', th);
                } catch {
                  // Ignore restricted storage
                }
              },
              locale,
              theme,
            );

            try {
              await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle0', timeout: 20_000 });
            } finally {
              if (docScript?.identifier) {
                await page.removeScriptToEvaluateOnNewDocument(docScript.identifier).catch(() => {});
              }
            }
            await page.addStyleTag({ content: buildSafeAreaCss(vp.safeTopPx, vp.safeBottomPx) });
            await sleep(180);

            const isDarkApplied = await page.evaluate(() =>
              document.documentElement.classList.contains('dark'),
            );
            if (theme === 'dark' && !isDarkApplied) {
              helpers.fail('Expected `.dark` class on <html> in dark theme');
            }
            if (theme === 'light' && isDarkApplied) {
              helpers.fail('Unexpected `.dark` class on <html> in light theme');
            }

            if (RTL_LOCALES.has(locale)) {
              const dir = await page.evaluate(() => document.documentElement.dir);
              if (dir !== 'rtl') {
                helpers.fail(`Expected <html dir="rtl"> for RTL locale "${locale}", got "${dir || 'unset'}"`);
              }
            }

            await helpers.assertNativeWebViewSelection();
            await helpers.assertNoHorizontalOverflow();
            await helpers.assertNoBrokenImages();
            await helpers.assertNoRawI18nKeys();
            await helpers.assertNoScroll();
            await helpers.assertOpenDialogsInViewport();
          }
        }
      }
    }

    // 2. Warm up JIT & Vite graph once on Android viewport, then capture post-GC baseline
    const primaryVp = VIEWPORTS[0];
    await page.setViewport(primaryVp.viewport);
    currentContext = 'app-flows';
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle0', timeout: 20_000 });
    await page.addStyleTag({ content: buildSafeAreaCss(primaryVp.safeTopPx, primaryVp.safeBottomPx) });
    await sleep(150);

    await verifyAppFlows(page, helpers);
    await sleep(100);
    await cdp.send('HeapProfiler.collectGarbage');
    await sleep(100);
    await cdp.send('HeapProfiler.collectGarbage');
    const baselineMetrics = await getPerformanceMetrics(cdp);

    // 3. Repeat domain flows on the same SPA document to catch genuine heap/DOM/listener leaks
    currentContext = 'memory-budget';
    for (let i = 0; i < 2; i++) {
      await verifyAppFlows(page, helpers);
    }
    await sleep(100);
    await cdp.send('HeapProfiler.collectGarbage');
    await sleep(100);
    await cdp.send('HeapProfiler.collectGarbage');
    const finalMetrics = await getPerformanceMetrics(cdp);
    const heapDeltaMb = finalMetrics.jsHeapMb - baselineMetrics.jsHeapMb;
    const nodeDelta = finalMetrics.nodes - baselineMetrics.nodes;
    const listenerDelta = finalMetrics.listeners - baselineMetrics.listeners;

    console.log(
      `📊 Metrics (${primaryVp.name} ${primaryVp.viewport.width}×${primaryVp.viewport.height} dev): JSHeap=${finalMetrics.jsHeapMb.toFixed(1)} MB (limit ${MAX_JS_HEAP_MB} MB, delta ${heapDeltaMb >= 0 ? '+' : ''}${heapDeltaMb.toFixed(2)} MB), DOM Nodes=${finalMetrics.nodes} (limit ${MAX_DOM_NODES}, delta ${nodeDelta >= 0 ? '+' : ''}${nodeDelta}), Listeners=${finalMetrics.listeners} (delta ${listenerDelta >= 0 ? '+' : ''}${listenerDelta})`,
    );

    if (finalMetrics.jsHeapMb > MAX_JS_HEAP_MB) {
      helpers.fail(
        `JSHeapUsedSize ${finalMetrics.jsHeapMb.toFixed(1)} MB exceeds WebView budget (${MAX_JS_HEAP_MB} MB)`,
      );
    }
    if (heapDeltaMb > MAX_HEAP_LEAK_MB) {
      helpers.fail(
        `Possible JS heap memory leak after GC across flows/routes: +${heapDeltaMb.toFixed(2)} MB (limit +${MAX_HEAP_LEAK_MB} MB)`,
      );
    }
    if (finalMetrics.nodes > MAX_DOM_NODES) {
      helpers.fail(`DOM node count ${finalMetrics.nodes} exceeds budget (${MAX_DOM_NODES})`);
    }
    if (nodeDelta > MAX_NODE_LEAK_DELTA) {
      helpers.fail(
        `Possible DOM leak across route round-trips: +${nodeDelta} nodes (limit +${MAX_NODE_LEAK_DELTA})`,
      );
    }
    if (listenerDelta > MAX_LISTENER_LEAK_DELTA) {
      helpers.fail(
        `Possible event listener leak across route round-trips: +${listenerDelta} listeners (limit +${MAX_LISTENER_LEAK_DELTA})`,
      );
    }

    await page.close();
  } finally {
    await shutdownBrowser(browser);
    await stopProcess(server?.proc);
  }

  if (upstreamWarnings.length > 0) {
    const uniqueUpstream = Array.from(new Set(upstreamWarnings));
    console.log(`\nℹ️  Upstream node_modules SolidJS warnings (${uniqueUpstream.length} unique, non-blocking):`);
    for (const w of uniqueUpstream) {
      console.log(`   - ${w}`);
    }
  }

  if (failures.length > 0) {
    console.error(`\n❌ UI smoke gate FAILED with ${failures.length} issue(s):`);
    for (const f of failures) {
      console.error(`   • ${f}`);
    }
    process.exit(1);
  }

  console.log('\n✅ UI smoke gate PASSED (0 runtime errors, 0 app SolidJS diagnostics, layout & memory clean).');
}

main().catch((err) => {
  console.error('❌ Fatal UI smoke error:', err);
  process.exit(1);
});
