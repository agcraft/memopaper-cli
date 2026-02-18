import { spawn } from "child_process"
import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient } from "../client.js"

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
      reject(new Error(`클립보드 명령 실행 실패: ${err.message}`))
    })

    proc.on("close", (code) => {
      if (code === 0) resolve()
      else reject(new Error(`클립보드 복사 실패 (exit ${code})`))
    })

    proc.stdin!.write(text, "utf8")
    proc.stdin!.end()
  })
}

export function registerCopyCommand(program: Command) {
  program
    .command("copy")
    .description("마지막 메모를 클립보드에 복사")
    .option("-g, --group <group>", "그룹 (기본: inbox)")
    .action(async (options: { group?: string }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API 키가 설정되지 않았습니다. 'memopaper init'을 실행하세요.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const result = await client.list({ limit: 1, group: options.group })

        if (result.data.length === 0) {
          console.error(options.group ? `@${options.group} 그룹에 메모가 없습니다` : "메모가 없습니다")
          process.exitCode = 1
          return
        }

        const memo = result.data[0]
        await copyToClipboard(memo.text)
        console.log(`✓ 클립보드에 복사됨 [@${memo.group}] ${memo.id.slice(0, 8)}`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`복사 실패: ${message}`)
        process.exitCode = 1
      }
    })
}
