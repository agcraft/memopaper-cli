#!/usr/bin/env node
import { program } from "commander"
import { registerAddCommand } from "./commands/add.js"
import { registerCopyCommand } from "./commands/copy.js"

program.name("memopaper").version("1.0.0")

registerAddCommand(program)
registerCopyCommand(program)

program.parse()
