---
trigger: glob
globs: "*.tsx, *.ts, *.css, uno.config.ts"
description: Coding standards for this cross-platform Tauri v2 + SolidJS 2.0 + UnoCSS (presetWind4) + CVA + Biome template (Android, macOS 14+, Linux, Windows).
---

# Tech Stack & Coding Rules

This template targets **Android, macOS (14+), Linux, and Windows** with a focused, modern stack.

## Tech Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Framework | **SolidJS 2.0** (`solid-js`, `@solidjs/router`) | Fine-grained reactivity (`createSignal`, `createMemo`, `Show`, `For`) — never React hooks |
| Styling | **UnoCSS** (`presetWind4`, `transformerVariantGroup`, `transformerDirectives`) | Standard `class="..."` utilities + `presetWind4` built-in reset + native CSS `color-mix()` opacity modifiers |
| Theming | CSS variables in `uno.config.ts` `preflights` + `useTheme()` (`~/lib/theme`) | Semantic tokens (`bg-background`, `text-foreground`, `bg-primary`, `bg-muted`, `border-border`, `brand-*`) |
| Component Variants | **CVA** (`cva`, `VariantProps` from `~/lib/cva`) | Define reusable variant helpers when needed |
| Class Merging | **`cn()`** (`clsx` + `unocss-merge` from `~/lib/cn`) | Never use `tailwind-merge` |
| Icons & Visuals | **`@unocss/preset-icons`** (`@iconify-json/lucide`), inline SVGs & **`<AppIcon />`** | Use `i-lucide-*` for standard UI chrome (avoid JS icon wrapper packages like `lucide-solid`); inline domain SVGs or extra `@iconify-json/*` packs are welcome when needed |
| Interactive Controls | Native semantic HTML (`<dialog>`, `<details>`, `popover`, `<button>`, ARIA) | Prefer built-in browser primitives with keyboard focus & ARIA over div-soup; add a headless library only if genuinely required |
| Animation | **`useAutoAnimate()`** & **`animate()`** from `~/lib/animate` | AutoAnimate + Web Animations API |
| Haptics | **`hapticSelection()`, `hapticImpact()`, `hapticNotification()`** from `~/lib/haptics` | `@tauri-apps/plugin-haptics` on Android; automatic no-op on desktop/web |
| i18n | **`useI18n()` / `t()`** from `~/i18n` | Route all user-facing strings through `t()` |
| Lint & Types | **Biome** (`pnpm lint`) + **`tsc --noEmit`** (`pnpm typecheck`) | Strict: `noExplicitAny`, `noFloatingPromises`, `noMisusedPromises`, `useImportType` |

---

## 1. Styling — UnoCSS (`uno.config.ts` is the Single Source of Truth)

Keep theme variables, fonts, animations, shortcuts, and WebView resets inside `uno.config.ts` instead of creating a separate `global.css`:

| Concern | Where it belongs |
| --- | --- |
| Light / dark palettes | `uno.config.ts` → `preflights` (`:root` / `.dark` `--color-*` variables) + `theme.colors` (`var(--color-*)`) |
| Shadows, radius, fonts, keyframes | `uno.config.ts` → `theme.*` |
| Reusable class combinations | `uno.config.ts` → `shortcuts` |
| `@font-face` & WebView defaults | `uno.config.ts` → `preflights` (local `.woff2` in `public/fonts/` — zero external CDN dependency) |

Edit `:root` and `.dark` color values in `uno.config.ts` while keeping semantic token names stable. `presetWind4` handles opacity modifiers (`bg-primary/15`, `text-foreground/70`) via CSS `color-mix()`. Keep `LIGHT_BG`/`DARK_BG`/`LIGHT_META`/`DARK_META` in `public/theme-init.js` synced with `--color-background` (`ThemeProvider.tsx` reads the computed background automatically after mount).

### Variant Groups & `@apply`

Group repeated pseudo-class and dark/responsive prefixes:

```tsx
// Good
"hover:(bg-primary/90 shadow-md) active:(scale-98) dark:(bg-muted border-border)"

// Avoid
"hover:bg-primary/90 hover:shadow-md active:scale-98 dark:bg-muted dark:border-border"
```

Treat `@apply` as a last resort: prefer `uno.config.ts` shortcuts → `uno.config.ts` preflights → a tiny CSS file with `@apply` only when strictly needed (e.g. third-party overrides or complex pseudo-elements).

### Icons & Custom SVGs

Use `i-lucide-*` classes for standard UI chrome (never import JS icon wrapper packages like `lucide-solid`):

```tsx
<span class="i-lucide-settings w-5 h-5 text-muted-foreground" aria-hidden="true" />
```

When an app needs specialized domain glyphs, illustrations, diagrams, or custom visual controls not covered by Lucide, clean **inline SVGs** or an extra `@iconify-json/*` collection are completely fine. Use `<AppIcon />` (`~/components/AppIcon`) wherever the app's own icon appears.

### Safe Areas & Native WebView Behavior

Use the safe-area rules in `uno.config.ts` for Android edge-to-edge layouts (`pt-safe`, `pb-safe`, `pl-safe`, `pr-safe`, `px-safe`, `py-safe`, `p-safe`, `mt-safe`, `mb-safe`, `ml-safe`, `mr-safe`, `mx-safe`, `my-safe`, `m-safe`, `min-h-screen-safe`, `h-screen-safe`). They automatically resolve to `0px` on desktop.

