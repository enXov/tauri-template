import solid from "@solidjs/vite-plugin"
import { defineConfig } from "vitest/config"

// Strip the leading `/` from Windows `file:///C:/...` URL pathnames without requiring `@types/node`.
const srcDir = decodeURIComponent(new URL("./src", import.meta.url).pathname).replace(
  /^\/([A-Za-z]:\/)/,
  "$1",
)

export default defineConfig({
  plugins: [solid()],
  resolve: {
    alias: {
      "~": srcDir,
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
})
