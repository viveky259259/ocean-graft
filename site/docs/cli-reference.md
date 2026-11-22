# ocean-graft CLI Reference (33 Commands, 88 Validated Use Cases)

Version: 0.2.1 | Updated: 2026-11-23

Every command below was validated live against `ocean-graft 0.2.1` on `demo/notes-app`. Run any command from the repository root or from inside a session directory, or pass `--project <path>` (env `OCEAN_GRAFT_PROJECT`).

## `ocean-graft init [REPO] [--setup CMD] [--copy PATH] [--branch B] [--port-base N]`
Category: Templates

Clones a git repository into a warm template and runs the setup command once.

- Warm a repository once with installed packages and ignored env files: `ocean-graft init --setup "npm ci" --copy .env`
- Track a non-default integration branch: `ocean-graft init --branch develop --setup "cargo fetch"`
- Limit setup reruns on refresh to specific lockfiles: `ocean-graft init --setup "uv sync" --setup-input pyproject.toml --setup-input uv.lock`
- Assign a separate port range for a second project: `ocean-graft init --port-base 5200 --setup "npm ci"`

## `ocean-graft new NAME [--from SESSION [--at CHECKPOINT]]`
Category: Sessions

Creates a copy-on-write session from the latest template, another session, or a checkpoint.

- Spawn a warm isolated workspace on branch ocean-graft/search: `ocean-graft new search`
- Branch off a running session while keeping its uncommitted and ignored files: `ocean-graft new fix-v2 --from fix`
- Start a fresh attempt from an earlier checkpoint of another session: `ocean-graft new retry --from fix --at before-migration`

## `ocean-graft fork SOURCE NAME [--at CHECKPOINT]`
Category: Sessions

Clones an existing session as it stands now, including uncommitted and ignored files.

- Duplicate a dirty session to try an alternative implementation: `ocean-graft fork auth auth-alt`
- Fork from a named checkpoint to compare two approaches from the same base: `ocean-graft fork auth auth-jwt --at schema-ready`
- Give a nested subagent the parent session state without mutating the parent: `ocean-graft fork parent-task sub-audit`

## `ocean-graft ls`
Category: Sessions

Lists every session with its branch, commits, dirty files, port block, and disk use. Alias: list.

- Inspect all active sessions and uncommitted file counts: `ocean-graft ls`
- Use the list alias in shell pipelines without broken-pipe panics: `ocean-graft list | head -n 10`

## `ocean-graft status NAME`
Category: Sessions

Shows one session in detail, including its path, ports, checkpoints, and services.

- Inspect one session's branch, port range, checkpoints, and running services: `ocean-graft status search`
- Check whether uncommitted edits or unimported commits remain before removal: `ocean-graft status fix-limit`

## `ocean-graft path NAME`
Category: Sessions

Prints a session's directory path so shells, editors, and agents can target it directly.

- Change your shell into an isolated session checkout: `cd "$(ocean-graft path search)"`
- Open a session checkout in an editor or external agent CLI: `code "$(ocean-graft path tags)"`

## `ocean-graft diff NAME [--stat]`
Category: Sessions

Shows everything a session changed relative to its base commit, including untracked files.

- Review the complete patch for a session including newly created untracked files: `ocean-graft diff search`
- Print a compact changed-file summary when comparing candidate sessions: `ocean-graft diff search --stat`

## `ocean-graft refresh`
Category: Templates

Builds a new template generation from the tracked branch HEAD, rerunning setup only when lockfiles change.

- Advance the warm template after landing commits on main without reinstalling packages: `ocean-graft refresh`
- Rebuild the warm template and rerun setup after a lockfile change: `git pull && ocean-graft refresh`

## `ocean-graft gc`
Category: Templates

Deletes old template layers and generations that no remaining session references.

- Reclaim superseded template generations after updating to a newer generation: `ocean-graft gc`
- Free disk space right after removing old sessions: `ocean-graft rm old-feat && ocean-graft gc`

## `ocean-graft info`
Category: Templates

Shows the storage backend, tracked branch, template generations, and disk use.

- Verify whether the project uses APFS clone, OverlayFS, or Linux reflinks: `ocean-graft info`
- Audit disk usage across templates, sessions, and checkpoints: `ocean-graft info`

## `ocean-graft up`
Category: Lifecycle

Mounts every OverlayFS session after a host reboot or unmount.

- Remount all Linux OverlayFS sessions after rebooting a dev box: `ocean-graft up`
- Ensure every session path is mounted before checking status: `ocean-graft up && ocean-graft ls`

## `ocean-graft down`
Category: Lifecycle

Unmounts every OverlayFS session cleanly without deleting session state.

- Unmount all OverlayFS session views cleanly before system maintenance: `ocean-graft down`
- Release active kernel mounts while keeping upper layers and commits on disk: `ocean-graft down`

