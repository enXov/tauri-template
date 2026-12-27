---
name: frontend-design
description: >-
  Guidance for distinctive, intentional visual design when building new UI or
  reshaping an existing one in Tauri v2 + SolidJS 2.0 + UnoCSS (presetWind4)
  across Android, macOS, Linux, and Windows. Helps with aesthetic direction,
  typography, custom SVG visuals, microcopy, and avoiding templated defaults.
---

# Frontend Design

Approach this as the design lead at a design studio known for giving every product a distinct visual identity that is not mistaken for anyone else's. Reject cliché or templated defaults: make deliberate, opinionated choices about palette, typography, and layout that belong specifically to this app's subject matter across **Android, macOS, Linux, and Windows**, with full **Light and Dark mode** parity.

## 1. Ground Designs in the Subject Matter

If the brief does not clearly identify the product's subject matter, audience, and primary job, establish them first and confirm with the user. Every strong visual decision comes from the subject's real world, materials, and vernacular — an interface for musicians or kids looks and feels fundamentally different from a developer tool or financial analyzer. Build with real domain content throughout instead of filler.

## 2. Design Principles

- **Lead with the core experience:** Open with the most characteristic element of the product's world in whatever form serves it best — an interactive workspace, a visual canvas, live data, a crisp primary action, or bold typography. A big stat card with a small label and a gradient accent is a generic default; only use it when it genuinely fits.
- **Typography carries personality:** Use one deliberate font family or two clearly distinct families rather than reaching for default stacks on every project. Set an intentional type scale (following *The Elements of Typographic Style*) with purposeful weights, tracking, and spacing so headlines act as an active design element.
  - Bundle local `.woff2` files in `public/fonts/` and declare `@font-face` (`font-weight: 100 900` for variable fonts, `font-display: swap`) in `uno.config.ts` `preflights` + `theme.font` — zero external CDN dependency (CSP `font-src 'self' data:` permits local fonts).
  - Default to line lengths under **80 characters**; serif body text can run slightly longer and benefits from slightly more line-height than sans-serif.
  - Avoid common generated-UI typographic tells: accenting a single word in a headline with italic/bold/color, using ALL-CAPS for routine labels, or stacking unnecessary eyebrow labels above headings.
- **Icons, illustrations & custom SVGs:**
  - Use `i-lucide-*` (`@unocss/preset-icons`) for standard UI chrome and `<AppIcon />` (`~/components/AppIcon` → `/app-icon.png`) wherever the app icon appears.
  - Feel free to craft crisp **inline domain SVGs** (custom diagrams, empty-state artwork, technical glyphs, waveforms, emblems, or visual controls) or add another `@iconify-json/*` pack whenever Lucide alone would make the interface feel generic.
- **Visual structure is information:** Outlines, borders, dividers, eyebrows, and labels should encode real hierarchy or state, never mere decoration. Only use numbered markers (`01 / 02 / 03`) when the content is genuinely sequential (a stepped flow or timeline).
- **Motion with restraint:** Use non-user-triggered motion sparingly — a single orchestrated entrance lands better than scattered fade-and-slide-up animations on every section or hover lifts on every card. Motion that responds to user action (opening, expanding, reordering via `useAutoAnimate()` / `animate()` from `~/lib/animate`, plus tactile `hapticSelection()`/`hapticImpact()` on Android) is welcome when it clarifies what changed. Always respect `prefers-reduced-motion`.
- **Cross-platform ergonomics (Android, macOS, Linux, Windows):**
  - Respect mobile edge-to-edge safe areas (`pt-safe`, `pb-safe`, `min-h-screen-safe`) on Android (resolves to `0px` on desktop).
  - Keep touch targets at least **44×44px** (`min-h-11 min-w-11`) on mobile while providing crisp hover states, visible keyboard focus rings, and keyboard navigation on desktop.
  - Design cleanly from compact mobile (`412px`) through split/tablet (`768px`) to wide desktop windows (`1280px+`).
  - Define curated, balanced Light and Dark palettes in `uno.config.ts` (`:root` and `.dark` `--color-*` tokens) and keep `public/theme-init.js` synced with `--color-background` — never lazily invert light colors.

