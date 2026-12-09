import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"
import { resolveUuid } from "../resolve.js"
import { parseGroup } from "../address.js"

export function registerDeleteCommand(program: Command) {
  program
    .command("delete <uuid-or-index>")
    .description("Delete a memo by UUID or 1-based index (1=latest)")
    .option("-g, --group <group>", "group filter (used with index)")
    .action(async (ref: string, options: { group?: string }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const uuid = await resolveUuid(client, ref, parseGroup(options.group))
        if (!uuid) {
          console.error(`No memo at index ${ref}`)
          process.exitCode = 1
          return
        }
        await client.delete(uuid)
        console.log(`✓ deleted (${uuid})`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to delete: ${message}`)
        process.exitCode = 1
      }
    })
}
