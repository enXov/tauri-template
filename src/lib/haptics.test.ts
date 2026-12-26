import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  impactFeedback: vi.fn(),
  notificationFeedback: vi.fn(),
  selectionFeedback: vi.fn(),
}))

vi.mock("@tauri-apps/plugin-haptics", () => mocks)

import { hapticImpact, hapticNotification, hapticSelection } from "./haptics"

describe("haptics", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("forwards impact, notification, and selection feedback calls", async () => {
    mocks.impactFeedback.mockResolvedValue({ status: "ok", data: null })
    mocks.notificationFeedback.mockResolvedValue({ status: "ok", data: null })
    mocks.selectionFeedback.mockResolvedValue({ status: "ok", data: null })

    await hapticImpact("medium")
    await hapticNotification("success")
    await hapticSelection()

    expect(mocks.impactFeedback).toHaveBeenCalledWith("medium")
    expect(mocks.notificationFeedback).toHaveBeenCalledWith("success")
    expect(mocks.selectionFeedback).toHaveBeenCalledOnce()
  })

  it("defaults impact style to light and swallows desktop/runtime errors", async () => {
    mocks.impactFeedback.mockRejectedValue(new Error("unsupported platform"))
    mocks.notificationFeedback.mockRejectedValue(new Error("unsupported platform"))
    mocks.selectionFeedback.mockRejectedValue(new Error("unsupported platform"))

    await expect(hapticImpact()).resolves.toBeUndefined()
    await expect(hapticNotification("error")).resolves.toBeUndefined()
    await expect(hapticSelection()).resolves.toBeUndefined()

    expect(mocks.impactFeedback).toHaveBeenCalledWith("light")
  })
})
