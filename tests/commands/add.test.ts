import { describe, it, expect, vi } from "vitest"
import { buildAddText } from "../../src/commands/add.js"

vi.mock("../../src/input.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/input.js")>()
  return {
    ...actual,
    promptConfirm: vi.fn(),
  }
})

import * as inputModule from "../../src/input.js"

describe("buildAddText", () => {
  it("텍스트 인자를 그대로 반환", async () => {
    const result = await buildAddText({ text: "hello", file: undefined, stdinText: null, maxBytes: 2048 })
    expect(result).toBe("hello")
  })

  it("--file과 텍스트 인자 동시 사용 시 에러", async () => {
    await expect(
      buildAddText({ text: "hello", file: "./foo.txt", stdinText: null, maxBytes: 2048 })
    ).rejects.toThrow("--file and text argument cannot be used together")
  })

  it("--file과 stdin 동시 사용 시 에러", async () => {
    await expect(
      buildAddText({ text: undefined, file: "./foo.txt", stdinText: "piped", maxBytes: 2048 })
    ).rejects.toThrow("stdin and --file cannot be used together")
  })

  it("stdinText가 maxBytes 이하면 그대로 반환", async () => {
    const result = await buildAddText({ text: undefined, file: undefined, stdinText: "안녕하세요", maxBytes: 2048 })
    expect(result).toBe("안녕하세요")
  })

  it("maxBytes 초과 시 truncate 승인하면 잘린 내용 반환", async () => {
    vi.mocked(inputModule.promptConfirm).mockResolvedValueOnce(true)
    // "안녕하세요" = 15바이트, maxBytes=6 → "안녕" (6바이트)
    const result = await buildAddText({ text: "안녕하세요", file: undefined, stdinText: null, maxBytes: 6 })
    expect(result).toBe("안녕")
  })

  it("maxBytes 초과 시 truncate 거부하면 null 반환", async () => {
    vi.mocked(inputModule.promptConfirm).mockResolvedValueOnce(false)
    const result = await buildAddText({ text: "안녕하세요", file: undefined, stdinText: null, maxBytes: 6 })
    expect(result).toBeNull()
  })

  const big = "a".repeat(300 * 1024)

  it("플랜 한도가 크면 256KB 넘는 내용도 그대로 반환", async () => {
    const result = await buildAddText({ text: big, file: undefined, stdinText: null, maxBytes: 1048576, planLimit: async () => 1048576 })
    expect(result).toBe(big)
  })

  it("플랜 한도를 넘으면 그 한도로 자름", async () => {
    vi.mocked(inputModule.promptConfirm).mockResolvedValueOnce(true)
    const result = await buildAddText({ text: big, file: undefined, stdinText: null, maxBytes: 1048576, planLimit: async () => 262144 })
    expect(result).toHaveLength(262144)
  })

  it("작은 내용은 플랜 한도를 묻지 않음", async () => {
    const planLimit = vi.fn()
    await buildAddText({ text: "hi", file: undefined, stdinText: null, maxBytes: 1048576, planLimit })
    expect(planLimit).not.toHaveBeenCalled()
  })
})
