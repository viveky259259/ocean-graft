# ocean-graft MCP Server, JSON API, and Coding Agent Hooks

Version: 0.2.1 | Updated: 2026-11-23

ocean-graft exposes one Rust implementation over three interfaces: the CLI, `ocean-graft api <tool> '<json>'`, and `ocean-graft mcp` (JSON-RPC 2.0 over stdio). Machine-readable manifest: https://viveky259259.github.io/ocean-graft/mcp-server.json.

## MCP tools (8 tools)

| Tool | Parameters | Return fields / statuses | Behavior |
| --- | --- | --- | --- |
| `status` | `project?, session?, path?` | project, sessions (path, branch, commits, dirty files, checkpoints, previews, idle time), overlapping file map | Orientation call that inspects the project, every session, and overlapping files without modifying state. |
| `fork` | `from? (default "main"), at?, name?, count? (1..8), project?, session?, path?` | created session name(s), path(s), branch(es), port block(s) | Creates one or up to 8 identical copy-on-write sessions from main, a live session, or a checkpoint. |
| `checkpoint` | `label?, session?, path?, project?` | checkpoint label, session name, elapsed ms | Saves tracked files, staged index, untracked files, .git state, and ignored directories before risky edits. |
| `rewind` | `label (required, or "latest"), session?, path?, project?` | restored label, saved_as (pre-rewind-N), restarted services | Saves the replaced tree as pre-rewind-N first, restores the checkpoint in place, and restarts session services. |
| `conflicts` | `project?, session?, path?` | changed files per session, clean overlapping pairs, conflicting pairs with file lists | Snapshots dirty trees into throwaway git objects and runs parallel merge-tree checks without touching HEAD or the index. |
| `land` | `commit_message?, test?, into?, timeout_secs? (1..1500), session?, path?, project?` | status: landed | nothing_to_land | uncommitted_changes | conflicts | tests_failed | timed_out | target_blocked | target_moving | Commits dirty edits if requested, rebases onto target, runs queued tests, blocks clobbering untracked/ignored files, and fast-forwards with --ff-only. |
| `preview` | `command?, stop? (bool), session?, path?, project?` | preview URL (http://localhost:<port>), service state | Starts a session dev server behind an on-demand wake-on-request TCP gateway, or stops it when stop is true. |
| `discard` | `keep_work? (bool, default true), session?, path?, project?` | removed session name, saved branch ref if keep_work is true | Removes a session after saving uncommitted work and local branches to ocean-graft/<name> unless keep_work is false. |

## Coding agent registration

| Agent | Setup command | Files updated |
| --- | --- | --- |
| Claude Code | `claude plugin install ocean-graft --marketplace viveky259259/ocean-graft` | Plugin manifest, MCP server, 6 lifecycle hooks |
| Codex | `ocean-graft setup codex` | `~/.codex/config.toml`, `AGENTS.md` |
| Cursor | `ocean-graft setup cursor` | `~/.cursor/mcp.json`, `AGENTS.md` |
| Gemini CLI | `ocean-graft setup gemini` | `~/.gemini/settings.json`, `GEMINI.md` |
| OpenCode | `ocean-graft setup opencode` | `~/.config/opencode/opencode.json`, `AGENTS.md` |

## Claude Code lifecycle hooks (`ocean-graft hook <event>`)

- `worktree-create`: Routes `claude --worktree` and subagents with `isolation: worktree` into warm copy-on-write sessions, inheriting parent uncommitted edits when nested.
- `worktree-remove`: Saves unfinished edits and branches to `ocean-graft/<name>` before deleting the session.
- `stop`: Auto-checkpoints modified sessions at the end of each Claude turn as `turn-N`. Never exits with code 2.
- `session-start`: Injects active session orientation context at session startup.
- `prompt`: Marks the active session touched on each user prompt so `reap` keeps its preview server warm.
