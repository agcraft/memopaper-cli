import { describe, it, expect, vi, beforeEach } from "vitest"

const mockFetch = vi.fn()
vi.stubGlobal("fetch", mockFetch)

import { MemoApiClient, timeLeft, formatBytes } from "../src/client.js"

const client = new MemoApiClient("http://localhost:3000", "mp_testkey")
const ID = "11111111-1111-1111-1111-111111111111"
const MEMO = {
  id: ID, text: "hi", group: "inbox", from: null, size_bytes: 2,
  created_at: "2026-12-09T00:00:00Z", expires_at: "2026-12-09T01:00:00Z",
}

function mockResponse(body: unknown, status = 200) {
  mockFetch.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

describe("MemoApiClient", () => {
  beforeEach(() => vi.clearAllMocks())

  it("create — POST /api/memos with Bearer header, no visibility", async () => {
    const sent = { status: "delivered", id: ID, delivered: 1, size_bytes: 2, expires_at: MEMO.expires_at }
    mockResponse(sent, 201)
    const res = await client.create({ text: "hi" })
    expect(res).toEqual(sent)
    const [url, init] = mockFetch.mock.calls[0]!
    expect(url).toBe("http://localhost:3000/api/memos")
    expect(init.method).toBe("POST")
    expect(init.headers.Authorization).toBe("Bearer mp_testkey")
    expect(JSON.parse(init.body)).toEqual({ text: "hi" })
  })

  it("list — GET /api/memos?group=inbox", async () => {
    mockResponse({ data: [], total: 0 })
    await client.list({ group: "inbox" })
    expect(mockFetch).toHaveBeenCalledWith(expect.stringContaining("group=inbox"), expect.any(Object))
  })

  it("surfaces server error messages (e.g. quota)", async () => {
    mockResponse({ error: { code: "QUOTA_EXCEEDED", message: "Storage quota exceeded" } }, 413)
    await expect(client.create({ text: "hi" })).rejects.toThrow("Storage quota exceeded")
  })

  it("pop — DELETE /api/memos/pop", async () => {
    mockResponse({ ...MEMO, text: "popped" })
    const memo = await client.pop("inbox")
    expect(memo.text).toBe("popped")
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/api/memos/pop?group=inbox"),
      expect.objectContaining({ method: "DELETE" })
    )
  })

  it("rejects responses missing expires_at (old server)", async () => {
    const { expires_at: _omit, ...old } = MEMO
    mockResponse(old)
    await expect(client.get(ID)).rejects.toThrow("Unexpected response format")
  })
})

describe("sending to others", () => {
  beforeEach(() => vi.clearAllMocks())

  it("sends to and group fields as given", async () => {
    mockResponse({ status: "request_sent" }, 202)
    const res = await client.create({ text: "hi", to: "@alice" })
    expect(res).toEqual({ status: "request_sent" })
    expect(JSON.parse(mockFetch.mock.calls[0]![1].body)).toEqual({ text: "hi", to: "@alice" })
  })

  it("rejects an unknown status (old or wrong server)", async () => {
    mockResponse({ status: "weird" })
    await expect(client.create({ text: "hi" })).rejects.toThrow("Unexpected response format")
  })

  it("accepts memos that carry a sender", async () => {
    mockResponse({ ...MEMO, from: "@bob", group: "deploy" })
    expect((await client.get(ID)).from).toBe("@bob")
  })

  it("rejects a memo with a malformed 'from'", async () => {
    mockResponse({ ...MEMO, from: 5 })
    await expect(client.get(ID)).rejects.toThrow("Unexpected response format")
  })

  it("group calls encode the name and use the right verbs", async () => {
    for (let i = 0; i < 5; i++) mockResponse({}, 204)
    await client.acceptInvite("a/b")
    await client.leave("deploy")
    await client.deleteGroup("deploy")
    await client.kick("deploy", "@x")
    await client.respondContact("c1", "block")
    expect(mockFetch.mock.calls.map((c) => [c[0].replace("http://localhost:3000/api", ""), c[1].method])).toEqual([
      ["/groups/a%2Fb/accept", "POST"],
      ["/groups/deploy/leave", "POST"],
      ["/groups/deploy", "DELETE"],
      ["/groups/deploy/members", "DELETE"],
      ["/contacts/c1", "PATCH"],
    ])
    expect(JSON.parse(mockFetch.mock.calls[3]![1].body)).toEqual({ user: "@x" })
  })

  it("invite code response is passed through", async () => {
    mockResponse({ code: "mpg_x", expires_at: "t", max_uses: 1 }, 201)
    expect((await client.createCode("deploy", { max_uses: 1 })).code).toBe("mpg_x")
  })
})

describe("timeLeft", () => {
  const now = Date.parse("2026-12-09T00:00:00Z")
  it.each([
    ["2026-12-09T00:00:30Z", "expiring"],
    ["2026-12-09T00:59:00Z", "59m left"],
    ["2026-12-09T03:00:00Z", "3h left"],
    ["2026-12-16T00:00:00Z", "7d left"],
  ])("%s -> %s", (iso, expected) => {
    expect(timeLeft(iso, now)).toBe(expected)
  })
})

describe("formatBytes", () => {
  it("formats B, KB, MB", () => {
    expect(formatBytes(512)).toBe("512 B")
    expect(formatBytes(262144)).toBe("256.0 KB")
    expect(formatBytes(1048576)).toBe("1.00 MB")
  })
})
