import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"
import { forTerminal } from "../terminal.js"
import { parseGroup, groupTag } from "../address.js"

export function registerLatestCommand(program: Command) {
  program
    .command("latest")
    .description("Get the latest memo")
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
        const result = await client.list({ group: parseGroup(options.group), limit: 1 })

        if (!result.data[0]) {
          console.error(options.group ? `No memos in ${groupTag(parseGroup(options.group)!)}` : "No memos")
          process.exitCode = 1
          return
        }

        process.stdout.write(forTerminal(result.data[0].text) + "\n")
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to fetch: ${message}`)
        process.exitCode = 1
      }
    })
}
