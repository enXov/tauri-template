import type { RouteSectionProps } from "@solidjs/router"
import { useI18n } from "~/i18n"
import { useTheme } from "~/lib/theme"

/**
 * Root layout component.
 * Wraps all pages and provides the shared app shell.
 *
 * `props.children` is the matched route component rendered by the Router.
 */
function App(props: RouteSectionProps) {
  const { t } = useI18n()
  const { theme, setTheme } = useTheme()

  const cycleTheme = () => {
    const next = theme() === "light" ? "dark" : theme() === "dark" ? "system" : "light"
    setTheme(next)
  }

  return (
    <div class="flex min-h-dvh flex-col bg-background text-foreground pt-safe pb-safe">
      <header class="flex justify-end px-4 py-2">
        <button
          type="button"
          onClick={cycleTheme}
          aria-label={t("theme.toggle")}
          class="cursor-pointer rounded-lg border border-border bg-background px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-muted"
        >
          {t(`theme.${theme()}`)}
        </button>
      </header>
      <main class="flex flex-1 flex-col">{props.children}</main>
    </div>
  )
}

export default App
