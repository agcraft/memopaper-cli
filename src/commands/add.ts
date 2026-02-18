import { fstatSync } from "fs"
import { Command } from "commander"
import { readConfig } from "../config.js"
import { readFromFile, readFromStdin, validateInput, safeTruncate, promptConfirm } from "../input.js"
import { MemoApiClient } from "../client.js"

function isStdinInteractive(): boolean {
  try {
    return fstatSync(0).isCharacterDevice()
  } catch {
    return process.stdin.isTTY ?? false
  }
}

export interface BuildAddTextOptions {
  text: string | undefined
  file: string | undefined
  stdinText: string | null
  maxBytes: number
}

export async function buildAddText({ text, file, stdinText, maxBytes }: BuildAddTextOptions): Promise<string | null> {
  if (file && text) throw Object.assign(new Error("--file과 텍스트 인자는 동시에 사용할 수 없습니다"), { code: "CONFLICTING_OPTIONS" })
  if (file && stdinText) throw Object.assign(new Error("stdin과 --file은 동시에 사용할 수 없습니다"), { code: "CONFLICTING_OPTIONS" })

  let content: string

  if (file) {
    content = await readFromFile(file)
  } else if (stdinText !== null) {
    content = stdinText
  } else {
    content = text ?? ""
  }

  const validation = validateInput(content, maxBytes)
  if (validation.ok) return validation.text

  const { bytes } = validation
  const confirmed = await promptConfirm(
    `파일이 ${bytes}바이트입니다 (최대 ${maxBytes}). 잘라서 저장할까요? [y/N] `
  )
  if (!confirmed) return null
  return safeTruncate(content, maxBytes)
}

export function registerAddCommand(program: Command) {
  program
    .command("add [text]")
    .description("메모 추가")
    .option("--file <path>", "파일에서 내용을 읽어 메모로 저장")
    .option("-g, --group <group>", "그룹 (기본: inbox)")
    .option("--public", "공개 메모로 저장")
    .action(async (text: string | undefined, options: { file?: string; group?: string; public?: boolean }) => {
      const config = readConfig()

      // stdin 감지: --file 또는 텍스트 인자가 있으면 stdin 무시, TTY면 stdin 무시
      const stdinText = (options.file || text || isStdinInteractive()) ? null : await readFromStdin()

      let content: string | null
      try {
        content = await buildAddText({
          text,
          file: options.file,
          stdinText,
          maxBytes: config.max_bytes,
        })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        const code = (err as { code?: string }).code
        console.error(message)
        if (code === "NOT_FOUND") { process.exitCode = 3; return }
        if (code === "CONFLICTING_OPTIONS") { process.exitCode = 4; return }
        process.exitCode = 1
        return
      }

      if (content === null) { process.exitCode = 0; return }

      if (!content.trim()) {
        console.error("메모 내용이 비어 있습니다")
        process.exitCode = 4
        return
      }

      if (!config.api_key) {
        console.error("API 키가 설정되지 않았습니다. 'memopaper init'을 실행하세요.")
        process.exitCode = 1
        return
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      try {
        const memo = await client.create({
          text: content,
          group: options.group,
          visibility: options.public ? "public" : "private",
        })
        console.log(`✓ 저장됨 [@${memo.group}] ${memo.id.slice(0, 8)}`)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`저장 실패: ${message}`)
        process.exitCode = 1
      }
    })
}
