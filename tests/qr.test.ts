import { describe, it, expect } from "vitest"
import { encode } from "uqr"
import { terminalQr } from "../src/qr.js"

const URL = "https://memopaper.dev/device?code=ABCD-2345"

describe("terminalQr", () => {
  it("draws exactly the modules of the code: block = light", () => {
    const rows = terminalQr(URL, 80)!.split("\n").map((l) => l.replace(/\x1b\[[0-9;]*m/g, "").slice(2))
    const { data, size } = encode(URL, { border: 2 })
    // each character holds two rows: [top is light, bottom is light]
    const light: Record<string, [boolean, boolean]> = { "█": [true, true], "▀": [true, false], "▄": [false, true], " ": [false, false] }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        expect(!light[rows[y >> 1]![x]!]![y % 2]).toBe(data[y]![x])
      }
    }
  })

  it("forces white on black so light themes do not invert it", () => {
    for (const line of terminalQr(URL, 80)!.split("\n")) expect(line).toContain("\x1b[97;40m")
  })

  it("returns null when it would wrap", () => {
    expect(terminalQr(URL, 30)).toBeNull()
  })
})
