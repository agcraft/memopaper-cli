import { MemoApiClient } from "./client.js"

/**
 * Resolves a UUID or 1-based index to a UUID.
 * Returns null if the index is out of range.
 */
export async function resolveUuid(
  client: MemoApiClient,
  ref: string,
  group?: string
): Promise<string | null> {
  if (/^\d+$/.test(ref)) {
    const index = parseInt(ref, 10)
    if (index < 1) return null
    const result = await client.list({ group, limit: 1, offset: index - 1 })
    return result.data[0]?.id ?? null
  }
  return ref
}
