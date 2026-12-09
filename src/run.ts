import { readConfig } from "./config.js"
import { MemoApiClient } from "./client.js"

/**
 * Runs a command body with an authenticated client. Prints the API's error
 * message and sets exit code 1 on failure.
 */
export async function withClient(
  failure: string,
  fn: (client: MemoApiClient) => Promise<void>
): Promise<void> {
  const config = readConfig()
  if (!config.api_key) {
    console.error("API key not configured. Run 'memopaper init'.")
    process.exitCode = 1
    return
  }
  try {
    await fn(new MemoApiClient(config.api_url, config.api_key))
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`${failure}: ${message}`)
    process.exitCode = 1
  }
}
