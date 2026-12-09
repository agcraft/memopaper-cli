import { existsSync, statSync, writeFileSync } from "fs"
import { dirname, resolve } from "path"

export class OutputPathError extends Error {}

/**
 * Checks, BEFORE a destructive pop, that `file` can be written.
 * Throws OutputPathError if the target is a directory, its folder is missing,
 * or it already exists and `force` is not set.
 */
export function assertWritable(file: string, force: boolean): void {
  const target = resolve(file)
  if (existsSync(target)) {
    if (statSync(target).isDirectory()) {
      throw new OutputPathError(`${file} is a directory`)
    }
    if (!force) {
      throw new OutputPathError(`${file} already exists (use -f to overwrite)`)
    }
    return
  }
  const dir = dirname(target)
  if (!existsSync(dir) || !statSync(dir).isDirectory()) {
    throw new OutputPathError(`folder does not exist: ${dirname(file)}`)
  }
}

/**
 * Writes the memo exactly as stored (no newline added). Without `force` it
 * refuses to clobber a file that appeared after assertWritable ran.
 */
export function writeMemoFile(file: string, text: string, force: boolean): void {
  writeFileSync(resolve(file), text, { encoding: "utf-8", flag: force ? "w" : "wx" })
}
