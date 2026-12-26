/**
 * Re-export CVA for convenient imports.
 *
 * Usage:
 * ```ts
 * import { cva, type VariantProps } from "~/lib/cva";
 *
 * const button = cva("base-classes", {
 *   variants: {
 *     intent: {
 *       primary: "bg-primary text-primary-foreground",
 *       secondary: "bg-muted text-foreground",
 *     },
 *     size: {
 *       sm: "px-2 py-1 text-sm",
 *       md: "px-4 py-2 text-base",
 *     },
 *   },
 *   defaultVariants: {
 *     intent: "primary",
 *     size: "md",
 *   },
 * });
 * ```
 */
export { cva, type VariantProps } from "class-variance-authority"
