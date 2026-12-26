import solid from "@solidjs/vite-plugin"
import UnoCSS from "unocss/vite"
import { defineConfig } from "vite"
import checker from "vite-plugin-checker"

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // Order matters: UnoCSS first, then Solid, then the type/lint checker.
    UnoCSS(),
    solid(),
    checker({
      // Run `tsc --noEmit` and Biome in a worker for live dev-server diagnostics.
      // `enableBuild` is false because `pnpm build` already runs `tsc --noEmit`
      // and `pnpm lint` runs Biome — avoiding duplicate `tsc` runs during builds.
      typescript: true,
      biome: {
        command: "check",
        watchPath: "src",
        flags: "--no-errors-on-unmatched --diagnostic-level=error",
      },
      overlay: { initialIsOpen: false },
      terminal: true,
      enableBuild: false,
    }),
  ],

  // Path alias for cleaner imports: import { cn } from "~/lib/cn"
  resolve: {
    alias: {
      "~": "/src",
    },
  },

  // Vite options tailored for Tauri development
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
})
