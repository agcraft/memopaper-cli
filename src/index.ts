#!/usr/bin/env node
import { program } from "commander"
import { registerAddCommand } from "./commands/add.js"
import { registerAliasCommand } from "./commands/alias.js"
import { registerContactsCommand } from "./commands/contacts.js"
import { registerGroupCommand } from "./commands/group.js"
import { registerCopyCommand } from "./commands/copy.js"
import { registerDeleteCommand } from "./commands/delete.js"
import { registerGetCommand } from "./commands/get.js"
import { registerInitCommand } from "./commands/init.js"
import { registerLatestCommand } from "./commands/latest.js"
import { registerListCommand } from "./commands/list.js"
import { registerLoginCommand } from "./commands/login.js"
import { registerOldestCommand } from "./commands/oldest.js"
import { registerPopCommand } from "./commands/pop.js"
import { registerStatsCommand } from "./commands/stats.js"

program
  .name("memopaper")
  .description("Terminal-to-terminal clipboard: push here, pop there. Memos expire on their own.")
  .version("2.2.1")

registerInitCommand(program)
registerLoginCommand(program)
registerAddCommand(program)
registerListCommand(program)
registerGetCommand(program)
registerPopCommand(program)
registerDeleteCommand(program)
registerLatestCommand(program)
registerCopyCommand(program)
registerOldestCommand(program)
registerStatsCommand(program)
registerAliasCommand(program)
registerContactsCommand(program)
registerGroupCommand(program)

program.parse()
