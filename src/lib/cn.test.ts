import { describe, expect, it } from "vitest"
import { cn } from "./cn"

describe("cn", () => {
  it("merges conditional classes and skips falsy values", () => {
    expect(cn("flex", false && "hidden", undefined, null, "items-center")).toBe("flex items-center")
  })

  it("deduplicates conflicting UnoCSS utilities keeping the last one", () => {
    expect(cn("p-2 text-sm", "p-4")).toBe("p-4 text-sm")
  })

  it("preserves text colors when merging text-base or text-base/leading", () => {
    expect(cn("bg-primary text-primary-foreground", "text-base")).toBe(
      "bg-primary text-primary-foreground text-base",
    )
    expect(cn("bg-destructive text-destructive-foreground", "text-base/6")).toBe(
      "bg-destructive text-destructive-foreground text-base/6",
    )
    expect(cn("hover:text-primary-foreground", "hover:text-base")).toBe(
      "hover:text-primary-foreground hover:text-base",
    )
  })

  it("preserves text colors when merging arbitrary font sizes", () => {
    expect(cn("text-primary-foreground", "text-[13px]")).toBe("text-primary-foreground text-[13px]")
    expect(cn("text-destructive-foreground", "text-[0.875rem]")).toBe(
      "text-destructive-foreground text-[0.875rem]",
    )
    expect(cn("text-primary-foreground", "text-[1.1em]/tight")).toBe(
      "text-primary-foreground text-[1.1em]/tight",
    )
    expect(cn("text-primary-foreground", "text-[clamp(14px,2vw,18px)]")).toBe(
      "text-primary-foreground text-[clamp(14px,2vw,18px)]",
    )
  })

  it("still deduplicates conflicting font sizes and arbitrary text colors", () => {
    expect(cn("text-sm text-primary-foreground", "text-base")).toBe(
      "text-base text-primary-foreground",
    )
    expect(cn("text-base text-primary-foreground", "text-lg")).toBe(
      "text-lg text-primary-foreground",
    )
    expect(cn("text-[13px] text-primary-foreground", "text-[15px]")).toBe(
      "text-[15px] text-primary-foreground",
    )
    expect(cn("text-sm", "md:text-base")).toBe("text-sm md:text-base")
    expect(cn("text-primary-foreground", "text-[#ffffff]")).toBe("text-[#ffffff]")
  })
})
