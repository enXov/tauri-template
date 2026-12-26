import {
  type ImpactFeedbackStyle,
  impactFeedback,
  type NotificationFeedbackType,
  notificationFeedback,
  selectionFeedback,
} from "@tauri-apps/plugin-haptics"

export type { ImpactFeedbackStyle, NotificationFeedbackType }

/**
 * Trigger a native mobile impact haptic (Android; no-op on desktop/web).
 */
export async function hapticImpact(style: ImpactFeedbackStyle = "light"): Promise<void> {
  try {
    await impactFeedback(style)
  } catch {
    // Graceful no-op outside mobile runtimes
  }
}

/**
 * Trigger a native mobile notification haptic (Android; no-op on desktop/web).
 */
export async function hapticNotification(type: NotificationFeedbackType): Promise<void> {
  try {
    await notificationFeedback(type)
  } catch {
    // Graceful no-op outside mobile runtimes
  }
}

/**
 * Trigger a native mobile selection haptic for pickers, tabs, and toggles
 * (Android; no-op on desktop/web).
 */
export async function hapticSelection(): Promise<void> {
  try {
    await selectionFeedback()
  } catch {
    // Graceful no-op outside mobile runtimes
  }
}
