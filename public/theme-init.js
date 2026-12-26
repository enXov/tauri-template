// Anti-FOUC: applies the chosen theme class, background color, and theme-color meta
// synchronously before the CSS/JS bundle loads so dark-mode users never see a white flash.
// Keep LIGHT_BG / DARK_BG synced with `--color-background` in `uno.config.ts`.
;(() => {
  const STORAGE_KEY = "theme"
  const DARK_CLASS = "dark"
  const LIGHT_BG = "hsl(0 0% 100%)"
  const DARK_BG = "hsl(222 47% 11%)"
  const LIGHT_META = "#ffffff"
  const DARK_META = "#0f1729"
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    const pref = stored === "light" || stored === "dark" || stored === "system" ? stored : "system"
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches
    const isDark = pref === "dark" || (pref === "system" && prefersDark)
    const root = document.documentElement
    if (isDark) root.classList.add(DARK_CLASS)
    root.style.colorScheme = isDark ? "dark" : "light"
    root.style.backgroundColor = isDark ? DARK_BG : LIGHT_BG
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute("content", isDark ? DARK_META : LIGHT_META)
  } catch {
    // localStorage may be unavailable in restricted WebView modes;
    // ThemeProvider resolves the active theme after mount.
  }
})()
