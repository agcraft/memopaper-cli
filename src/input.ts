import { readFileSync } from "fs"
import { createInterface } from "readline"

export function countBytes(text: string): number {
  return Buffer.byteLength(text, "utf-8")
}

export function safeTruncate(text: string, maxBytes: number): string {
  const buf = Buffer.from(text, "utf-8")
  if (buf.length <= maxBytes) return text
  // Back up while buf[end] is a UTF-8 continuation byte (0x80–0xBF)
  let end = maxBytes
  while (end > 0 && (buf[end]! & 0xc0) === 0x80) end--
  return buf.slice(0, end).toString("utf-8")
}

export type ValidateResult =
  | { ok: true; text: string }
  | { ok: false; bytes: number; maxBytes: number }

export function validateInput(text: string, maxBytes: number): ValidateResult {
  const bytes = countBytes(text)
  if (bytes <= maxBytes) return { ok: true, text }
  return { ok: false, bytes, maxBytes }
}

export async function readFromFile(filePath: string): Promise<string> {
  try {
    return readFileSync(filePath, "utf-8")
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      throw Object.assign(new Error(`File not found: ${filePath}`), { code: "NOT_FOUND" })
    }
    const message = err instanceof Error ? err.message : String(err)
    throw Object.assign(
      new Error(`Failed to read file: ${message}`),
      { code: "READ_ERROR" }
    )
  }
}

export async function readFromStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: string[] = []
    const rl = createInterface({ input: process.stdin })
    rl.on("line", (line) => chunks.push(line))
    rl.on("close", () => resolve(chunks.join("\n")))
    rl.on("error", (error) => reject(error))
  })
}

export async function promptConfirm(question: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    rl.on("error", (error) => reject(error))
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer.trim().toLowerCase() === "y")
    })
  })
}

export async function promptInput(question: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    rl.on("error", (error) => reject(error))
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer.trim())
    })
  })
}
