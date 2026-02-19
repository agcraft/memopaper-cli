# memopaper-cli

CLI client for [memopaper](https://github.com/agcraft/memopaper) — store and retrieve memos from your terminal.

## Installation

```bash
npm install -g memopaper
```

## Setup

Create `~/.memopaper/config.json`:

```json
{
  "api_url": "https://your-memopaper-instance.com",
  "api_key": "mp_..."
}
```

Get your API key from the web dashboard under **Dashboard → API Keys**.

## Commands

### `add`

Save a memo.

```bash
memopaper add "text"                   # save to inbox
memopaper add -g work "text"           # save to a group
memopaper add --public "text"          # save as public
memopaper add --file path/to/file.txt  # save file contents
echo "text" | memopaper add            # pipe from stdin
```

### `copy`

Copy the latest memo to clipboard.

```bash
memopaper copy           # latest memo from inbox
memopaper copy -g work   # latest memo from a group
```

Handles encoding correctly on Windows (PowerShell), macOS (pbcopy), and Linux (xclip).

## Config Reference

| Key | Default | Description |
|-----|---------|-------------|
| `api_url` | `https://memopaper.vercel.app` | API base URL |
| `api_key` | `""` | Bearer token for authentication |
| `max_bytes` | `2048` | Max memo size in bytes |

## Related

- [memopaper](https://github.com/agcraft/memopaper) — REST API + web dashboard
- [memopaper-mcp](https://github.com/agcraft/memopaper-mcp) — MCP server for AI agents
