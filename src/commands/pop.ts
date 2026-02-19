import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"

export function registerPopCommand(program: Command) {
  program
    .command("pop")
    .description("Get and delete the latest memo")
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
        const memo = await client.pop(options.group)
        process.stdout.write(memo.text + "\n")
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to pop: ${message}`)
        process.exitCode = 1
      }
    })
}
