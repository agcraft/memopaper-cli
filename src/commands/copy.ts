import { spawn } from "child_process"
import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"
import { parseGroup, groupTag } from "../address.js"

function copyToClipboard(text: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let cmd: string
    let args: string[]

    if (process.platform === "win32") {
      cmd = "powershell"
      args = ["-noprofile", "-command", "[Console]::InputEncoding = [Text.Encoding]::UTF8; Set-Clipboard -Value ([Console]::In.ReadToEnd())"]
    } else if (process.platform === "darwin") {
      cmd = "pbcopy"
      args = []
    } else {
      cmd = "xclip"
      args = ["-selection", "clipboard"]
    }

    const proc = spawn(cmd, args, { stdio: ["pipe", "inherit", "inherit"] })

    proc.on("error", (err) => {
      reject(new Error(`Clipboard command failed: ${err.message}`))
    })

    proc.on("close", (code) => {
      if (code === 0) resolve()
      else reject(new Error(`Clipboard copy failed (exit ${code})`))
    })

    proc.stdin!.write(text, "utf8")
    proc.stdin!.end()
  })
}

export function registerCopyCommand(program: Command) {
  program
    .command("copy")
    .description("Copy the latest memo to clipboard")
    .option("-g, --group <group>", "group filter")
    .action(async (options: { group?: string }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const result = await client.list({ limit: 1, group: parseGroup(options.group) })

        if (result.data.length === 0) {
          console.error(options.group ? `No memos in ${groupTag(parseGroup(options.group)!)}` : "No memos")
          process.exitCode = 1
          return
        }

        const memo = result.data[0]
        await copyToClipboard(memo.text)
        console.log(`✓ copied to clipboard [${groupTag(memo.group)}] ${memo.id}`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to copy: ${message}`)
        process.exitCode = 1
      }
    })
}
