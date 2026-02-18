import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { readConfig, writeConfig, defaultConfig } from "../src/config.js"
import { homedir } from "os"
import { join } from "path"
import { existsSync, rmSync, mkdirSync, writeFileSync, readFileSync } from "fs"

const CONFIG_PATH = join(homedir(), ".memopaper", "config.json")
const CONFIG_DIR = join(homedir(), ".memopaper")

describe("config", () => {
  let backup: string | null = null

  beforeEach(() => {
    if (existsSync(CONFIG_PATH)) {
      backup = readFileSync(CONFIG_PATH, "utf-8")
      rmSync(CONFIG_PATH)
    }
  })

  afterEach(() => {
    if (backup) {
      writeFileSync(CONFIG_PATH, backup)
      backup = null
    } else if (existsSync(CONFIG_PATH)) {
      rmSync(CONFIG_PATH)
    }
  })

  it("파일 없을 때 defaultConfig 반환", () => {
    const config = readConfig()
    expect(config).toEqual(defaultConfig)
  })

  it("max_bytes 기본값은 2048", () => {
    expect(defaultConfig.max_bytes).toBe(2048)
  })

  it("저장한 config를 다시 읽으면 동일", () => {
    const cfg = { api_url: "http://localhost:3000", api_key: "mp_test", max_bytes: 512 }
    writeConfig(cfg)
    expect(readConfig()).toEqual(cfg)
  })

  it("config에 max_bytes 없으면 기본값 2048로 채움", () => {
    mkdirSync(CONFIG_DIR, { recursive: true })
    writeFileSync(CONFIG_PATH, JSON.stringify({ api_url: "x", api_key: "y" }))
    const config = readConfig()
    expect(config.max_bytes).toBe(2048)
  })
})
