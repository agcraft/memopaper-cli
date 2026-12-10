import { Command } from "commander"
import { readConfig } from "../config.js"
import { MemoApiClient, formatBytes } from "../client.js"
import { forTerminal } from "../terminal.js"
import { parseGroup, groupTag } from "../address.js"
import { assertWritable, writeMemoFile, OutputPathError } from "../output.js"

export function registerPopCommand(program: Command) {
  program
    .command("pop")
    .description("Get and delete the latest memo")
    .option("-g, --group <group>", "group filter")
    .option("-o, --output <file>", "write the memo to a file instead of stdout")
    .option("-f, --force", "overwrite the output file if it exists")
    .action(async (options: { group?: string; output?: string; force?: boolean }) => {
      const config = readConfig()

      if (!config.api_key) {
        console.error("API key not configured. Run 'memopaper init'.")
        process.exitCode = 1
        return
      }

      if (options.force && !options.output) {
        console.error("-f/--force only applies together with -o/--output")
        process.exitCode = 4
        return
      }

      // pop deletes the memo on the server, so make sure the file can be
      // written BEFORE popping.
      if (options.output) {
        try {
          assertWritable(options.output, options.force ?? false)
        } catch (err: unknown) {
          if (!(err instanceof OutputPathError)) throw err
          console.error(`Cannot write output: ${err.message}. Nothing was popped.`)
          process.exitCode = 4
          return
        }
      }

      const client = new MemoApiClient(config.api_url, config.api_key)

      let memo
      try {
        memo = await client.pop(parseGroup(options.group))
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to pop: ${message}`)
        process.exitCode = 1
        return
      }

      if (!options.output) {
        process.stdout.write(forTerminal(memo.text) + "\n")
        return
      }

      try {
        writeMemoFile(options.output, memo.text, options.force ?? false)
        console.log(`✓ popped [${groupTag(memo.group)}]${memo.from ? " from " + memo.from : ""} ${memo.id} → ${options.output} (${formatBytes(Buffer.byteLength(memo.text, "utf-8"))})`)
      } catch (err: unknown) {
        // The memo is already deleted server-side: never lose it.
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Failed to write ${options.output}: ${message}`)
        console.error("The memo was already popped. Its content follows so it is not lost:")
        process.stdout.write(forTerminal(memo.text) + "\n")
        process.exitCode = 1
      }
    })
}
