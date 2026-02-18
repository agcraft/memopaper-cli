import { describe, it, expect } from "vitest"
import { safeTruncate, countBytes, validateInput } from "../src/input.js"

describe("countBytes", () => {
  it("ASCII 텍스트 바이트 수 계산", () => {
    expect(countBytes("hello")).toBe(5)
  })

  it("한글 텍스트 바이트 수 계산 (3바이트/문자)", () => {
    expect(countBytes("안녕")).toBe(6)
  })

  it("혼합 텍스트 바이트 수 계산", () => {
    expect(countBytes("hi안녕")).toBe(8) // 2 + 6
  })
})

describe("safeTruncate", () => {
  it("제한 이하면 원본 반환", () => {
    expect(safeTruncate("hello", 10)).toBe("hello")
  })

  it("ASCII 텍스트 truncate", () => {
    const result = safeTruncate("hello world", 5)
    expect(countBytes(result)).toBeLessThanOrEqual(5)
    expect(result).toBe("hello")
  })

  it("한글 텍스트 truncate — 문자 중간에 잘리지 않음", () => {
    // "안녕하세요" = 15바이트, 7바이트로 자르면 "안녕" (6바이트) 까지만
    const result = safeTruncate("안녕하세요", 7)
    expect(countBytes(result)).toBeLessThanOrEqual(7)
    // 불완전한 바이트 시퀀스가 없어야 함
    expect(Buffer.from(result).toString("utf-8")).toBe(result)
  })

  it("이모지 truncate — 문자 중간에 잘리지 않음", () => {
    // 이모지는 4바이트, 3바이트로 자르면 빈 문자열
    const result = safeTruncate("😀😀", 3)
    expect(countBytes(result)).toBeLessThanOrEqual(3)
    expect(Buffer.from(result).toString("utf-8")).toBe(result)
  })
})

describe("validateInput", () => {
  it("제한 이하면 { ok: true, text } 반환", () => {
    expect(validateInput("hello", 2048)).toEqual({ ok: true, text: "hello" })
  })

  it("제한 초과면 { ok: false, bytes, maxBytes } 반환", () => {
    const result = validateInput("a".repeat(10), 5)
    expect(result).toEqual({ ok: false, bytes: 10, maxBytes: 5 })
  })
})
