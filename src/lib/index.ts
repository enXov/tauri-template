// Library utilities — re-export for convenience

export { animate, useAutoAnimate } from "./animate"
export { cn } from "./cn"
export { cva, type VariantProps } from "./cva"
export {
  hapticImpact,
  hapticNotification,
  hapticSelection,
  type ImpactFeedbackStyle,
  type NotificationFeedbackType,
} from "./haptics"
export type { ResolvedTheme, ThemePreference } from "./theme"
// Theme system — provider + hook
export { ThemeProvider, useTheme } from "./theme"