## 3. Process: Plan, Critique Against the Brief, Build

For calibration, generic AI-generated interfaces tend to cluster around these default habits:
1. Warm cream background (`#F4F1EA`) + high-contrast serif display + terracotta/warm-clay accent (`#D97757`).
2. Near-black background with a single bright acid-green or vermilion accent.
3. Broadsheet layout with hairline rules, zero border-radius, and dense newspaper columns.
4. The SaaS-card kit: everything chopped into identical rounded cards with one border-radius regardless of hierarchy, uniform soft grey shadows (`rgba(0,0,0,.1)`), and decorative gradient washes.
5. Generic template chrome regardless of subject: tracked-out ALL-CAPS eyebrow labels above every heading, middle-dot meta strings (`A · B · C`), `WORD — fragment` labels with spaced em dashes, tinted near-black (`#0B0B0B`, `#111`) standing in for black, monospace micro-labels everywhere, and `→` appended to every button or link.

Any of these traits is fine when the brief explicitly asks for it — the brief's own direction always wins. Where an axis is left open, spend that freedom intentionally on choices rooted in the app's subject instead of defaulting to the list above.

**Work in two passes before writing JSX:**
1. **Compact Design Plan:**
   - **Color:** 4–6 named colors mapped cleanly into `uno.config.ts` semantic tokens (`background`, `foreground`, `muted`, `border`, `primary`, `brand-*`) for both Light and Dark themes.
   - **Type:** Chosen font families, roles, and hierarchy.
   - **Layout:** One-sentence layout concept + ASCII wireframes for mobile and desktop, including explicit alignment guidance (left-aligned, centered, split, etc.). Choose the workspace structure that genuinely fits the app (canvas + floating toolbar, desktop split-view collapsing to mobile sheets, mobile bottom nav / desktop rail, master-detail, or focused single-stage layout).
   - **Principles:** What makes this interface unmistakably built for this app.
2. **Critique & Revise Before Coding:**
   - Review the plan against the brief: if any piece reads like a generic default you would produce for any unrelated app, revise it and note what changed and why before writing code.
   - Watch UnoCSS / CSS class specificity and avoid duplicating panel headers when reusing desktop sidebars inside mobile sheets or drawers.

## 4. Restraint & Self-Critique

Spend boldness in **one** focal place, keep everything around it quiet and disciplined, and cut decoration that does not serve the user. Build to a solid quality floor without announcing it: responsive down to mobile, visible keyboard focus, reduced motion respected, legible contrast, and cohesive palettes. Apply Chanel's rule before wrapping up: look at the finished screen (take screenshots if your environment supports it) and remove one unnecessary accessory.

## 5. Writing in Design (Microcopy & i18n)

Words exist in an interface to help people understand and act — bring the same restraint to copy as to layout and color:
- **Write from the user's perspective:** Name things in plain language users understand (*"Notifications"*, not *"Webhook config"*). Clarity always beats cleverness.
- **Active voice & consistent vocabulary:** Every action says exactly what happens (*"Save changes"*, not *"Submit"*), and its confirmation matches (*"Changes saved"*). Keep terminology consistent across the entire flow.
- **Errors & empty states as direction, not mood:** Explain plainly what went wrong and how to fix it — never apologize vaguely or expose raw technical jargon. Treat empty screens as clear invitations to take the first action.
- **Tone & localization:** Use plain verbs, conversational sentence case, zero filler, and route **every** user-facing string through `t()` from `~/i18n` (return structured codes from Rust commands and localize them in the frontend).

## 6. Verification

After UI changes:
1. Verify compliance with `.agents/rules/ui-stack.md` (`presetWind4`, semantic tokens, variant groups, `cn()`, `i-lucide-*` / clean domain SVGs, `t()`, `~/` imports).
2. Run `pnpm check` (Biome lint, TypeScript check, Vitest, headless Chrome/Edge Android + Desktop UI smoke gate, Vite build + bundle check, and Rust `fmt`/`clippy`/`test`).
