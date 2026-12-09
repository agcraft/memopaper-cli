import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { mkdtempSync, rmSync, writeFileSync, readFileSync, mkdirSync, existsSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { assertWritable, writeMemoFile, OutputPathError } from "../src/output.js"

let dir: string
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "memopaper-out-")) })
afterEach(() => { rmSync(dir, { recursive: true, force: true }) })

describe("assertWritable", () => {
  it("accepts a new file in an existing folder", () => {
    expect(() => assertWritable(join(dir, "notes.md"), false)).not.toThrow()
  })

  it("rejects an existing file without force", () => {
    const f = join(dir, "notes.md")
    writeFileSync(f, "old")
    expect(() => assertWritable(f, false)).toThrow(OutputPathError)
    expect(() => assertWritable(f, false)).toThrow("already exists")
  })

  it("accepts an existing file with force", () => {
    const f = join(dir, "notes.md")
    writeFileSync(f, "old")
    expect(() => assertWritable(f, true)).not.toThrow()
  })

  it("rejects a directory, even with force", () => {
    const d = join(dir, "sub")
    mkdirSync(d)
    expect(() => assertWritable(d, true)).toThrow("is a directory")
  })

  it("rejects a missing parent folder", () => {
    expect(() => assertWritable(join(dir, "nope", "notes.md"), false)).toThrow("folder does not exist")
  })
})

describe("writeMemoFile", () => {
  it("writes the text exactly, preserving UTF-8 and without adding a newline", () => {
    const f = join(dir, "notes.md")
    writeMemoFile(f, "# 제목\n내용 ✓", false)
    expect(readFileSync(f, "utf-8")).toBe("# 제목\n내용 ✓")
  })

  it("keeps a trailing newline that was part of the memo", () => {
    const f = join(dir, "notes.md")
    writeMemoFile(f, "line\n", false)
    expect(readFileSync(f, "utf-8")).toBe("line\n")
  })

  it("does not clobber a file that appeared after the pre-check", () => {
    const f = join(dir, "notes.md")
    writeFileSync(f, "someone else's")
    expect(() => writeMemoFile(f, "new", false)).toThrow()
    expect(readFileSync(f, "utf-8")).toBe("someone else's")
  })

  it("overwrites with force", () => {
    const f = join(dir, "notes.md")
    writeFileSync(f, "old")
    writeMemoFile(f, "new", true)
    expect(readFileSync(f, "utf-8")).toBe("new")
  })

  it("creates nothing when the folder is missing", () => {
    const f = join(dir, "nope", "notes.md")
    expect(() => writeMemoFile(f, "x", false)).toThrow()
    expect(existsSync(f)).toBe(false)
  })
})
