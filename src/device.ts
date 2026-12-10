// Device login client (OAuth Device Authorization Grant, RFC 8628 style).
import { terminalQr } from "./qr.js"

export interface DeviceStart {
  device_code: string
  user_code: string
  verification_uri: string
  verification_uri_complete: string
  interval: number
  expires_in: number
}

export class LoginError extends Error {}

interface Deps {
  fetch: typeof fetch
  sleep: (ms: number) => Promise<void>
  now: () => number
  print: (line: string) => void
  /** Width of the screen; 0 when output is not a terminal (no QR code). */
  columns: () => number
}

const defaultDeps: Deps = {
  fetch: (...a) => fetch(...a),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: () => Date.now(),
  print: (l) => console.log(l),
  columns: () => (process.stdout.isTTY ? process.stdout.columns : 0),
}

async function post(d: Deps, base: string, path: string, body: unknown) {
  const res = await d.fetch(`${base}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: { code?: string; message?: string } }
  return { status: res.status, json }
}

/** Runs the whole flow and returns the new API key. */
export async function deviceLogin(base: string, deviceName: string, overrides: Partial<Deps> = {}): Promise<string> {
  const d = { ...defaultDeps, ...overrides }

  const start = await post(d, base, "/auth/device", { device_name: deviceName })
  if (start.status !== 201) {
    throw new LoginError(start.json.error?.message ?? `Could not start login (HTTP ${start.status})`)
  }
  const s = start.json as unknown as DeviceStart

  d.print("")
  d.print(`  Open  ${s.verification_uri}`)
  d.print(`  Enter ${s.user_code}`)
  d.print("")
  d.print(`  Or open this link directly:  ${s.verification_uri_complete}`)
  d.print("")
  const qr = terminalQr(s.verification_uri_complete, d.columns())
  if (qr) {
    d.print("  Or scan with your phone:")
    d.print(qr)
    d.print("")
  }
  d.print(`Approve only if you started this login. Waiting (expires in ${Math.round(s.expires_in / 60)} min)...`)

  const deadline = d.now() + s.expires_in * 1000
  let interval = Math.max(1, s.interval) * 1000

  while (d.now() < deadline) {
    await d.sleep(interval)
    const r = await post(d, base, "/auth/device/token", { device_code: s.device_code })
    if (r.status === 200 && typeof r.json.api_key === "string") return r.json.api_key

    switch (r.json.error?.code) {
      case "AUTHORIZATION_PENDING":
        break
      case "SLOW_DOWN":
        interval += 5000
        break
      case "ACCESS_DENIED":
        throw new LoginError("The request was denied in the browser.")
      case "EXPIRED_TOKEN":
        throw new LoginError("The code expired. Run 'memopaper login' again.")
      case "KEY_LIMIT_EXCEEDED":
        throw new LoginError("You already have 10 API keys. Revoke one in the dashboard, then log in again.")
      case "RATE_LIMITED":
        interval += 5000
        break
      default:
        throw new LoginError(r.json.error?.message ?? `Unexpected response (HTTP ${r.status})`)
    }
  }
  throw new LoginError("Timed out waiting for approval. Run 'memopaper login' again.")
}

/** Asks the server to revoke the key. Returns false when the server could not be reached. */
export async function revokeSelf(base: string, apiKey: string, f: typeof fetch = (...a) => fetch(...a)): Promise<boolean> {
  try {
    const res = await f(`${base}/api/auth/logout`, { method: "POST", headers: { Authorization: `Bearer ${apiKey}` } })
    return res.status === 204 || res.status === 401 // 401 = already revoked
  } catch {
    return false
  }
}
