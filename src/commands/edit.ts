import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"
import { resolveUuid } from "../resolve.js"

export function registerEditCommand(program: Command) {
  program
    .command("edit <uuid-or-index> <text>")
    .description("Edit a memo's text by UUID or 1-based index (1=latest)")
    .option("-g, --group <group>", "group filter (used with index)")
    .action(async (ref: string, text: string, options: { group?: string }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const uuid = await resolveUuid(client, ref, options.group)
        if (!uuid) {
          console.error(`No memo at index ${ref}`)
          process.exitCode = 1
          return
        }
        const memo = await client.edit(uuid, text)
        console.log(`✓ updated [@${memo.group}] ${memo.id.slice(0, 8)}`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to edit: ${message}`)
        process.exitCode = 1
      }
    })
}
