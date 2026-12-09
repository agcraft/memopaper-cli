import { Command } from "commander"
import { withClient } from "../run.js"

export function registerAliasCommand(program: Command) {
  program
    .command("alias [name]")
    .description("Show, set (3-32 chars: a-z 0-9 _ -) or --clear your alias, the handle others use instead of your email")
    .option("--clear", "remove your alias (people can reach you by email again)")
    .action(async (name: string | undefined, options: { clear?: boolean }) => {
      if (name && options.clear) {
        console.error("Give a name or --clear, not both")
        process.exitCode = 4
        return
      }
      await withClient("Failed", async (client) => {
        if (!name && !options.clear) {
          const alias = (await client.stats()).alias
          console.log(alias ? `@${alias}` : "(no alias; people address you by email)")
          return
        }
        const alias = await client.setAlias(options.clear ? null : name!.replace(/^@/, "").toLowerCase())
        console.log(alias ? `✓ your alias is @${alias} (your email is no longer used to find you)` : "✓ alias cleared")
      })
    })
}
