import { Command } from "commander"
import { withClient } from "../run.js"
import type { Contact, MemoApiClient } from "../client.js"

/** A 1-based position in the list, or the start of an id. */
export function pickContact(list: Contact[], ref: string): Contact | null {
  if (/^\d+$/.test(ref)) return list[parseInt(ref, 10) - 1] ?? null
  const hits = list.filter((c) => c.id.startsWith(ref.toLowerCase()))
  return hits.length === 1 ? hits[0]! : null
}

async function act(client: MemoApiClient, ref: string, action: "accept" | "block" | "remove", done: string) {
  const list = await client.contacts()
  const c = pickContact(list, ref)
  if (!c) {
    console.error(`No contact "${ref}". Run 'memopaper contacts' to see the list.`)
    process.exitCode = 3
    return
  }
  await client.respondContact(c.id, action)
  console.log(`✓ ${done} ${c.from}`)
}

export function registerContactsCommand(program: Command) {
  const contacts = program
    .command("contacts")
    .description("People who asked to send you memos. Nobody can send to you until you accept.")
    .action(async () => {
      await withClient("Failed", async (client) => {
        const list = await client.contacts()
        if (list.length === 0) {
          console.log("No requests yet.")
          return
        }
        list.forEach((c, i) => console.log(`${i + 1}. ${c.from}  [${c.status}]  ${c.id.slice(0, 8)}`))
        if (list.some((c) => c.status === "pending")) {
          console.log("\nAccept with: memopaper contacts accept <number>")
        }
      })
    })

  contacts.command("accept <ref>").description("Allow this person to send you memos")
    .action((ref: string) => withClient("Failed", (c) => act(c, ref, "accept", "accepted")))
  contacts.command("block <ref>").description("Refuse this person (they are not told)")
    .action((ref: string) => withClient("Failed", (c) => act(c, ref, "block", "blocked")))
  contacts.command("remove <ref>").description("Forget this person (they can ask again)")
    .action((ref: string) => withClient("Failed", (c) => act(c, ref, "remove", "removed")))
}
