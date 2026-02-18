import { describe, it, expect, vi, beforeEach } from "vitest"

const mockFetch = vi.fn()
vi.stubGlobal("fetch", mockFetch)

import { MemoApiClient } from "../src/client.js"

const client = new MemoApiClient("http://localhost:3000", "mp_testkey")

function mockResponse(body: unknown, status = 200) {
  mockFetch.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

describe("MemoApiClient", () => {
  beforeEach(() => vi.clearAllMocks())

  it("create — POST /api/memos + Bearer 헤더", async () => {
    mockResponse({ id: "uuid1", text: "hi", group: "inbox", visibility: "private", created_at: "2026-01-01" })
    const memo = await client.create({ text: "hi" })
    expect(memo.text).toBe("hi")
    expect(mockFetch).toHaveBeenCalledWith(
      "http://localhost:3000/api/memos",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer mp_testkey" }),
      })
    )
  })

  it("list — GET /api/memos?group=inbox", async () => {
    mockResponse({ data: [], total: 0 })
    await client.list({ group: "inbox" })
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("group=inbox"),
      expect.any(Object)
    )
  })

  it("API 에러 시 Error throw", async () => {
    mockResponse({ error: { code: "UNAUTHORIZED", message: "인증 필요" } }, 401)
    await expect(client.create({ text: "hi" })).rejects.toThrow("인증 필요")
  })

  it("pop — DELETE /api/memos/pop", async () => {
    mockResponse({ id: "uuid1", text: "popped" })
    const memo = await client.pop("inbox")
    expect(memo.text).toBe("popped")
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/memos/pop"),
      expect.objectContaining({ method: "DELETE" })
    )
  })
})
