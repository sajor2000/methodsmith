import { describe, expect, test } from "bun:test"
import { normalizeName, sanitizeDescription, uniqueName } from "../src/converters/shared"

describe("converter shared helpers", () => {
  test("normalizeName flattens separators and trims punctuation", () => {
    expect(normalizeName("  workflows:Plan/Sub  ")).toBe("workflows-plan-sub")
    expect(normalizeName("foo___bar--baz!")).toBe("foo___bar-baz")
    expect(normalizeName("   ---   ")).toBe("item")
  })

  test("uniqueName appends numeric suffixes on collision", () => {
    const used = new Set<string>()
    expect(uniqueName("plan", used)).toBe("plan")
    expect(uniqueName("plan", used)).toBe("plan-2")
    expect(uniqueName("plan", used)).toBe("plan-3")
  })

  test("sanitizeDescription normalizes whitespace and truncates with ellipsis", () => {
    expect(sanitizeDescription("  hello\n\tworld  ", 20)).toBe("hello world")
    expect(sanitizeDescription("a".repeat(20), 10)).toBe("aaaaaaa...")
  })
})
