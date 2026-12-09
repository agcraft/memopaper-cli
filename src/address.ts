// Addressing: a leading % names a group, a leading @ (or an email) names a user.
// Both prefixes are optional on the command line because shells treat some
// characters specially (PowerShell swallows a bare @name), so every option
// also accepts the plain form: --group deploy, --to alice.

export function parseGroup(input: string | undefined): string | undefined {
  if (input === undefined) return undefined
  return input.replace(/^%/, "").toLowerCase()
}

export function parseUser(input: string): string {
  return input.trim()
}

/** "[inbox]" for your own mailbox, "[%deploy]" for a shared group. */
export function groupTag(group: string): string {
  return group === "inbox" ? "inbox" : `%${group}`
}
