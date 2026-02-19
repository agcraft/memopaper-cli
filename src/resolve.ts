import { MemoApiClient } from "./client.js"

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Resolves a UUID or 1-based index to a UUID.
 * Returns null if the index is out of range.
 * Throws if ref is neither a valid index nor a valid UUID.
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
  if (!UUID_REGEX.test(ref)) {
    throw new Error(`Invalid memo reference: expected a number or UUID, got "${ref}"`)
  }
  return ref
}
