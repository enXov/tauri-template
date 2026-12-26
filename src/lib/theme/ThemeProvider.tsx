import { createContext, createSignal, onSettled, type ParentProps, useContext } from "solid-js"

// ─── Types ──────────────────────────────────────────────────────────────────

/** User's stored intent — "system" follows the OS preference. */
export type ThemePreference = "light" | "dark" | "system"
/** The actual rendered theme, after resolving "system" against the OS. */
export type ResolvedTheme = "light" | "dark"

type ThemeContextValue = {
  /** The user's stored preference. */
  theme: () => ThemePreference
  /** The effective theme currently applied to <html>. */
  resolvedTheme: () => ResolvedTheme
  /** Set an explicit preference. "system" follows the OS. */
  setTheme: (theme: ThemePreference) => void
}

// ─── Constants ──────────────────────────────────────────────────────────────

const STORAGE_KEY = "theme"
const DARK_CLASS = "dark"

// ─── Context ────────────────────────────────────────────────────────────────

const ThemeContext = createContext<ThemeContextValue>()

// ─── Helpers ────────────────────────────────────────────────────────────────

function getStoredPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === "light" || stored === "dark" || stored === "system") return stored
  } catch {
    // Ignore restricted storage errors
  }
  return "system"
}

function getSystemTheme(): ResolvedTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === "system" ? getSystemTheme() : preference
}

function applyTheme(theme: ResolvedTheme) {
  const root = document.documentElement
  root.classList.toggle(DARK_CLASS, theme === "dark")
  root.style.colorScheme = theme
  // Release the pre-CSS background color set by theme-init.js so UnoCSS tokens take over.
  root.style.removeProperty("background-color")

  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    const bg = getComputedStyle(root).backgroundColor
    if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      meta.setAttribute("content", bg)
    }
  }
}

// ─── Provider ───────────────────────────────────────────────────────────────

export function ThemeProvider(props: ParentProps) {
  const initialPreference = getStoredPreference()
  const initialResolved = resolveTheme(initialPreference)
  const [theme, setThemeSignal] = createSignal<ThemePreference>(initialPreference)
  const [resolvedTheme, setResolvedTheme] = createSignal<ResolvedTheme>(initialResolved)

  // Apply initial theme and subscribe to OS preference changes while in "system" mode
  onSettled(() => {
    applyTheme(initialResolved)

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const onSystemChange = () => {
      if (theme() === "system") {
        const next: ResolvedTheme = getSystemTheme()
        setResolvedTheme(next)
        applyTheme(next)
      }
    }
    mediaQuery.addEventListener("change", onSystemChange)

    return () => {
      mediaQuery.removeEventListener("change", onSystemChange)
    }
  })

  const setTheme = (next: ThemePreference) => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Ignore restricted storage errors
    }
    setThemeSignal(next)
    const resolved: ResolvedTheme = resolveTheme(next)
    setResolvedTheme(resolved)
    applyTheme(resolved)
  }

  return <ThemeContext value={{ theme, resolvedTheme, setTheme }}>{props.children}</ThemeContext>
}

// ─── Hook ───────────────────────────────────────────────────────────────────

/**
 * Use the theme context in any component.
 *
 * ```tsx
 * const { theme, resolvedTheme, setTheme } = useTheme();
 * <button onClick={() => setTheme("dark")}>...</button>
 * <span>{resolvedTheme()}</span>
 * ```
 */
export function useTheme() {
  return useContext(ThemeContext)
}
