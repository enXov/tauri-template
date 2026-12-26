/**
 * Base English translations.
 * Add all your strings here. Other locale files should mirror this structure.
 */
const en = {
  common: {
    appName: "My Tauri App",
    loading: "Loading...",
    error: "Something went wrong",
    retry: "Retry",
    cancel: "Cancel",
    save: "Save",
    delete: "Delete",
    confirm: "Confirm",
    back: "Back",
    next: "Next",
    done: "Done",
    settings: "Settings",
  },
  theme: {
    light: "Light",
    dark: "Dark",
    system: "System",
    toggle: "Cycle theme",
  },
  home: {
    title: "Welcome",
    subtitle: "Your app is ready. Start building!",
    greetButton: "Greet",
    greetPlaceholder: "Enter a name...",
  },
  // Add more sections as your app grows:
  // settings: { ... },
} as const

export default en

/**
 * The shape of the dictionary, derived from the English source of truth.
 * Use this type for all other locale files.
 *
 * `as const` above gives `typeof en` narrow string-literal types, which would
 * force every other locale to use the literal English strings. We widen each
 * leaf to `string` so locale files can supply their own translations.
 */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? Widen<U>[]
    : T extends object
      ? { [K in keyof T]: Widen<T[K]> }
      : T

export type Dictionary = Widen<typeof en>
