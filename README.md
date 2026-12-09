# memopaper

CLI client for [memopaper](https://memopaper.dev) — a terminal-to-terminal clipboard. Push text in one terminal, pop it in another. Memos are Markdown files that expire on their own.

## Installation

```bash
npm install -g memopaper
```

## Setup

```bash
memopaper init
```

Enter your API key when prompted. Get one at [memopaper.dev](https://memopaper.dev) under **Dashboard → API Keys**.

Config is saved to `~/.memopaper/config.json`:

```json
{
  "api_key": "mp_..."
}
```

## Free plan limits

Up to **10 memos** (pushing an 11th drops the oldest), **1 MB** total, **256 KB** per memo, each memo lives **1 hour**, `inbox` group only. Run `memopaper stats` to see your usage.

## Commands

| Command | Description |
|---------|-------------|
| `init` | Configure API key |
| `push` (alias `add`) | Push a memo |
| `pop` | Get and delete the latest memo |
| `list` | List live memos with time left |
| `get <uuid\|index>` | Get a memo by UUID or index (1=latest) |
| `latest` | Get the latest memo |
| `oldest` | Get the oldest memo |
| `copy` | Copy the latest memo to the clipboard |
| `delete <uuid\|index>` | Delete a memo |
| `stats` | Show usage against your plan |

### `push`

```bash
memopaper push "text"                # push to inbox
memopaper push --file notes.md       # push a file's contents
echo "text" | memopaper push         # pipe from stdin
memopaper push -g work "text"        # push to a group (paid plans)
```

### `pop`

```bash
# laptop
memopaper push "cd ~/app && npm run dev"
# server
memopaper pop                        # prints it and deletes it
memopaper pop -o notes.md            # save it to a file instead
memopaper pop -o notes.md -f         # ...overwriting an existing file
```

`-o` writes the memo exactly as stored (no extra newline). Because `pop` deletes the memo, the path is checked **before** popping: if the file already exists (without `-f`), is a directory, or its folder is missing, nothing is popped. If the write still fails afterwards, the memo's content is printed so it is not lost.

### `list` / `get`

```bash
memopaper list              # 1. @inbox  cd ~/app && npm run dev  (52m left)
memopaper get 1             # latest memo
memopaper get <uuid>        # by UUID
```

### `copy`

```bash
memopaper copy              # copy latest memo to the clipboard
```

Supports macOS (`pbcopy`), Linux (`xclip`), and Windows (PowerShell).

## Upgrading from 1.x

- `add` is now `push` (`add` still works).
- `edit` and `--public` were removed; memos are private and short-lived.
- Requires the memopaper server with ephemeral storage (expiring memos).

## Related

- [memopaper.dev](https://memopaper.dev) — web dashboard
- [memopaper-mcp](https://www.npmjs.com/package/memopaper-mcp) — MCP server for AI agents