## `ocean-graft checkpoint NAME [LABEL]`
Category: Checkpoints

Saves a whole-state snapshot of a session, including tracked, staged, untracked, .git, and ignored trees.

- Save a named snapshot before a schema migration or major dependency upgrade: `ocean-graft checkpoint auth before-upgrade`
- Take a fast auto-numbered snapshot during exploratory work: `ocean-graft checkpoint auth`
- Preserve node_modules and build artifacts alongside git state: `ocean-graft checkpoint web before-vite-bump`

## `ocean-graft rewind NAME LABEL`
Category: Checkpoints

Saves the current state as pre-rewind-N, restores the named checkpoint, and restarts services.

- Recover deleted source files and node_modules in milliseconds: `ocean-graft rewind risky before-migration`
- Undo a rewind by restoring the automatic pre-rewind snapshot: `ocean-graft rewind risky pre-rewind-1`
- Restore in place while an interactive shell stays open inside the session: `ocean-graft rewind auth before-upgrade`

## `ocean-graft conflicts`
Category: Conflicts

Checks overlapping pairs across dirty and committed sessions via non-destructive git merge-tree.

- Catch line-level collisions across parallel agents before anyone commits: `ocean-graft conflicts`
- Distinguish overlapping files that merge cleanly from true conflicts: `ocean-graft conflicts`
- Detect file-versus-directory path collisions before landing sessions: `ocean-graft conflicts`

## `ocean-graft land NAME [-m MSG] [--test CMD | --no-test] [--into BRANCH] [--timeout SECS]`
Category: Landing

Rebases a session onto the target branch, runs queued tests, protects ignored files, and fast-forwards.

- Commit dirty edits, rebase onto main, run queued tests, and fast-forward: `ocean-graft land fix-limit -m "fix paging limit"`
- Land a session into a release or feature branch instead of main: `ocean-graft land search --into release-0.2`
- Run a targeted test command instead of the default test suite: `ocean-graft land tags --test "npx vitest run test/tags.test.ts"`
- Fast-forward a documentation change without running tests: `ocean-graft land docs-fix -m "update docs" --no-test`
- Set a strict time limit on slow integration tests: `ocean-graft land big-refactor --timeout 600`

## `ocean-graft import [NAMES...] [--all]`
Category: Safety

Copies session commits into the source repository as ocean-graft/<name> branches without touching HEAD.

- Fetch one session into the source repository for manual review or cherry-picking: `ocean-graft import search`
- Back up commits from every active session as local branches at once: `ocean-graft import --all`

## `ocean-graft rm NAME [--force]`
Category: Safety

Removes a session after verifying no uncommitted edits, local branches, or stashes would be lost.

- Clean up a session safely once its commits are landed or imported: `ocean-graft rm fix-limit`
- Force-delete an abandoned experiment that still has dirty files: `ocean-graft rm --force dead-end`

## `ocean-graft exec [--sandbox] NAME -- COMMAND...`
Category: Execution

Runs a command inside a session with OCEAN_GRAFT_SESSION, OCEAN_GRAFT_PORT, and PORT set.

- Run tests inside a session with its dedicated port environment variables set: `ocean-graft exec search -- npx vitest run`
- Block writes outside the session directory and hide sibling sessions with --sandbox: `ocean-graft exec --sandbox risky -- npm test`
- Execute one-off scripts or migrations without leaving your current directory: `ocean-graft exec auth -- npm run migrate`

## `ocean-graft shell [--sandbox] NAME`
Category: Execution

Opens your login shell inside a session with its port variables and optional write sandbox.

- Drop into an interactive shell configured for a session's directory and ports: `ocean-graft shell search`
- Debug an agent's workspace inside the accidental-write guardrail: `ocean-graft shell --sandbox risky`

## `ocean-graft run [NAME] [--slots K] [--sandbox] -- COMMAND...`
Category: Job queue

Runs a heavy test or build command in a session once enough machine-wide queue slots are free.

- Throttle parallel test suites through the lock-file slot queue: `ocean-graft run search -- npx vitest run`
- Omit the session name when running from inside a session checkout: `ocean-graft run -- cargo test`
- Reserve multiple slots for a heavy multi-core build to prevent RAM exhaustion: `ocean-graft run web --slots 2 -- npm run build`
- Combine slot throttling with the write sandbox: `ocean-graft run --sandbox --slots 2 auth -- npx vitest run`

## `ocean-graft queue [--slots N]`
Category: Job queue

Displays running and waiting jobs across every project on the machine, or updates the slot cap.

- Inspect active and waiting queued builds across all repositories: `ocean-graft queue`
- Limit machine-wide test concurrency to two slots on a memory-constrained laptop: `ocean-graft queue --slots 2`

