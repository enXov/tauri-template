import { cn } from "~/lib/cn"

export interface AppIconProps {
  /** Fixed square display size in pixels. Omit to size via `class` utilities (defaults to `w-12 h-12`). */
  size?: number
  /** Accessible alt text; leave omitted for decorative usage. */
  alt?: string
  /** Optional extra UnoCSS utility classes. */
  class?: string
}

/**
 * Displays `/app-icon.png` (`public/app-icon.png`) at a fixed pixel size or via class utilities.
 */
export function AppIcon(props: AppIconProps) {
  const fixedStyle = () => {
    const s = props.size
    if (s === undefined) return undefined
    return {
      width: `${s}px`,
      height: `${s}px`,
    }
  }

  return (
    <img
      src="/app-icon.png"
      alt={props.alt ?? ""}
      width={props.size ?? 48}
      height={props.size ?? 48}
      decoding="async"
      draggable={false}
      aria-hidden={props.alt ? undefined : "true"}
      style={fixedStyle()}
      class={cn(
        "shrink-0 rounded-2xl object-cover select-none",
        props.size === undefined && "w-12 h-12",
        props.class,
      )}
    />
  )
}
