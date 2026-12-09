import { fstatSync } from "fs"
import { Command } from "commander"
import { readConfig } from "../config.js"
import { readFromFile, readFromStdin, validateInput, safeTruncate, promptConfirm } from "../input.js"
import { MemoApiClient, timeLeft } from "../client.js"

function isStdinInteractive(): boolean {
  try {
    return fstatSync(0).isCharacterDevice()
  } catch {
    return process.stdin.isTTY ?? false
  }
}

export interface BuildAddTextOptions {
  text: string | undefined
  file: string | undefined
  stdinText: string | null
  maxBytes: number
}

export async function buildAddText({ text, file, stdinText, maxBytes }: BuildAddTextOptions): Promise<string | null> {
  if (file && text) throw Object.assign(new Error("--file and text argument cannot be used together"), { code: "CONFLICTING_OPTIONS" })
  if (file && stdinText) throw Object.assign(new Error("stdin and --file cannot be used together"), { code: "CONFLICTING_OPTIONS" })

  let content: string

  if (file) {
    content = await readFromFile(file)
  } else if (stdinText !== null) {
    content = stdinText
  } else {
    content = text ?? ""
  }

  const validation = validateInput(content, maxBytes)
  if (validation.ok) return validation.text

  const { bytes } = validation
  const confirmed = await promptConfirm(
    `Input is ${bytes} bytes (max ${maxBytes}). Truncate and save? [y/N] `
  )
  if (!confirmed) return null
  return safeTruncate(content, maxBytes)
}

export function registerAddCommand(program: Command) {
  program
    .command("push [text]")
    .alias("add")
    .description("Push a memo (text, --file, or stdin) for your other terminals to pop")
    .option("--file <path>", "read content from file (e.g. a .md file)")
    .option("-g, --group <group>", "group (default: inbox; other groups need a paid plan)")
    .action(async (text: string | undefined, options: { file?: string; group?: string }) => {
      const config = readConfig()

      // stdin detection: skip stdin if --file or text arg is given, or if TTY
      const stdinText = (options.file || text || isStdinInteractive()) ? null : await readFromStdin()

      let content: string | null
      try {
        content = await buildAddText({
          text,
          file: options.file,
          stdinText,
          maxBytes: config.max_bytes,
        })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        const code = (err as { code?: string }).code
        console.error(message)
        if (code === "NOT_FOUND") { process.exitCode = 3; return }
        if (code === "CONFLICTING_OPTIONS") { process.exitCode = 4; return }
        process.exitCode = 1
        return
      }

      if (content === null) { process.exitCode = 0; return }

      if (!content.trim()) {
        console.error("Memo content is empty")
        process.exitCode = 4
        return
      }

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const memo = await client.create({ text: content, group: options.group })
        console.log(`✓ pushed [@${memo.group}] ${memo.id} (${timeLeft(memo.expires_at)})`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to push: ${message}`)
        process.exitCode = 1
      }
    })
}