## `ocean-graft serve NAME [--as SERVICE] [--on-demand] -- COMMAND...`
Category: Previews

Starts a long-running service in its own process group, optionally behind a wake-on-request TCP gateway.

- Start a dev server behind a 3.3 MB gateway that wakes on the next HTTP request: `ocean-graft serve tags --on-demand -- npm start`
- Run a second named background worker inside the same session's port block: `ocean-graft serve tags --as worker -- npm run worker`
- Launch a direct always-on dev server on the session's assigned port: `ocean-graft serve search -- npm run dev`

## `ocean-graft services`
Category: Previews

Lists every service in the project with its port, running or asleep status, RSS memory, and idle time.

- Check preview URLs, live memory usage, and idle timers across all sessions: `ocean-graft services`
- Confirm that reaped servers are asleep behind low-memory gateways: `ocean-graft services`

## `ocean-graft stop NAME [SERVICE]`
Category: Previews

Stops all services in a session, or only the named service, verifying kernel PID start times first.

- Stop one background worker while leaving the web server running: `ocean-graft stop tags worker`
- Shut down every service and gateway attached to a session: `ocean-graft stop tags`

## `ocean-graft reap [--idle DURATION] [--watch INTERVAL]`
Category: Previews

Stops services in idle sessions across every project while keeping on-demand gateways listening.

- Reclaim RAM from dev servers idle for more than 15 minutes: `ocean-graft reap --idle 15m`
- Put all running preview servers to sleep immediately after a review: `ocean-graft reap --idle 0s`
- Run a periodic reaper loop in a dedicated terminal tab: `ocean-graft reap --idle 15m --watch 1m`

## `ocean-graft wake NAME`
Category: Previews

Restarts services that reap stopped while a session was idle.

- Pre-warm a reaped session's dev server before running browser checks: `ocean-graft wake tags`
- Bring non-gateway background services back online after reap: `ocean-graft wake alpha`

## `ocean-graft touch NAME`
Category: Previews

Updates a session's activity timestamp so reap keeps its services running.

- Reset a session's idle timer from a custom editor or agent turn hook: `ocean-graft touch tags`
- Keep a preview server warm during manual debugging: `ocean-graft touch search`

## `ocean-graft setup AGENTS... [--global | --no-instructions] [--dry-run] [--command PATH]`
Category: Agents

Registers ocean-graft mcp in Codex, Cursor, Gemini CLI, or OpenCode configs and syncs agent instructions.

- Configure MCP and repo instructions for every installed coding agent at once: `ocean-graft setup all`
- Preview exact config and markdown changes without modifying any files: `ocean-graft setup all --dry-run`
- Write instructions into each agent's global file instead of the repository: `ocean-graft setup codex gemini --global`
- Register only the MCP server without touching AGENTS.md or GEMINI.md: `ocean-graft setup cursor --no-instructions`

## `ocean-graft instructions`
Category: Agents

Prints the neutral agent instructions derived from the plugin SKILL.md.

- Inspect the exact workflow section that ocean-graft setup writes to AGENTS.md: `ocean-graft instructions`
- Pipe the instructions into a custom agent prompt or system config: `ocean-graft instructions > .agent-rules.md`

## `ocean-graft mcp`
Category: MCP

Serves all 8 ocean-graft tools over JSON-RPC 2.0 MCP on stdin and stdout.

- Start the stdio MCP server from Claude Code, Codex, Cursor, Gemini CLI, or OpenCode: `ocean-graft mcp`
- Bind the MCP server to a specific repository when launched from another directory: `ocean-graft --project /path/to/repo mcp`

## `ocean-graft api TOOL '[JSON]'`
Category: JSON API

Invokes any MCP tool directly from the shell with JSON arguments and prints its JSON result.

- Read structured project, session, checkpoint, and overlap state in scripts: `ocean-graft api status '{}'`
- Fork multiple identical candidate workspaces for a best-of-N run: `ocean-graft api fork '{"name":"cand","count":3}'`
- Run rebase, queued tests, and fast-forward landing from automation or CI: `ocean-graft api land '{"session":"fix","commit_message":"fix bug"}'`
- Discard losing candidate sessions while saving WIP branches by default: `ocean-graft api discard '{"session":"cand-2"}'`

## `ocean-graft hook EVENT`
Category: Claude hooks

Handles Claude Code lifecycle hook events from stdin JSON without blocking turns.

- Route claude --worktree and worktree subagents into warm sessions: `ocean-graft hook worktree-create`
- Save unfinished work to ocean-graft/<name> when a worktree closes: `ocean-graft hook worktree-remove`
- Auto-checkpoint modified sessions at the end of every agent turn: `ocean-graft hook stop`
- Inject session orientation context when a Claude Code session starts: `ocean-graft hook session-start`
- Reset the active session's idle timer on each user prompt: `ocean-graft hook prompt`
