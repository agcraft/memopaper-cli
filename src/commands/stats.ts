import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient, formatBytes } from "../client.js"
import { groupTag } from "../address.js"

function formatTtl(seconds: number): string {
  if (seconds % 86400 === 0) return `${seconds / 86400}d`
  if (seconds % 3600 === 0) return `${seconds / 3600}h`
  return `${Math.round(seconds / 60)}m`
}

export function registerStatsCommand(program: Command) {
  program
    .command("stats")
    .description("Show usage against your plan's quota")
    .action(async () => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const s = await client.stats()
        console.log(`Plan:    ${s.plan} (memos expire after ${formatTtl(s.ttl_seconds)})`)
        console.log(`Alias:   ${s.alias ? "@" + s.alias : "(none)"}${s.can_send_others ? "" : "  — sending to others needs a paid plan"}`)
        console.log(`Memos:   ${s.memos} / ${s.max_memos}`)
        console.log(`Received: ${s.received} / ${s.max_inbound} from others`)
        console.log(`Storage: ${formatBytes(s.bytes)} / ${formatBytes(s.max_total_bytes)}  (max ${formatBytes(s.max_memo_bytes)} per memo)`)
        for (const { group, count } of s.groups) {
          console.log(`  ${groupTag(group)}: ${count}`)
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to fetch stats: ${message}`)
        process.exitCode = 1
      }
    })
}
