import { hostname } from "os"
import { Command } from "commander"
import { readConfig, writeConfig } from "../config.js"
import { deviceLogin, revokeSelf, LoginError } from "../device.js"

export function registerLoginCommand(program: Command) {
  program
    .command("login")
    .description("Log in this device through your browser (no key to copy)")
    .option("--name <name>", "name shown when you approve, and on the key (default: this machine's host name)")
    .action(async (options: { name?: string }) => {
      const config = readConfig()
      try {
        const key = await deviceLogin(config.api_url, options.name ?? hostname())
        writeConfig({ ...config, api_key: key })
        console.log("✓ logged in. This device now has its own API key; revoke it any time in the dashboard or with 'memopaper logout'.")
      } catch (err: unknown) {
        console.error(err instanceof LoginError ? err.message : `Login failed: ${err instanceof Error ? err.message : String(err)}`)
        process.exitCode = 1
      }
    })

  program
    .command("logout")
    .description("Revoke this device's API key and remove it from the config")
    .option("--local", "only remove it from the config; do not contact the server")
    .action(async (options: { local?: boolean }) => {
      const config = readConfig()
      if (!config.api_key) {
        console.log("Not logged in.")
        return
      }
      if (!options.local && !(await revokeSelf(config.api_url, config.api_key))) {
        console.error("Could not reach the server, so the key was NOT revoked and is still saved. Retry, or use --local to forget it here (and revoke it in the dashboard).")
        process.exitCode = 1
        return
      }
      writeConfig({ ...config, api_key: "" })
      console.log(options.local ? "✓ removed the key from this device (not revoked on the server)" : "✓ logged out; the key is revoked")
    })
}
