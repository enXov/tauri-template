import { flatten, resolveTemplate, translator } from "@solid-primitives/i18n"
import {
  createContext,
  createMemo,
  createSignal,
  onSettled,
  type ParentProps,
  useContext,
} from "solid-js"
import { LOCALES } from "./locales"
import type { Dictionary } from "./locales/en"

// ─── Types ──────────────────────────────────────────────────────────────────

export type Locale = keyof typeof LOCALES

/** Recursive dot-path union of leaf keys in `Dictionary` (keeps TS inference fast). */
type DotKeys<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends Record<string, unknown>
      ? `${K}.${DotKeys<T[K]>}`
      : never
}[keyof T & string]

export type TranslationKey = DotKeys<Dictionary>
export type TranslateParams = Record<string, string | number | boolean>
export type TranslateFn = (key: TranslationKey, params?: TranslateParams) => string

// ─── Available locales ──────────────────────────────────────────────────────

export const SUPPORTED_LOCALES: { code: Locale; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  // Add new locales here as you add them to ./locales/
]

const DEFAULT_LOCALE: Locale = "en"
const STORAGE_KEY = "language"
const RTL_LOCALES = new Set(["ar", "he", "fa", "ur"])

// ─── Context ────────────────────────────────────────────────────────────────

type I18nContextValue = {
  /** The current translation function. Call as t("common.appName") */
  t: TranslateFn
  /** The current locale code */
  locale: () => Locale
  /** Change the active locale */
  setLocale: (locale: Locale) => void
}

const I18nContext = createContext<I18nContextValue>()

/**
 * Get the preferred locale, falling back to stored preference, browser language,
 * or the default locale.
 */
function detectLocale(): Locale {
  const isLocale = (value: string | null | undefined): value is Locale =>
    !!value && value in LOCALES

  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (isLocale(stored)) return stored
  } catch {
    // Ignore restricted storage errors
  }

  const browserLang = navigator.language.split("-")[0]?.toLowerCase()
  if (isLocale(browserLang)) return browserLang

  return DEFAULT_LOCALE
}

function applyDocumentLang(code: Locale) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = code
    document.documentElement.dir = RTL_LOCALES.has(code) ? "rtl" : "ltr"
  }
}

// ─── Provider ───────────────────────────────────────────────────────────────

export function I18nProvider(props: ParentProps) {
  const initialLocale = detectLocale()
  const [locale, setLocaleSignal] = createSignal<Locale>(initialLocale)

  onSettled(() => {
    applyDocumentLang(initialLocale)
  })

  // Pass an erased record to `flatten` so TS never expands `Flatten<Dictionary>`
  // while `TranslateFn` preserves strict `TranslationKey` autocomplete & safety.
  const dict = createMemo(() => {
    const active = LOCALES[locale()] as Record<string, unknown>
    return flatten(active) as Record<string, string>
  })
  const rawTranslate = translator(dict, resolveTemplate)
  const t: TranslateFn = (key, params) => rawTranslate(key, params) ?? ""

  const setLocale = (newLocale: Locale) => {
    try {
      localStorage.setItem(STORAGE_KEY, newLocale)
    } catch {
      // Ignore restricted storage errors
    }
    setLocaleSignal(newLocale)
    applyDocumentLang(newLocale)
  }

  return <I18nContext value={{ t, locale, setLocale }}>{props.children}</I18nContext>
}

// ─── Hook ───────────────────────────────────────────────────────────────────

/**
 * Use the i18n context in any component.
 *
 * ```tsx
 * const { t, locale, setLocale } = useI18n();
 * <h1>{t("common.appName")}</h1>
 * <button onClick={() => setLocale("es")}>Español</button>
 * ```
 */
export function useI18n() {
  return useContext(I18nContext)
}
