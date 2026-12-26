import { flatten } from "@solid-primitives/i18n"
import { describe, expect, it } from "vitest"
import { LOCALES } from "./locales"

describe("i18n locales parity", () => {
  const enFlat = flatten(LOCALES.en as Record<string, unknown>)
  const enKeys = Object.keys(enFlat).sort()

  it("every exported locale matches en keys with non-empty strings", () => {
    const entries = Object.entries(LOCALES)
    expect(entries.length).toBeGreaterThan(0)

    for (const [code, dict] of entries) {
      const flat = flatten(dict as Record<string, unknown>)
      const keys = Object.keys(flat).sort()

      expect(keys, `Locale "${code}" key mismatch with en`).toEqual(enKeys)

      for (const [key, value] of Object.entries(flat)) {
        if (typeof value === "string") {
          expect(value.trim().length, `Empty translation "${key}" in "${code}"`).toBeGreaterThan(0)
        }
      }
    }
  })
})
