import { createRouter } from "@solidjs/router"
import Home from "./pages/Home"

/**
 * Application router instance.
 *
 * Define routes here as config objects. `paths` is a typed URL builder
 * inferred from the route tree (e.g. `<a href={paths()}>Home</a>`).
 */
export const Router = createRouter({
  routes: [
    { path: "/", component: Home },
    // Add more routes here as your app grows
  ],
})

export const { paths } = Router
