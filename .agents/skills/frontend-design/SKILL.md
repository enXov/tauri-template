---
name: frontend-design
description: >-
  Design and craft clean, responsive cross-platform UIs (Android, macOS, Linux,
  Windows) in Tauri v2 + SolidJS 2.0 + UnoCSS (presetWind4). Use when designing
  screens, color palettes, typography, responsive layouts, or polishing UI.
---

# Frontend Design — Cross-Platform Apps (Android, macOS, Linux, Windows)

Design every screen to feel crisp, focused, and native across compact Android screens and wide desktop windows (macOS, Linux, Windows), with full **Light and Dark mode** parity.

## 1. Ground Design in the App's Purpose

- **Primary action first:** Identify the core workflow the user opens the app for and give it clear visual hierarchy with minimal chrome.
- **App icon:** Render `<AppIcon />` (`~/components/AppIcon`, reading `/app-icon.png`) wherever the app icon appears so updating `public/app-icon.png` updates every view automatically.
- **Local fonts:** When the app benefits from a custom typeface, bundle local `.woff2` files in `public/fonts/` and declare `@font-face` in `uno.config.ts` `preflights` + `theme.font` (zero external CDN requests; CSP `font-src 'self' data:` permits local fonts).
- **Cross-platform ergonomics:**
  - Respect mobile edge-to-edge safe areas (`pt-safe`, `pb-safe`, `min-h-screen-safe`) on Android (resolves to `0px` on desktop).
  - Keep touch targets at least **44×44px** (`min-h-11 min-w-11`) on mobile layouts while providing clear hover states, focus rings, and keyboard navigation on desktop.
  - Design cleanly across mobile (`412px`), tablet/split-window (`768px`), and desktop (`1280px+`) widths.
  - Define balanced Light and Dark palettes in `uno.config.ts` (`:root` and `.dark`) and keep `public/theme-init.js` synced with `--color-background`.

## 2. Two-Pass Design Process

1. **Compact Design Plan:**
   - **Color:** Intentional semantic tokens in `uno.config.ts` (`background`, `foreground`, `muted`, `border`, `primary`, `brand-*`) with clear text/surface contrast in both Light and Dark mode.
   - **Typography:** 1–2 font families with clear scale hierarchy, comfortable body line-height, and readable line lengths (`< 80` chars).
   - **Layout:** Quick wireframe covering mobile and desktop breakpoints before coding.
   - **Focal hierarchy:** One clear primary focal area per screen; remove decorative wrappers that do not convey structure or state.
2. **Quality Check (before coding):**
   - Avoid generic template clichés (redundant card wrappers, decorative gradients, noisy badges, or staggered fade-in animations on every element).
   - Avoid duplicating panel headers when reusing desktop sidebars inside mobile sheets/drawers.

## 3. Adaptive Layout Patterns

Pick the layout structure that best fits the app's workflow:
- **Canvas + floating toolbar** for visual/media workspaces.
- **Split-view / multi-pane layout on desktop** collapsing to sheets or drawers on Android.
- **Bottom navigation on mobile (`< md`)** transitioning to a sidebar or rail on desktop (`>= md`).
- **Master-detail list + detail view** for searchable collections and items.
- **Single-stage workspace** for focused linear workflows.

**Motion & Feedback:** Use `useAutoAnimate()` (`~/lib/animate`) for list/container transitions, `animate()` for deliberate one-off reveals, and `hapticSelection()` / `hapticImpact()` (`~/lib/haptics`) on Android. Always respect `prefers-reduced-motion`.

## 4. Interface Writing & i18n

- Use plain, active-voice labels describing the exact action and outcome.
- Keep errors and empty states specific and actionable rather than vague apologies.
- Route every user-facing string through `t()` from `~/i18n` (return structured codes from Rust commands and localize in the frontend).

## 5. Verification

After UI changes:
1. Verify compliance with `.agents/rules/ui-stack.md` (`presetWind4`, semantic tokens, variant groups, `cn()`, `i-lucide-*`, `t()`, `~/` imports).
2. Run `pnpm check` (runs Biome lint, TypeScript check, Vitest, headless UI smoke gate, Vite build + bundle check, and Rust `fmt`/`clippy`/`test`).
