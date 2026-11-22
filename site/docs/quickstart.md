# ocean-graft Quickstart

Version: 0.2.1 | Updated: 2026-11-23 | License: MIT

ocean-graft creates isolated copy-on-write workspaces for parallel coding agents in milliseconds. Build a repository template once with installed dependencies and ignored env files, then clone warm sessions on macOS APFS or Linux OverlayFS with no daemon or Docker required.

## Install

Claude Code plugin (registers MCP server and 6 worktree/turn hooks; SHA-256 verified binary downloaded on first use):

```sh
claude plugin install ocean-graft --marketplace viveky259259/ocean-graft
```

Codex, Cursor, Gemini CLI, and OpenCode:

```sh
curl -fsSL https://raw.githubusercontent.com/viveky259259/ocean-graft/main/install.sh | sh
cd your-repository
ocean-graft setup all
```

Build from source (single 2.9 MB Rust binary at `target/release/ocean-graft`):

```sh
git clone https://github.com/viveky259259/ocean-graft
cd ocean-graft && cargo build --release
```

## First 5 commands

```sh
cd ~/code/my-app
ocean-graft init --setup "npm ci" --copy .env
ocean-graft new search
ocean-graft new tags
ocean-graft conflicts
ocean-graft land search -m "add full-text search"
```

## Optional repository config (`ocean-graft.toml`)

Without a config file, ocean-graft auto-detects npm, pnpm, yarn, bun, uv, poetry, Cargo, and Go from repository lockfiles and manifests. To pin exact commands and ignored files to copy, add `ocean-graft.toml` at the repository root:

```toml
setup = "npm ci"
test = "npm test"
preview = "npm start"
copy = [".env"]
port_base = 4100
```
