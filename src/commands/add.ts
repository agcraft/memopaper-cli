import { fstatSync } from "fs"
import { Command } from "commander"
import { readConfig } from "../config.js"
import { readFromFile, readFromStdin, validateInput, safeTruncate, countBytes, promptConfirm } from "../input.js"
import { MemoApiClient, timeLeft, type SendResult } from "../client.js"
import { parseGroup, parseUser } from "../address.js"

function isStdinInteractive(): boolean {
  try {
    return fstatSync(0).isCharacterDevice()
  } catch {
    return process.stdin.isTTY ?? false
  }
}

// Every plan accepts this much, so smaller memos need no lookup.
const SMALLEST_PLAN_LIMIT = 256 * 1024

export interface BuildAddTextOptions {
  text: string | undefined
  file: string | undefined
  stdinText: string | null
  maxBytes: number
  /** The account's per-memo limit, asked only for large input. */
  planLimit?: () => Promise<number>
}

export async function buildAddText({ text, file, stdinText, maxBytes, planLimit }: BuildAddTextOptions): Promise<string | null> {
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

  let limit = maxBytes
  if (planLimit && countBytes(content) > SMALLEST_PLAN_LIMIT) {
    // If the lookup fails, the server still enforces the limit on push.
    limit = Math.min(maxBytes, await planLimit().catch(() => maxBytes))
  }

  const validation = validateInput(content, limit)
  if (validation.ok) return validation.text

  const { bytes } = validation
  const confirmed = await promptConfirm(
    `Input is ${bytes} bytes (max ${limit}). Truncate and save? [y/N] `
  )
  if (!confirmed) return null
  return safeTruncate(content, limit)
}

/** Human-readable outcome of a push. Same wording for every "request_sent" so it never hints whether an address exists. */
export function describeSend(result: SendResult, target: { to?: string; group?: string }): { text: string; ok: boolean } {
  if (result.status === "request_sent") {
    return {
      ok: true,
      text: `✓ request sent. Nothing is delivered to ${target.to} until they approve you; the memo was not stored. Run 'memopaper push' again after they accept.`,
    }
  }
  if (result.status === "no_recipients") {
    return { ok: false, text: `Nobody in %${target.group} can receive it right now (members are full or none are active).` }
  }
  const left = timeLeft(result.expires_at)
  if (target.group) return { ok: true, text: `✓ sent to %${target.group} (${result.delivered} member${result.delivered === 1 ? "" : "s"}, ${left})` }
  if (target.to) return { ok: true, text: `✓ sent to ${target.to} (${left})` }
  return { ok: true, text: `✓ pushed [inbox] ${result.id} (${left})` }
}

export function registerAddCommand(program: Command) {
  program
    .command("push [text]")
    .alias("add")
    .description("Push a memo (text, --file, or stdin) to your other terminals, or send it to a user (--to) or group (-g)")
    .option("--file <path>", "read content from file (e.g. a .md file)")
    .option("-t, --to <user>", "send to a user: @alias or email (paid plan; they must approve you first)")
    .option("-g, --group <group>", "send to a shared group, e.g. -g deploy or -g %deploy (paid plan)")
    .action(async (text: string | undefined, options: { file?: string; to?: string; group?: string }) => {
      if (options.to && options.group) {
        console.error("Use either --to or --group, not both")
        process.exitCode = 4
        return
      }
      const target = {
        to: options.to ? parseUser(options.to) : undefined,
        group: parseGroup(options.group),
      }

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
          planLimit: config.api_key
            ? async () => (await new MemoApiClient(config.api_url, config.api_key).stats()).max_memo_bytes
            : undefined,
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
        const result = await client.create({ text: content, ...target })
        const out = describeSend(result, target)
        if (out.ok) console.log(out.text)
        else { console.error(out.text); process.exitCode = 1 }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to push: ${message}`)
        process.exitCode = 1
      }
    })
}
