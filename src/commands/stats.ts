import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"

export function registerStatsCommand(program: Command) {
  program
    .command("stats")
    .description("Show memo count by group")
    .action(async () => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const stats = await client.stats()
        console.log(`Total: ${stats.total}`)
        for (const { group, count } of stats.groups) {
          console.log(`  @${group}: ${count}`)
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to fetch stats: ${message}`)
        process.exitCode = 1
      }
    })
}
