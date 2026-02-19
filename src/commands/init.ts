import { Command } from "commander"
import { existsSync } from "fs"
import { join } from "path"
import { homedir } from "os"
import { readConfig, writeConfig, defaultConfig } from "../config.js"
import { promptInput, promptConfirm } from "../input.js"

const CONFIG_PATH = join(homedir(), ".memopaper", "config.json")

export function registerInitCommand(program: Command) {
  program
    .command("init")
    .description("Configure API key")
    .action(async () => {
      if (existsSync(CONFIG_PATH)) {
        const current = readConfig()
        const masked = current.api_key
          ? `mp_${"*".repeat(8)}...${current.api_key.slice(-4)}`
          : "(not set)"
        console.log(`Current API key: ${masked}`)
        const overwrite = await promptConfirm("Overwrite? [y/N] ")
        if (!overwrite) {
          console.log("Aborted.")
          return
        }
      }

      const apiKey = await promptInput("API key: ")

      if (!apiKey) {
        console.error("API key cannot be empty.")
        process.exitCode = 1
        return
      }

      if (!apiKey.startsWith("mp_")) {
        console.error("Invalid API key format. Expected: mp_...")
        process.exitCode = 1
        return
      }

      writeConfig({ ...defaultConfig, api_key: apiKey })
      console.log(`✓ Config saved (${CONFIG_PATH})`)
    })
}
