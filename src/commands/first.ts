import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"

export function registerFirstCommand(program: Command) {
  program
    .command("first")
    .description("가장 오래된 메모 조회")
    .option("-g, --group <group>", "그룹 필터")
    .action(async (options: { group?: string }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API 키가 설정되지 않았습니다. 'memopaper init'을 실행하세요.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const memo = await client.first(options.group)

        if (!memo) {
          console.error(options.group ? `@${options.group} 그룹에 메모가 없습니다` : "메모가 없습니다")
          process.exitCode = 1
          return
        }

        process.stdout.write(memo.text + "\n")
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`조회 실패: ${message}`)
        process.exitCode = 1
      }
    })
}
