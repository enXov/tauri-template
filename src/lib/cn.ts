import { type ClassValue, clsx } from "clsx"
import { unoMerge } from "unocss-merge"

/**
 * Workaround for `unocss-merge@0.10.0` misclassifying `text-base` (including
 * line-height shorthands like `text-base/6`) and arbitrary font-size utilities
 * (`text-[13px]`, `text-[0.875rem]`, `text-[clamp(...)]`, `text-[length:...]`)
 * as text colors — which silently strips `text-primary-foreground` /
 * `text-destructive-foreground` on buttons and badges.
 *
 * We temporarily shield those font-size tokens with unique numeric `text-size-*`
 * sentinels before calling `unoMerge`, preserving font-size deduplication while
 * keeping text colors intact, then restore the exact original tokens.
 */
const FONT_SIZE_UNIT_RE =
  "\\d*\\.?\\d+(?:px|rem|em|ch|ex|cap|ic|lh|rlh|vw|vh|vi|vb|vmin|vmax|svw|svh|dvw|dvh|lvw|lvh|cqw|cqh|pt|pc|mm|cm|in|%)"
const SHIELDED_FONT_SIZE_RE = new RegExp(
  `(^|\\s)((?:[a-z0-9-[\\]]+:)*!?)(text-base(?:\\/[^\\s]+)?|text-\\[(?:(?:length:|calc\\(|clamp\\(|min\\(|max\\()[^\\]]+|${FONT_SIZE_UNIT_RE})\\](?:\\/[^\\s]+)?)(?=\\s|$)`,
  "g",
)
const SENTINEL_BASE = 99900
const SENTINEL_RESTORE_RE = /\btext-size-(999\d{2,})\b/g

/**
 * Merge class names with clsx + unocss-merge.
 * Handles conditional classes and deduplication of UnoCSS utilities.
 */
export function cn(...inputs: ClassValue[]) {
  const raw = clsx(inputs)
  if (!raw.includes("text-base") && !raw.includes("text-[")) {
    return unoMerge(raw)
  }

  const originals = new Map<string, string>()
  let nextId = SENTINEL_BASE

  const shielded = raw.replace(
    SHIELDED_FONT_SIZE_RE,
    (_full, leading: string, prefix: string, token: string) => {
      const id = String(nextId++)
      originals.set(id, token)
      return `${leading}${prefix}text-size-${id}`
    },
  )

  if (originals.size === 0) {
    return unoMerge(raw)
  }

  return unoMerge(shielded).replace(
    SENTINEL_RESTORE_RE,
    (match, id: string) => originals.get(id) ?? match,
  )
}
