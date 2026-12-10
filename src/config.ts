import { homedir } from "os"
import { join } from "path"
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "fs"

const CONFIG_DIR = join(homedir(), ".memopaper")
const CONFIG_PATH = join(CONFIG_DIR, "config.json")

export interface Config {
  api_url: string
  api_key: string
  max_bytes: number
}

// Client-side pre-check only; the server enforces the real per-plan limit.
// The default is the largest any plan allows.
export const defaultConfig: Config = {
  api_url: "https://memopaper.dev",
  api_key: "",
  max_bytes: 1048576,
}

// `init` used to write the default of its time into config.json.
const LEGACY_DEFAULT_MAX_BYTES = [2048, 262144]

export function readConfig(): Config {
  if (!existsSync(CONFIG_PATH)) return { ...defaultConfig }
  try {
    const raw = JSON.parse(readFileSync(CONFIG_PATH, "utf-8"))
    const merged = { ...defaultConfig, ...raw }
    if (typeof merged.api_url !== "string") merged.api_url = defaultConfig.api_url
    if (typeof merged.api_key !== "string") merged.api_key = defaultConfig.api_key
    if (
      typeof merged.max_bytes !== "number" ||
      !Number.isInteger(merged.max_bytes) ||
      merged.max_bytes <= 0 ||
      LEGACY_DEFAULT_MAX_BYTES.includes(merged.max_bytes)
    ) {
      merged.max_bytes = defaultConfig.max_bytes
    }
    return merged
  } catch {
    return { ...defaultConfig }
  }
}

export function writeConfig(config: Config): void {
  try {
    mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 })
    writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), { mode: 0o600 })
  } catch (error) {
    throw new Error(`Failed to save config: ${error instanceof Error ? error.message : String(error)}`)
  }
}
