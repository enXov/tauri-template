import {
  defineConfig,
  presetIcons,
  presetWind4,
  transformerDirectives,
  transformerVariantGroup,
} from "unocss"

// Semantic and brand colors are defined as CSS custom properties (`--color-*`)
// in the `preflights` block below and mapped into `theme.colors` via `var(...)`.
//
// `presetWind4` uses native CSS `color-mix()` for opacity modifiers
// (`bg-primary/10`, `text-foreground/70`) and ships a modern CSS reset built in.
// Keep `LIGHT_BG` / `DARK_BG` in `public/theme-init.js` synced with
// `--color-background` so startup never flashes a mismatched background.

export default defineConfig({
  content: {
    filesystem: ["src/**/*.tsx"],
    pipeline: {
      include: [/\.(vue|svelte|[jt]sx|mdx?|astro|elm|php|phtml|marko|html)($|\?)/],
    },
  },
  presets: [
    presetWind4({
      preflights: {
        reset: true,
      },
    }),
    presetIcons({
      scale: 1.2,
      extraProperties: {
        display: "inline-block",
        "vertical-align": "middle",
      },
    }),
  ],
  transformers: [transformerVariantGroup(), transformerDirectives()],
  theme: {
    colors: {
      // Semantic tokens — theme-aware and opacity-modifier compatible
      background: "var(--color-background)",
      foreground: "var(--color-foreground)",
      muted: "var(--color-muted)",
      "muted-foreground": "var(--color-muted-foreground)",
      border: "var(--color-border)",
      input: "var(--color-input)",
      ring: "var(--color-ring)",
      primary: "var(--color-primary)",
      "primary-foreground": "var(--color-primary-foreground)",
      accent: "var(--color-accent)",
      "accent-foreground": "var(--color-accent-foreground)",
      destructive: "var(--color-destructive)",
      "destructive-foreground": "var(--color-destructive-foreground)",

      // Brand palette
      brand: {
        50: "var(--color-brand-50)",
        100: "var(--color-brand-100)",
        200: "var(--color-brand-200)",
        300: "var(--color-brand-300)",
        400: "var(--color-brand-400)",
        500: "var(--color-brand-500)",
        600: "var(--color-brand-600)",
        700: "var(--color-brand-700)",
        800: "var(--color-brand-800)",
        900: "var(--color-brand-900)",
        950: "var(--color-brand-950)",
      },
    },
  },
  preflights: [
    {
      // Native WebView defaults layered on top of presetWind4's built-in reset
      layer: "base",
      getCSS: () => `
        html, body { overscroll-behavior: none; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; background-color: var(--color-background); color: var(--color-foreground); }
        input, textarea, [contenteditable="true"], .select-text, [data-selectable="true"] { -webkit-user-select: text; user-select: text; -webkit-touch-callout: default; }
        img, a { -webkit-user-drag: none; }
        button, a, [role="button"], input, select, textarea { touch-action: manipulation; }
        @media (prefers-reduced-motion: reduce) {
          *, ::before, ::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
        }
      `,
    },
    {
      layer: "theme",
      getCSS: () => `
        :root {
          /* Light theme tokens */
          color-scheme: light;
          --color-background: hsl(0 0% 100%);
          --color-foreground: hsl(222 47% 11%);
          --color-muted: hsl(210 40% 96%);
          --color-muted-foreground: hsl(215 20% 42%);
          --color-border: hsl(214 32% 91%);
          --color-input: hsl(214 32% 91%);
          --color-ring: hsl(201 94% 34%);
          --color-primary: hsl(201 94% 34%);
          --color-primary-foreground: hsl(0 0% 100%);
          --color-accent: hsl(210 40% 96%);
          --color-accent-foreground: hsl(222 47% 11%);
          --color-destructive: hsl(0 72% 46%);
          --color-destructive-foreground: hsl(0 0% 100%);

          --color-brand-50: hsl(204 100% 97%);
          --color-brand-100: hsl(204 94% 94%);
          --color-brand-200: hsl(201 94% 86%);
          --color-brand-300: hsl(199 95% 74%);
          --color-brand-400: hsl(198 93% 60%);
          --color-brand-500: hsl(199 89% 48%);
          --color-brand-600: hsl(200 98% 39%);
          --color-brand-700: hsl(201 94% 31%);
          --color-brand-800: hsl(203 80% 25%);
          --color-brand-900: hsl(204 78% 21%);
          --color-brand-950: hsl(206 87% 17%);
        }
        .dark {
          /* Dark theme tokens */
          color-scheme: dark;
          --color-background: hsl(222 47% 11%);
          --color-foreground: hsl(210 40% 98%);
          --color-muted: hsl(217 33% 17%);
          --color-muted-foreground: hsl(215 20% 65%);
          --color-border: hsl(217 33% 20%);
          --color-input: hsl(217 33% 20%);
          --color-ring: hsl(198 93% 60%);
          --color-primary: hsl(198 93% 60%);
          --color-primary-foreground: hsl(222 47% 11%);
          --color-accent: hsl(217 33% 17%);
          --color-accent-foreground: hsl(210 40% 98%);
          --color-destructive: hsl(0 72% 65%);
          --color-destructive-foreground: hsl(222 47% 11%);

          --color-brand-50: hsl(206 87% 17%);
          --color-brand-100: hsl(204 78% 21%);
          --color-brand-200: hsl(203 80% 25%);
          --color-brand-300: hsl(201 94% 31%);
          --color-brand-400: hsl(200 98% 39%);
          --color-brand-500: hsl(198 93% 48%);
          --color-brand-600: hsl(199 95% 60%);
          --color-brand-700: hsl(198 93% 74%);
          --color-brand-800: hsl(201 94% 86%);
          --color-brand-900: hsl(204 94% 94%);
          --color-brand-950: hsl(204 100% 97%);
        }
      `,
    },
  ],
  rules: [
    // Mobile safe-area insets (Android edge-to-edge; falls back to 0px on desktop)
    // Usage: pt-safe, pb-safe, pl-safe, pr-safe, px-safe, py-safe, p-safe
    //        mt-safe, mb-safe, ml-safe, mr-safe, mx-safe, my-safe, m-safe
    //        min-h-screen-safe, h-screen-safe
    ["pt-safe", { "padding-top": "env(safe-area-inset-top, 0px)" }],
    ["pb-safe", { "padding-bottom": "env(safe-area-inset-bottom, 0px)" }],
    ["pl-safe", { "padding-left": "env(safe-area-inset-left, 0px)" }],
    ["pr-safe", { "padding-right": "env(safe-area-inset-right, 0px)" }],
    [
      "px-safe",
      {
        "padding-left": "env(safe-area-inset-left, 0px)",
        "padding-right": "env(safe-area-inset-right, 0px)",
      },
    ],
    [
      "py-safe",
      {
        "padding-top": "env(safe-area-inset-top, 0px)",
        "padding-bottom": "env(safe-area-inset-bottom, 0px)",
      },
    ],
    [
      "p-safe",
      {
        "padding-top": "env(safe-area-inset-top, 0px)",
        "padding-right": "env(safe-area-inset-right, 0px)",
        "padding-bottom": "env(safe-area-inset-bottom, 0px)",
        "padding-left": "env(safe-area-inset-left, 0px)",
      },
    ],
    ["mt-safe", { "margin-top": "env(safe-area-inset-top, 0px)" }],
    ["mb-safe", { "margin-bottom": "env(safe-area-inset-bottom, 0px)" }],
    ["ml-safe", { "margin-left": "env(safe-area-inset-left, 0px)" }],
    ["mr-safe", { "margin-right": "env(safe-area-inset-right, 0px)" }],
    [
      "mx-safe",
      {
        "margin-left": "env(safe-area-inset-left, 0px)",
        "margin-right": "env(safe-area-inset-right, 0px)",
      },
    ],
    [
      "my-safe",
      {
        "margin-top": "env(safe-area-inset-top, 0px)",
        "margin-bottom": "env(safe-area-inset-bottom, 0px)",
      },
    ],
    [
      "m-safe",
      {
        "margin-top": "env(safe-area-inset-top, 0px)",
        "margin-right": "env(safe-area-inset-right, 0px)",
        "margin-bottom": "env(safe-area-inset-bottom, 0px)",
        "margin-left": "env(safe-area-inset-left, 0px)",
      },
    ],
    [
      "min-h-screen-safe",
      {
        "min-height":
          "calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))",
      },
    ],
    [
      "h-screen-safe",
      {
        height: "calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))",
      },
    ],
  ],
  shortcuts: {
    "flex-center": "flex items-center justify-center",
    "flex-col-center": "flex flex-col items-center justify-center",
  },
})
