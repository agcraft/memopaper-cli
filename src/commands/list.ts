import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient, timeLeft } from "../client.js"
import { forTerminal } from "../terminal.js"
import { parseGroup, groupTag } from "../address.js"

export function registerListCommand(program: Command) {
  program
    .command("list")
    .description("List memos")
    .option("-g, --group <group>", "group filter")
    .option("-n, --limit <number>", "max count (default: 20)", "20")
    .action(async (options: { group?: string; limit: string }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const result = await client.list({
          group: parseGroup(options.group),
          limit: parseInt(options.limit, 10),
        })

        if (result.data.length === 0) {
          console.error(options.group ? `No memos in ${groupTag(parseGroup(options.group)!)}` : "No memos")
          process.exitCode = 1
          return
        }

        for (let i = 0; i < result.data.length; i++) {
          const m = result.data[i]!
          const firstLine = m.text.split("\n", 1)[0] ?? ""
          const preview = firstLine.length > 70 ? firstLine.slice(0, 70) + "…" : firstLine
          console.log(`${i + 1}. ${groupTag(m.group)}${m.from ? " from " + m.from : ""}  ${forTerminal(preview)}  (${timeLeft(m.expires_at)})`)
        }
        console.log(`\n${result.data.length} / ${result.total} memos`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to fetch: ${message}`)
        process.exitCode = 1
      }
    })
}
