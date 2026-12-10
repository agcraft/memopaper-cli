import { describe, it, expect, vi } from "vitest"
import { deviceLogin, revokeSelf, LoginError } from "../src/device.js"

const START = {
  device_code: "mpd_x", user_code: "ABCD-2345", verification_uri: "https://x.test/device",
  verification_uri_complete: "https://x.test/device?code=ABCD-2345", interval: 5, expires_in: 600,
}
const res = (status: number, body: unknown) => ({ status, json: async () => body }) as Response
const err = (status: number, code: string) => res(status, { error: { code, message: code } })

function harness(responses: Response[]) {
  const f = vi.fn()
  for (const r of responses) f.mockResolvedValueOnce(r)
  let t = 0
  const sleeps: number[] = []
  const lines: string[] = []
  return {
    f, sleeps, lines,
    deps: {
      fetch: f as unknown as typeof fetch,
      sleep: async (ms: number) => { sleeps.push(ms); t += ms },
      now: () => t,
      print: (l: string) => lines.push(l),
    },
  }
}

describe("deviceLogin", () => {
  it("shows the code, polls until approved, returns the key", async () => {
    const h = harness([res(201, START), err(428, "AUTHORIZATION_PENDING"), err(428, "AUTHORIZATION_PENDING"), res(200, { api_key: "mp_new" })])
    expect(await deviceLogin("https://x.test", "box", h.deps)).toBe("mp_new")
    expect(h.lines.join("\n")).toContain("ABCD-2345")
    expect(h.lines.join("\n")).toContain("https://x.test/device")
    expect(h.sleeps).toEqual([5000, 5000, 5000])
    expect(JSON.parse(h.f.mock.calls[0]![1].body)).toEqual({ device_name: "box" })
    expect(JSON.parse(h.f.mock.calls[1]![1].body)).toEqual({ device_code: "mpd_x" })
  })

  it("adds a QR code only on a terminal wide enough for it", async () => {
    for (const [width, shown] of [[80, true], [0, false]] as const) {
      const h = harness([res(201, START), res(200, { api_key: "k" })])
      await deviceLogin("https://x.test", "box", { ...h.deps, columns: () => width })
      expect(h.lines.join("\n").includes("scan with your phone")).toBe(shown)
    }
  })

  it("backs off on slow_down", async () => {
    const h = harness([res(201, START), err(429, "SLOW_DOWN"), res(200, { api_key: "k" })])
    await deviceLogin("https://x.test", "box", h.deps)
    expect(h.sleeps).toEqual([5000, 10000])
  })

  it.each([
    ["ACCESS_DENIED", 403, /denied/],
    ["EXPIRED_TOKEN", 410, /expired/],
    ["KEY_LIMIT_EXCEEDED", 400, /10 API keys/],
  ])("%s ends the login with a clear message", async (code, status, msg) => {
    const h = harness([res(201, START), err(status, code)])
    await expect(deviceLogin("https://x.test", "box", h.deps)).rejects.toThrow(msg)
  })

  it("gives up when the code's lifetime passes", async () => {
    const pend = err(428, "AUTHORIZATION_PENDING")
    const h = harness([res(201, { ...START, expires_in: 12 }), pend, pend, pend, pend])
    await expect(deviceLogin("https://x.test", "box", h.deps)).rejects.toThrow(/Timed out/)
  })

  it("surfaces a server error on start and an unexpected poll error", async () => {
    await expect(deviceLogin("https://x.test", "b", harness([err(429, "RATE_LIMITED")]).deps)).rejects.toBeInstanceOf(LoginError)
    await expect(deviceLogin("https://x.test", "b", harness([res(201, START), err(500, "INTERNAL_ERROR")]).deps)).rejects.toThrow("INTERNAL_ERROR")
  })

  it("never prints the device_code (only the short user code)", async () => {
    const h = harness([res(201, START), res(200, { api_key: "k" })])
    await deviceLogin("https://x.test", "box", h.deps)
    expect(h.lines.join("\n")).not.toContain("mpd_x")
  })
})

describe("revokeSelf", () => {
  it("true on 204 and on 401 (already revoked)", async () => {
    expect(await revokeSelf("https://x.test", "mp_k", vi.fn().mockResolvedValue({ status: 204 }) as unknown as typeof fetch)).toBe(true)
    expect(await revokeSelf("https://x.test", "mp_k", vi.fn().mockResolvedValue({ status: 401 }) as unknown as typeof fetch)).toBe(true)
  })
  it("false on a server error or a network failure (key must stay)", async () => {
    expect(await revokeSelf("https://x.test", "mp_k", vi.fn().mockResolvedValue({ status: 500 }) as unknown as typeof fetch)).toBe(false)
    expect(await revokeSelf("https://x.test", "mp_k", vi.fn().mockRejectedValue(new Error("down")) as unknown as typeof fetch)).toBe(false)
  })
  it("sends the key as the bearer token", async () => {
    const f = vi.fn().mockResolvedValue({ status: 204 })
    await revokeSelf("https://x.test", "mp_k", f as unknown as typeof fetch)
    expect(f).toHaveBeenCalledWith("https://x.test/api/auth/logout", expect.objectContaining({ method: "POST", headers: { Authorization: "Bearer mp_k" } }))
  })
})
