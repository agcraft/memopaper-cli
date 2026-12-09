export interface Memo {
  id: string
  text: string
  /** "inbox" or the name of a shared group */
  group: string
  /** null = you; otherwise the sender ("@alias", an email, or "member") */
  from: string | null
  size_bytes: number
  created_at: string
  expires_at: string
}

export type SendResult =
  | { status: "delivered"; id: string; delivered: number; size_bytes: number; expires_at: string }
  | { status: "request_sent" }
  | { status: "no_recipients" }

export interface Contact {
  id: string
  from: string
  status: "pending" | "accepted" | "blocked"
  created_at: string
}

export interface GroupSummary {
  name: string
  role: "owner" | "admin" | "member"
  status: "active" | "invited"
  send_policy: "admins" | "members"
  members: number
}

export interface GroupMember {
  user: string
  role: "owner" | "admin" | "member"
  status: "active" | "invited"
}

export interface Usage {
  total: number
  plan: string
  alias: string | null
  can_send_others: boolean
  received: number
  max_inbound: number
  memos: number
  max_memos: number
  bytes: number
  max_total_bytes: number
  max_memo_bytes: number
  ttl_seconds: number
  groups: { group: string; count: number }[]
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function assertMemo(value: unknown): Memo {
  const v = value as Record<string, unknown> | null
  if (
    typeof v !== "object" || v === null ||
    typeof v.id !== "string" || !UUID_REGEX.test(v.id) ||
    typeof v.text !== "string" ||
    typeof v.group !== "string" ||
    (v.from !== null && typeof v.from !== "string") ||
    typeof v.expires_at !== "string"
  ) {
    throw new Error("Unexpected response format from API")
  }
  return value as Memo
}

export class MemoApiClient {
  constructor(
    private baseUrl: string,
    private apiKey: string
  ) {
    let parsed: URL
    try {
      parsed = new URL(baseUrl)
    } catch {
      throw new Error(`Invalid api_url: "${baseUrl}"`)
    }
    if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1") {
      process.stderr.write("WARNING: api_url is not HTTPS. API key will be sent in plaintext.\n")
    }
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}/api${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        ...options?.headers,
      },
    })

    if (res.status === 204) return {} as T

    const body = await res.json()
    if (!res.ok) {
      const raw: string = body?.error?.message ?? `API error: ${res.status}`
      throw new Error(raw.length > 200 ? raw.slice(0, 200) + "…" : raw)
    }
    return body as T
  }

  /** No target = send to yourself. `to` = "@alias" or email, `group` = a shared group. */
  async create(data: { text: string; to?: string; group?: string }): Promise<SendResult> {
    const res = await this.request<SendResult>("/memos", {
      method: "POST",
      body: JSON.stringify(data),
    })
    if (!res || !["delivered", "request_sent", "no_recipients"].includes(res.status)) {
      throw new Error("Unexpected response format from API")
    }
    return res
  }

  async list(params: { group?: string; limit?: number; offset?: number; order?: "asc" | "desc" } = {}): Promise<{ data: Memo[]; total: number }> {
    const qs = new URLSearchParams()
    if (params.group) qs.set("group", params.group)
    if (params.limit) qs.set("limit", String(params.limit))
    if (params.offset) qs.set("offset", String(params.offset))
    if (params.order) qs.set("order", params.order)
    return this.request(`/memos?${qs}`)
  }

  async first(group?: string): Promise<Memo | null> {
    const result = await this.list({ group, limit: 1, order: "asc" })
    return result.data[0] ?? null
  }

  async get(uuid: string): Promise<Memo> {
    const res = await this.request<unknown>(`/memos/${encodeURIComponent(uuid)}`)
    return assertMemo(res)
  }

  async pop(group?: string): Promise<Memo> {
    const qs = group ? `?group=${encodeURIComponent(group)}` : ""
    const res = await this.request<unknown>(`/memos/pop${qs}`, { method: "DELETE" })
    return assertMemo(res)
  }

  async delete(uuid: string): Promise<void> {
    await this.request(`/memos/${encodeURIComponent(uuid)}`, { method: "DELETE" })
  }

  async stats(): Promise<Usage> {
    return this.request("/memos/stats")
  }

  // ---- alias ----
  async setAlias(alias: string | null): Promise<string | null> {
    const res = await this.request<{ alias: string | null }>("/me", {
      method: "PATCH",
      body: JSON.stringify({ alias }),
    })
    return res.alias
  }

  // ---- contacts: who may send to me ----
  async contacts(status?: Contact["status"]): Promise<Contact[]> {
    const qs = status ? `?status=${status}` : ""
    return (await this.request<{ data: Contact[] }>(`/contacts${qs}`)).data
  }

  async respondContact(id: string, action: "accept" | "block" | "remove"): Promise<void> {
    await this.request(`/contacts/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ action }),
    })
  }

  // ---- groups ----
  private group(name: string, suffix = ""): string {
    return `/groups/${encodeURIComponent(name)}${suffix}`
  }

  async groups(): Promise<GroupSummary[]> {
    return (await this.request<{ data: GroupSummary[] }>("/groups")).data
  }

  async createGroup(name: string, sendPolicy: "admins" | "members"): Promise<void> {
    await this.request("/groups", { method: "POST", body: JSON.stringify({ name, send_policy: sendPolicy }) })
  }

  async members(name: string): Promise<GroupMember[]> {
    return (await this.request<{ data: GroupMember[] }>(this.group(name))).data
  }

  async setSendPolicy(name: string, sendPolicy: "admins" | "members"): Promise<void> {
    await this.request(this.group(name), { method: "PATCH", body: JSON.stringify({ send_policy: sendPolicy }) })
  }

  async deleteGroup(name: string): Promise<void> {
    await this.request(this.group(name), { method: "DELETE" })
  }

  async invite(name: string, user: string): Promise<void> {
    await this.request(this.group(name, "/members"), { method: "POST", body: JSON.stringify({ user }) })
  }

  async kick(name: string, user: string): Promise<void> {
    await this.request(this.group(name, "/members"), { method: "DELETE", body: JSON.stringify({ user }) })
  }

  async setRole(name: string, user: string, role: "admin" | "member"): Promise<void> {
    await this.request(this.group(name, "/members"), { method: "PATCH", body: JSON.stringify({ user, role }) })
  }

  async acceptInvite(name: string): Promise<void> {
    await this.request(this.group(name, "/accept"), { method: "POST" })
  }

  async declineInvite(name: string, block: boolean): Promise<void> {
    await this.request(this.group(name, "/decline"), { method: "POST", body: JSON.stringify({ block }) })
  }

  async leave(name: string): Promise<void> {
    await this.request(this.group(name, "/leave"), { method: "POST" })
  }

  async createCode(name: string, opts: { expires_in_hours?: number; max_uses?: number }): Promise<{ code: string; expires_at: string; max_uses: number }> {
    return this.request(this.group(name, "/codes"), { method: "POST", body: JSON.stringify(opts) })
  }

  async join(code: string): Promise<string> {
    return (await this.request<{ group: string }>("/groups/join", { method: "POST", body: JSON.stringify({ code }) })).group
  }
}

/** "59m left", "2h left", "6d left", "expiring" */
export function timeLeft(expiresAt: string, now = Date.now()): string {
  const mins = Math.floor((new Date(expiresAt).getTime() - now) / 60000)
  if (mins < 1) return "expiring"
  if (mins < 60) return `${mins}m left`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h left`
  return `${Math.floor(hours / 24)}d left`
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(2)} MB`
}
