import { describe, it, expect } from "vitest"
import { parseGroup, groupTag } from "../src/address.js"
import { describeSend } from "../src/commands/add.js"
import { pickContact } from "../src/commands/contacts.js"

describe("address", () => {
  it("parseGroup accepts the % form and the plain form", () => {
    expect(parseGroup("%Deploy")).toBe("deploy")
    expect(parseGroup("deploy")).toBe("deploy")
    expect(parseGroup(undefined)).toBeUndefined()
  })
  it("groupTag shows inbox plainly and groups with %", () => {
    expect(groupTag("inbox")).toBe("inbox")
    expect(groupTag("deploy")).toBe("%deploy")
  })
})

describe("describeSend", () => {
  const delivered = { status: "delivered", id: "i", delivered: 3, size_bytes: 1, expires_at: new Date(Date.now() + 7 * 86400_000 + 60_000).toISOString() } as const
  it("self / user / group wording", () => {
    expect(describeSend(delivered, {}).text).toMatch(/^✓ pushed \[inbox\] i \(7d left\)/)
    expect(describeSend(delivered, { to: "@alice" }).text).toMatch(/^✓ sent to @alice/)
    expect(describeSend(delivered, { group: "deploy" }).text).toMatch(/sent to %deploy \(3 members/)
  })
  it("request_sent is a success and says nothing was stored", () => {
    const r = describeSend({ status: "request_sent" }, { to: "ghost@x.com" })
    expect(r.ok).toBe(true)
    expect(r.text).toContain("not stored")
  })
  it("no_recipients is a failure", () => {
    expect(describeSend({ status: "no_recipients" }, { group: "g" }).ok).toBe(false)
  })
})

describe("pickContact", () => {
  const list = [
    { id: "aaaa1111-0000-0000-0000-000000000000", from: "@a", status: "pending" as const, created_at: "" },
    { id: "aaaa2222-0000-0000-0000-000000000000", from: "@b", status: "pending" as const, created_at: "" },
  ]
  it("by 1-based number", () => expect(pickContact(list, "2")?.from).toBe("@b"))
  it("by unique id prefix", () => expect(pickContact(list, "aaaa2")?.from).toBe("@b"))
  it("ambiguous prefix or missing -> null", () => {
    expect(pickContact(list, "aaaa")).toBeNull()
    expect(pickContact(list, "9")).toBeNull()
  })
})
