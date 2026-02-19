#!/usr/bin/env node
import { program } from "commander"
import { registerAddCommand } from "./commands/add.js"
import { registerCopyCommand } from "./commands/copy.js"
import { registerDeleteCommand } from "./commands/delete.js"
import { registerEditCommand } from "./commands/edit.js"
import { registerGetCommand } from "./commands/get.js"
import { registerInitCommand } from "./commands/init.js"
import { registerLatestCommand } from "./commands/latest.js"
import { registerListCommand } from "./commands/list.js"
import { registerOldestCommand } from "./commands/oldest.js"
import { registerPopCommand } from "./commands/pop.js"
import { registerStatsCommand } from "./commands/stats.js"

program.name("memopaper").version("1.0.0")

registerInitCommand(program)
registerAddCommand(program)
registerListCommand(program)
registerGetCommand(program)
registerPopCommand(program)
registerDeleteCommand(program)
registerEditCommand(program)
registerLatestCommand(program)
registerCopyCommand(program)
registerOldestCommand(program)
registerStatsCommand(program)

program.parse()