`uno.config.ts` sets `user-select: none` on `html, body` and restores `user-select: text` on form controls (`input`, `textarea`, `[contenteditable="true"]`). Add `.select-text` on read-only copyable content.

---

## 2. Component Variants (`CVA`) & Class Merging (`cn()`)

- Use `cva()` from `~/lib/cva` and `cn()` from `~/lib/cn`:

```tsx
import { cn } from "~/lib/cn"
import { cva, type VariantProps } from "~/lib/cva"

export const button = cva(
  "inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-150 cursor-pointer select-none",
  {
    variants: {
      intent: {
        primary: "bg-primary text-primary-foreground hover:(bg-primary/90) active:(scale-98)",
        secondary: "bg-muted text-foreground hover:(bg-muted/80) active:(scale-98)",
        ghost: "bg-transparent text-muted-foreground hover:(bg-muted text-foreground)",
        destructive: "bg-destructive text-destructive-foreground hover:(bg-destructive/90)",
      },
      size: {
        sm: "h-9 px-3 text-sm",
        md: "h-11 px-4 text-sm",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: { intent: "primary", size: "md" },
  },
)

export type ButtonVariants = VariantProps<typeof button>

// Usage:
<button type="button" class={cn(button({ intent: "primary", size: "lg" }), isBusy() && "opacity-50")}>
  {t("common.confirm")}
</button>
```

- **Tree-shaking:** Import helpers directly from submodules (`~/lib/cn`, `~/lib/cva`, `~/lib/animate`, `~/lib/haptics`) so unused libraries (such as `@formkit/auto-animate`) stay out of the main bundle.
- **UnoCSS scanning:** If you store UnoCSS class strings in plain `.ts` files (e.g. a shared `src/lib/variants.ts`), add that path to `uno.config.ts` `content.filesystem` and `content.pipeline.include` so UnoCSS scans it.

---

## 3. SolidJS 2.0, TypeScript, Biome & Rust Hygiene

- **Path alias:** Use `~/` imports (`~/lib/cn`, `~/i18n`, `~/components/...`), not deep relative `../../` paths.
- **Strict TypeScript, Biome & formatting:**
  - No `any` (`noExplicitAny: error`), no floating/misused promises (`noFloatingPromises` / `noMisusedPromises`), type-only imports (`import type { ... }`).
  - Double quotes, no semicolons (`asNeeded`), trailing commas, 2-space indent, 100-char line width (`pnpm lint` / `pnpm lint:fix`).
- **SolidJS 2.0 reactivity:**
  - Never destructure props (access `props.foo` directly, or use SolidJS 2.0 `omit`/`merge` — not removed 1.x `splitProps`/`mergeProps`).
  - In `createEffect(compute, callback)`, read all reactive signals inside `compute` (1st argument) and pass derived values into `callback` (2nd argument).
  - Do not read signals synchronously inside `onSettled` or at the top of a `<For>` item callback.
  - Wrap `ResizeObserver` callbacks that update signals in `requestAnimationFrame` (and cancel on cleanup).
  - If any SolidJS 2.0 dev diagnostic (`[STRICT_READ_UNTRACKED]`, `[EFFECT_WRITES_OWN_SOURCE]`, `[EFFECT_RELAY_TEAR]`, etc.) appears, inspect `node_modules/solid-js/skills/reactivity-diagnostics/SKILL.md` (and `solid-js/attribution` for hot scopes) and fix the root cause instead of silencing it with `untrack()`.
- **Route-resilient state:** Keep active workspace/session state in a module-level store or root provider above `<Router>` so navigating between routes does not reset user work.
- **Performance, cleanup & bundle budget:**
  - If `pnpm typecheck` grows noticeably slow (> 5s), profile immediately with `pnpm exec tsc --noEmit --diagnostics` / `--generateTrace`. Keep `src/i18n/index.tsx`'s `DotKeys<Dictionary>` instead of `ReturnType<typeof flatten<Dictionary>>`.
  - Tear down listeners, timers, `requestAnimationFrame`, observers, workers, `URL.createObjectURL`, and async Tauri `listen()` handles on cleanup.
  - Keep the initial JS entry chunk (`dist/assets/index-*.js`) under **500 kB**: lazy-load extra locales or heavy secondary views with dynamic `import()` / Solid `lazy()`.
- **Testing & Smoke Gate:**
  - Add colocated Vitest unit tests (`src/**/*.test.{ts,tsx}`) for core logic and keep `src/i18n/locales.test.ts` passing.
  - Extend `scripts/ui-smoke.mjs` (`ROUTES`, `DEFAULT_LOCALES`, Tauri IPC mocks, and `verifyAppFlows()`) as the app grows and verify with `pnpm check`.
- **Rust backend:**
  - Use `tauri::async_runtime` (not raw `tokio::spawn`).
  - Avoid `dbg!()`, `println!()`, `todo!()`, `unsafe`, and production `.unwrap()` (`Cargo.toml` enforces lints; test targets allow `.unwrap()`/`println!()` via `src-tauri/clippy.toml`).
  - Prefer streaming I/O (`BufReader`/`BufWriter`), bounded caches, and paginated/chunked IPC payloads for large files instead of reading whole files into memory.
  - Run `cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test` in `src-tauri/`.
