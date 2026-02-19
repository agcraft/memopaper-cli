#!/usr/bin/env node
import { program } from "commander"
import { registerAddCommand } from "./commands/add.js"
import { registerCopyCommand } from "./commands/copy.js"
import { registerFirstCommand } from "./commands/first.js"

program.name("memopaper").version("1.0.0")

registerAddCommand(program)
registerCopyCommand(program)
registerFirstCommand(program)

program.parse()
