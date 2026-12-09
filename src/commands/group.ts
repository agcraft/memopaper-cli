import { Command } from "commander"
import { withClient } from "../run.js"
import { parseGroup, groupTag } from "../address.js"
import { promptConfirm } from "../input.js"

const g = (name: string) => parseGroup(name)!

export function registerGroupCommand(program: Command) {
  const group = program
    .command("group")
    .description("Shared groups (%name). Joining is your consent: accept an invite or redeem a code.")
    .action(async () => {
      await withClient("Failed", async (client) => {
        const list = await client.groups()
        if (list.length === 0) {
          console.log("No groups. Create one with 'memopaper group create <name>' (paid plan), or join with 'memopaper group join <code>'.")
          return
        }
        for (const x of list) {
          const state = x.status === "invited" ? "  ← invited, run: memopaper group accept " + x.name : `  ${x.members} members, ${x.role}, send: ${x.send_policy}`
          console.log(`${groupTag(x.name)}${state}`)
        }
      })
    })

  group.command("create <name>")
    .description("Create a group (paid plan). Only you and admins can send unless --members-can-send")
    .option("--members-can-send", "let every member send, not just you and admins")
    .action((name: string, o: { membersCanSend?: boolean }) =>
      withClient("Failed", async (c) => {
        await c.createGroup(g(name), o.membersCanSend ? "members" : "admins")
        console.log(`✓ created ${groupTag(g(name))}. Invite people with: memopaper group invite ${g(name)} <@alias|email>`)
      }))

  group.command("members <name>").description("List members (owner and admins)")
    .action((name: string) =>
      withClient("Failed", async (c) => {
        for (const m of await c.members(g(name))) console.log(`${m.user}  ${m.role}${m.status === "invited" ? "  (invited)" : ""}`)
      }))

  group.command("invite <name> <user>").description("Invite a user (@alias or email); they must accept")
    .action((name: string, user: string) =>
      withClient("Failed", async (c) => {
        await c.invite(g(name), user)
        // Same answer whether or not the address exists.
        console.log(`✓ invitation sent to ${user} if the address exists. They join only after accepting.`)
      }))

  group.command("code <name>").description("Create a one-time invite code; whoever redeems it joins")
    .option("--hours <n>", "valid for this many hours (1-168)", "24")
    .option("--uses <n>", "how many people may use it (1-50)", "1")
    .action((name: string, o: { hours: string; uses: string }) =>
      withClient("Failed", async (c) => {
        const r = await c.createCode(g(name), { expires_in_hours: parseInt(o.hours, 10), max_uses: parseInt(o.uses, 10) })
        console.log(r.code)
        console.error(`(valid until ${r.expires_at}, ${r.max_uses} use${r.max_uses === 1 ? "" : "s"}; shown only once. Redeem: memopaper group join <code>)`)
      }))

  group.command("join <code>").description("Join a group with an invite code")
    .action((code: string) =>
      withClient("Failed", async (c) => console.log(`✓ joined ${groupTag(await c.join(code))}`)))

  group.command("accept <name>").description("Accept an invitation")
    .action((name: string) =>
      withClient("Failed", async (c) => { await c.acceptInvite(g(name)); console.log(`✓ joined ${groupTag(g(name))}`) }))

  group.command("decline <name>").description("Decline an invitation")
    .option("--block", "also refuse future invitations to this group")
    .action((name: string, o: { block?: boolean }) =>
      withClient("Failed", async (c) => { await c.declineInvite(g(name), !!o.block); console.log("✓ declined") }))

  group.command("leave <name>").description("Leave a group")
    .action((name: string) =>
      withClient("Failed", async (c) => { await c.leave(g(name)); console.log(`✓ left ${groupTag(g(name))}`) }))

  group.command("kick <name> <user>").description("Remove a member (owner/admin)")
    .action((name: string, user: string) =>
      withClient("Failed", async (c) => { await c.kick(g(name), user); console.log(`✓ removed ${user}`) }))

  group.command("role <name> <user> <role>").description("Set a member's role: admin or member (owner only)")
    .action((name: string, user: string, role: string) => {
      if (role !== "admin" && role !== "member") {
        console.error("role must be 'admin' or 'member'")
        process.exitCode = 4
        return
      }
      return withClient("Failed", async (c) => { await c.setRole(g(name), user, role); console.log(`✓ ${user} is now ${role}`) })
    })

  group.command("policy <name> <who>").description("Who may send: 'admins' (you + admins) or 'members' (everyone)")
    .action((name: string, who: string) => {
      if (who !== "admins" && who !== "members") {
        console.error("policy must be 'admins' or 'members'")
        process.exitCode = 4
        return
      }
      return withClient("Failed", async (c) => { await c.setSendPolicy(g(name), who); console.log(`✓ ${groupTag(g(name))}: ${who} can send`) })
    })

  group.command("delete <name>").description("Delete a group for everyone (owner)")
    .option("-y, --yes", "do not ask")
    .action(async (name: string, o: { yes?: boolean }) => {
      if (!o.yes && !(await promptConfirm(`Delete ${groupTag(g(name))} for all its members? [y/N] `))) return
      await withClient("Failed", async (c) => { await c.deleteGroup(g(name)); console.log(`✓ deleted ${groupTag(g(name))}`) })
    })
}
