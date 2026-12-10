// Memo text can come from other people. Printed raw, its control characters can
// move the cursor, hide text, retitle the window or write to the clipboard.
// Tab and newline stay; bidi overrides go too.
const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F‪-‮⁦-⁩]/g

/** Cleans text for a screen. Pipes and files get it exactly as stored. */
export function forTerminal(text: string, isTTY: boolean = !!process.stdout.isTTY): string {
  return isTTY ? text.replace(UNSAFE, "") : text
}
