#!/usr/bin/env node
import { program } from "commander"
import { registerAddCommand } from "./commands/add.js"
import { registerCopyCommand } from "./commands/copy.js"
import { registerInitCommand } from "./commands/init.js"
import { registerOldestCommand } from "./commands/oldest.js"
import { registerStatsCommand } from "./commands/stats.js"

program.name("memopaper").version("1.0.0")

registerInitCommand(program)
registerAddCommand(program)
registerCopyCommand(program)
registerOldestCommand(program)
registerStatsCommand(program)

program.parse()
