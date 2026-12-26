import autoAnimate, { type AutoAnimateOptions } from "@formkit/auto-animate"
import { createEffect, createSignal } from "solid-js"

/**
 * SolidJS directive for AutoAnimate.
 *
 * Usage:
 * ```tsx
 * import { useAutoAnimate } from "~/lib/animate";
 *
 * // As a ref callback
 * const [setParent] = useAutoAnimate();
 * <ul ref={setParent}>...</ul>
 *
 * // With options
 * const [setParent] = useAutoAnimate({ duration: 250, easing: "ease-in-out" });
 * ```
 */
export function useAutoAnimate(options?: Partial<AutoAnimateOptions>): [(el: HTMLElement) => void] {
  const [el, setEl] = createSignal<HTMLElement>()

  createEffect(el, (node) => {
    if (!node) return undefined
    const controller = autoAnimate(node, options)
    // autoAnimate returns an AnimationController
    return () => {
      // Destroy observers, timers, and global parent registration to prevent detached DOM leaks
      if (controller && typeof controller.destroy === "function") {
        controller.destroy()
      } else if (controller && typeof controller.disable === "function") {
        controller.disable()
      }
    }
  })

  const setRef = (node: HTMLElement) => {
    setEl(node)
  }

  return [setRef]
}

/**
 * Lightweight Web Animations API helper for custom one-off animations.
 *
 * Usage:
 * ```ts
 * import { animate } from "~/lib/animate";
 *
 * animate(el, [
 *   { opacity: 0, transform: "translateY(10px)" },
 *   { opacity: 1, transform: "translateY(0)" },
 * ], { duration: 300, easing: "ease-out" });
 * ```
 */
export function animate(
  el: Element,
  keyframes: Keyframe[],
  options?: KeyframeAnimationOptions,
): Animation {
  const reducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  return el.animate(keyframes, {
    duration: 200,
    easing: "ease-out",
    fill: "forwards",
    ...options,
    ...(reducedMotion ? { duration: 0 } : {}),
  })
}
