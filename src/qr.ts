import { renderUnicodeCompact } from "uqr"

const INDENT = "  "

/**
 * A QR code for a terminal, or null if the terminal is too narrow (a wrapped
 * code cannot be scanned). uqr draws the LIGHT modules with block characters,
 * so the colors are fixed to white on black to scan on any theme.
 */
export function terminalQr(url: string, columns: number): string | null {
  const lines = renderUnicodeCompact(url, { border: 2 }).split("\n")
  if (lines[0]!.length + INDENT.length > columns) return null
  return lines.map((line) => `${INDENT}\x1b[97;40m${line}\x1b[0m`).join("\n")
}
