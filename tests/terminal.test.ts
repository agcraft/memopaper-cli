import { describe, it, expect } from "vitest"
import { forTerminal } from "../src/terminal.js"

describe("forTerminal", () => {
  it("removes escape sequences and bidi overrides on a screen", () => {
    expect(forTerminal("a\u001b[2J\u001b]52;c;eHg=\u0007b‮c", true)).toBe("a[2J]52;c;eHg=bc")
  })

  it("keeps newlines and tabs, and turns CRLF into LF", () => {
    expect(forTerminal("a\r\n\tb", true)).toBe("a\n\tb")
  })

  it("leaves piped output untouched", () => {
    const raw = "a\u001b[31mb\r\n"
    expect(forTerminal(raw, false)).toBe(raw)
  })
})
