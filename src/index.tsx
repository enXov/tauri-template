/* @refresh reload */

// UnoCSS virtual import — load styles before components evaluate to prevent dev FOUC
import "virtual:uno.css"

import { render } from "@solidjs/web"
import App from "./App"
import { I18nProvider } from "./i18n"
import { ThemeProvider } from "./lib/theme"
import { Router } from "./router"

render(
  () => (
    <I18nProvider>
      <ThemeProvider>
        <Router>{(props) => <App {...props} />}</Router>
      </ThemeProvider>
    </I18nProvider>
  ),
  document.getElementById("root") as HTMLElement,
)
