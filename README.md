# memopaper

CLI client for [memopaper](https://memopaper.dev) — a terminal-to-terminal clipboard. Push text in one terminal, pop it in another. Memos are Markdown files that expire on their own.

## Installation

```bash
npm install -g memopaper
```

## Setup

```bash
memopaper login
```

`login` prints a short code and a URL. Open the URL on any device where you are signed in (or scan the QR code shown in the terminal with your phone), check that the device name is yours, and approve. The terminal then receives its own API key; there is nothing to copy. It works over SSH too, because the browser can be on a different machine.

```
  Open  https://memopaper.dev/device
  Enter K7M2-9QXP
Approve only if you started this login. Waiting (expires in 10 min)...
✓ logged in.
```

Every device gets its own key, named after the machine (`--name` to change it). It appears in the dashboard under **API Keys** with a `login` badge, and `memopaper logout` revokes it. Approve only logins you started yourself: an approved device has full access to your memos.

Prefer to manage a key by hand (CI, scripts)? Create one under **Dashboard → API Keys** and run `memopaper init`.

Config is saved to `~/.memopaper/config.json`:

```json
{
  "api_key": "mp_..."
}
```

## Free plan limits

Up to **10 memos** (pushing an 11th drops the oldest), **1 MB** total, **256 KB** per memo, each memo lives **1 hour**, your own terminals only. Free accounts can still **receive** memos from paid users. Sending to other users and groups is a paid feature. Run `memopaper stats` to see your usage.

## Commands

| Command | Description |
|---------|-------------|
| `login` | Log in this device through your browser (no key to copy) |
| `logout` | Revoke this device's key and remove it from the config |
| `init` | Configure an API key by hand (CI, scripts) |
| `push` (alias `add`) | Push a memo |
| `pop` | Get and delete the latest memo |
| `list` | List live memos with time left |
| `get <uuid\|index>` | Get a memo by UUID or index (1=latest) |
| `latest` | Get the latest memo |
| `oldest` | Get the oldest memo |
| `copy` | Copy the latest memo to the clipboard |
| `delete <uuid\|index>` | Delete a memo |
| `stats` | Show usage against your plan |
| `alias [name]` | Show, set or `--clear` your alias |
| `contacts` | People who asked to send to you (`accept`, `block`, `remove`) |
| `group` | Shared groups (`create`, `invite`, `join`, `accept`, `leave`, ...) |

### `push`

```bash
memopaper push "text"                # push to inbox
memopaper push --file notes.md       # push a file's contents
echo "text" | memopaper push         # pipe from stdin
memopaper push --to @alice "text"   # send to a user (paid; see below)
memopaper push -g deploy "text"      # send to a shared group, %deploy (paid)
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
memopaper list              # 1. inbox  cd ~/app && npm run dev  (52m left)
memopaper get 1             # latest memo
memopaper get <uuid>        # by UUID
```

### `copy`

```bash
memopaper copy              # copy latest memo to the clipboard
```

Supports macOS (`pbcopy`), Linux (`xclip`), and Windows (PowerShell).

## Sending to other people (paid plans)

Addresses: **`@alias`** or an email for a person, **`%name`** for a group. The prefixes are optional (`--to alice`, `-g deploy`) because shells treat some characters specially: **PowerShell drops a bare `@alice`**, so quote it (`'@alice'`) or use `--to alice`. `%name` works unquoted in bash, zsh, PowerShell and cmd.

**People need to agree first.** The first time you send to someone, no memo is stored; they get a request and see you under `memopaper contacts`. Once they `accept`, your memos are delivered. You get the same answer whether the address exists, is pending or has blocked you, so nobody can use it to find out who has an account.

```bash
memopaper alias bob                  # people can now reach you as @bob (your email stops working as an address)
memopaper contacts                   # 1. @alice [pending]
memopaper contacts accept 1
```

**Groups** are closed: you join by accepting an invite or redeeming a code, and that is your consent.

```bash
memopaper group create deploy
memopaper group invite deploy @alice
memopaper group code deploy --uses 5   # prints a code to share
memopaper group join mpg_xxxxxxxx      # whoever has the code
memopaper push -g deploy "release 1.4 is out"
memopaper pop -g deploy
```

By default only the owner and admins can send into a group (`group policy deploy members` lets everyone). Free accounts can be members and read, but not send. Group memos expire after the sender's plan TTL (7 days on paid plans).

## Upgrading from 1.x

- `add` is now `push` (`add` still works).
- `edit` and `--public` were removed; memos are private and short-lived.
- `-g` now means a shared group (`%name`), not a personal label; free accounts use the plain inbox.
- Requires the memopaper server with ephemeral storage (expiring memos).

## Related

- [memopaper.dev](https://memopaper.dev) — web dashboard
- [memopaper-mcp](https://www.npmjs.com/package/memopaper-mcp) — MCP server for AI agents
