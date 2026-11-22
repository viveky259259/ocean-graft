// Complete validated reference of all 33 ocean-graft CLI commands with 2 to 5 use cases each.
window.OCEAN_GRAFT_COMMANDS = [
  // Sessions and templates (12)
  {
    name: "init",
    sig: "init [REPO] [--setup CMD] [--copy PATH] [--branch B] [--port-base N]",
    cat: "lifecycle",
    catLabel: "Templates",
    summary: "Clones a git repository into a warm template and runs the setup command once.",
    open: true,
    usecases: [
      {
        title: "Warm a repository once with installed packages and ignored env files",
        cmd: 'ocean-graft init --setup "npm ci" --copy .env',
      },
      {
        title: "Track a non-default integration branch",
        cmd: 'ocean-graft init --branch develop --setup "cargo fetch"',
      },
      {
        title: "Limit setup reruns on refresh to specific lockfiles",
        cmd: 'ocean-graft init --setup "uv sync" --setup-input pyproject.toml --setup-input uv.lock',
      },
      {
        title: "Assign a separate port range for a second project",
        cmd: 'ocean-graft init --port-base 5200 --setup "npm ci"',
      },
    ],
  },
  {
    name: "new",
    sig: "new NAME [--from SESSION [--at CHECKPOINT]]",
    cat: "lifecycle",
    catLabel: "Sessions",
    summary: "Creates a copy-on-write session from the latest template, another session, or a checkpoint.",
    open: true,
    usecases: [
      {
        title: "Spawn a warm isolated workspace on branch ocean-graft/search",
        cmd: "ocean-graft new search",
      },
      {
        title: "Branch off a running session while keeping its uncommitted and ignored files",
        cmd: "ocean-graft new fix-v2 --from fix",
      },
      {
        title: "Start a fresh attempt from an earlier checkpoint of another session",
        cmd: "ocean-graft new retry --from fix --at before-migration",
      },
    ],
  },
  {
    name: "fork",
    sig: "fork SOURCE NAME [--at CHECKPOINT]",
    cat: "lifecycle",
    catLabel: "Sessions",
    summary: "Clones an existing session as it stands now, including uncommitted and ignored files.",
    open: true,
    usecases: [
      {
        title: "Duplicate a dirty session to try an alternative implementation",
        cmd: "ocean-graft fork auth auth-alt",
      },
      {
        title: "Fork from a named checkpoint to compare two approaches from the same base",
        cmd: "ocean-graft fork auth auth-jwt --at schema-ready",
      },
      {
        title: "Give a nested subagent the parent session state without mutating the parent",
        cmd: "ocean-graft fork parent-task sub-audit",
      },
    ],
  },
  {
    name: "ls",
    sig: "ls",
    cat: "lifecycle",
    catLabel: "Sessions",
    summary: "Lists every session with its branch, commits, dirty files, port block, and disk use. Alias: list.",
    usecases: [
      {
        title: "Inspect all active sessions and uncommitted file counts",
        cmd: "ocean-graft ls",
      },
      {
        title: "Use the list alias in shell pipelines without broken-pipe panics",
        cmd: "ocean-graft list | head -n 10",
      },
    ],
  },
  {
    name: "status",
    sig: "status NAME",
    cat: "lifecycle",
    catLabel: "Sessions",
    summary: "Shows one session in detail, including its path, ports, checkpoints, and services.",
    usecases: [
      {
        title: "Inspect one session's branch, port range, checkpoints, and running services",
        cmd: "ocean-graft status search",
      },
      {
        title: "Check whether uncommitted edits or unimported commits remain before removal",
        cmd: "ocean-graft status fix-limit",
      },
    ],
  },
  {
    name: "path",
    sig: "path NAME",
    cat: "lifecycle",
    catLabel: "Sessions",
    summary: "Prints a session's directory path so shells, editors, and agents can target it directly.",
    usecases: [
      {
        title: "Change your shell into an isolated session checkout",
        cmd: 'cd "$(ocean-graft path search)"',
      },
      {
        title: "Open a session checkout in an editor or external agent CLI",
        cmd: 'code "$(ocean-graft path tags)"',
      },
    ],
  },
  {
    name: "diff",
    sig: "diff NAME [--stat]",
    cat: "lifecycle",
    catLabel: "Sessions",
    summary: "Shows everything a session changed relative to its base commit, including untracked files.",
    usecases: [
      {
        title: "Review the complete patch for a session including newly created untracked files",
        cmd: "ocean-graft diff search",
      },
      {
        title: "Print a compact changed-file summary when comparing candidate sessions",
        cmd: "ocean-graft diff search --stat",
      },
    ],
  },
  {
    name: "refresh",
    sig: "refresh",
    cat: "lifecycle",
    catLabel: "Templates",
    summary: "Builds a new template generation from the tracked branch HEAD, rerunning setup only when lockfiles change.",
    usecases: [
      {
        title: "Advance the warm template after landing commits on main without reinstalling packages",
        cmd: "ocean-graft refresh",
      },
      {
        title: "Rebuild the warm template and rerun setup after a lockfile change",
        cmd: "git pull && ocean-graft refresh",
      },
    ],
  },
  {
    name: "gc",
    sig: "gc",
    cat: "lifecycle",
    catLabel: "Templates",
    summary: "Deletes old template layers and generations that no remaining session references.",
    usecases: [
      {
        title: "Reclaim superseded template generations after updating to a newer generation",
        cmd: "ocean-graft gc",
      },
      {
        title: "Free disk space right after removing old sessions",
        cmd: "ocean-graft rm old-feat && ocean-graft gc",
      },
    ],
  },
  {
    name: "info",
    sig: "info",
    cat: "lifecycle",
    catLabel: "Templates",
    summary: "Shows the storage backend, tracked branch, template generations, and disk use.",
    usecases: [
      {
        title: "Verify whether the project uses APFS clone, OverlayFS, or Linux reflinks",
        cmd: "ocean-graft info",
      },
      {
        title: "Audit disk usage across templates, sessions, and checkpoints",
        cmd: "ocean-graft info",
      },
    ],
  },
  {
    name: "up",
    sig: "up",
    cat: "lifecycle",
    catLabel: "Lifecycle",
    summary: "Mounts every OverlayFS session after a host reboot or unmount.",
    usecases: [
      {
        title: "Remount all Linux OverlayFS sessions after rebooting a dev box",
        cmd: "ocean-graft up",
      },
      {
        title: "Ensure every session path is mounted before checking status",
        cmd: "ocean-graft up && ocean-graft ls",
      },
    ],
  },
  {
    name: "down",
    sig: "down",
    cat: "lifecycle",
    catLabel: "Lifecycle",
    summary: "Unmounts every OverlayFS session cleanly without deleting session state.",
    usecases: [
      {
        title: "Unmount all OverlayFS session views cleanly before system maintenance",
        cmd: "ocean-graft down",
      },
      {
        title: "Release active kernel mounts while keeping upper layers and commits on disk",
        cmd: "ocean-graft down",
      },
    ],
  },

  // Checkpoints, conflicts, and land (6)
  {
    name: "checkpoint",
    sig: "checkpoint NAME [LABEL]",
    cat: "safety",
    catLabel: "Checkpoints",
    summary: "Saves a whole-state snapshot of a session, including tracked, staged, untracked, .git, and ignored trees.",
    usecases: [
      {
        title: "Save a named snapshot before a schema migration or major dependency upgrade",
        cmd: "ocean-graft checkpoint auth before-upgrade",
      },
      {
        title: "Take a fast auto-numbered snapshot during exploratory work",
        cmd: "ocean-graft checkpoint auth",
      },
      {
        title: "Preserve node_modules and build artifacts alongside git state",
        cmd: "ocean-graft checkpoint web before-vite-bump",
      },
    ],
  },
  {
    name: "rewind",
    sig: "rewind NAME LABEL",
    cat: "safety",
    catLabel: "Checkpoints",
    summary: "Saves the current state as pre-rewind-N, restores the named checkpoint, and restarts services.",
    usecases: [
      {
        title: "Recover deleted source files and node_modules in milliseconds",
        cmd: "ocean-graft rewind risky before-migration",
      },
      {
        title: "Undo a rewind by restoring the automatic pre-rewind snapshot",
        cmd: "ocean-graft rewind risky pre-rewind-1",
      },
      {
        title: "Restore in place while an interactive shell stays open inside the session",
        cmd: "ocean-graft rewind auth before-upgrade",
      },
    ],
  },
  {
    name: "conflicts",
    sig: "conflicts",
    cat: "safety",
    catLabel: "Conflicts",
    summary: "Checks overlapping pairs across dirty and committed sessions via non-destructive git merge-tree.",
    usecases: [
      {
        title: "Catch line-level collisions across parallel agents before anyone commits",
        cmd: "ocean-graft conflicts",
      },
      {
        title: "Distinguish overlapping files that merge cleanly from true conflicts",
        cmd: "ocean-graft conflicts",
      },
      {
        title: "Detect file-versus-directory path collisions before landing sessions",
        cmd: "ocean-graft conflicts",
      },
    ],
  },
  {
    name: "land",
    sig: "land NAME [-m MSG] [--test CMD | --no-test] [--into BRANCH] [--timeout SECS]",
    cat: "safety",
    catLabel: "Landing",
    summary: "Rebases a session onto the target branch, runs queued tests, protects ignored files, and fast-forwards.",
    usecases: [
      {
        title: "Commit dirty edits, rebase onto main, run queued tests, and fast-forward",
        cmd: 'ocean-graft land fix-limit -m "fix paging limit"',
      },
      {
        title: "Land a session into a release or feature branch instead of main",
        cmd: "ocean-graft land search --into release-0.2",
      },
      {
        title: "Run a targeted test command instead of the default test suite",
        cmd: 'ocean-graft land tags --test "npx vitest run test/tags.test.ts"',
      },
      {
        title: "Fast-forward a documentation change without running tests",
        cmd: 'ocean-graft land docs-fix -m "update docs" --no-test',
      },
      {
        title: "Set a strict time limit on slow integration tests",
        cmd: "ocean-graft land big-refactor --timeout 600",
      },
    ],
  },
  {
    name: "import",
    sig: "import [NAMES...] [--all]",
    cat: "safety",
    catLabel: "Safety",
    summary: "Copies session commits into the source repository as ocean-graft/<name> branches without touching HEAD.",
    usecases: [
      {
        title: "Fetch one session into the source repository for manual review or cherry-picking",
        cmd: "ocean-graft import search",
      },
      {
        title: "Back up commits from every active session as local branches at once",
        cmd: "ocean-graft import --all",
      },
    ],
  },
  {
    name: "rm",
    sig: "rm NAME [--force]",
    cat: "safety",
    catLabel: "Safety",
    summary: "Removes a session after verifying no uncommitted edits, local branches, or stashes would be lost.",
    usecases: [
      {
        title: "Clean up a session safely once its commits are landed or imported",
        cmd: "ocean-graft rm fix-limit",
      },
      {
        title: "Force-delete an abandoned experiment that still has dirty files",
        cmd: "ocean-graft rm --force dead-end",
      },
    ],
  },

  // Execution, queue, and previews (10)
  {
    name: "exec",
    sig: "exec [--sandbox] NAME -- COMMAND...",
    cat: "runtime",
    catLabel: "Execution",
    summary: "Runs a command inside a session with OCEAN_GRAFT_SESSION, OCEAN_GRAFT_PORT, and PORT set.",
    usecases: [
      {
        title: "Run tests inside a session with its dedicated port environment variables set",
        cmd: "ocean-graft exec search -- npx vitest run",
      },
      {
        title: "Block writes outside the session directory and hide sibling sessions with --sandbox",
        cmd: "ocean-graft exec --sandbox risky -- npm test",
      },
      {
        title: "Execute one-off scripts or migrations without leaving your current directory",
        cmd: "ocean-graft exec auth -- npm run migrate",
      },
    ],
  },
  {
    name: "shell",
    sig: "shell [--sandbox] NAME",
    cat: "runtime",
    catLabel: "Execution",
    summary: "Opens your login shell inside a session with its port variables and optional write sandbox.",
    usecases: [
      {
        title: "Drop into an interactive shell configured for a session's directory and ports",
        cmd: "ocean-graft shell search",
      },
      {
        title: "Debug an agent's workspace inside the accidental-write guardrail",
        cmd: "ocean-graft shell --sandbox risky",
      },
    ],
  },
  {
    name: "run",
    sig: "run [NAME] [--slots K] [--sandbox] -- COMMAND...",
    cat: "runtime",
    catLabel: "Job queue",
    summary: "Runs a heavy test or build command in a session once enough machine-wide queue slots are free.",
    usecases: [
      {
        title: "Throttle parallel test suites through the lock-file slot queue",
        cmd: "ocean-graft run search -- npx vitest run",
      },
      {
        title: "Omit the session name when running from inside a session checkout",
        cmd: "ocean-graft run -- cargo test",
      },
      {
        title: "Reserve multiple slots for a heavy multi-core build to prevent RAM exhaustion",
        cmd: "ocean-graft run web --slots 2 -- npm run build",
      },
      {
        title: "Combine slot throttling with the write sandbox",
        cmd: "ocean-graft run --sandbox --slots 2 auth -- npx vitest run",
      },
    ],
  },
  {
    name: "queue",
    sig: "queue [--slots N]",
    cat: "runtime",
    catLabel: "Job queue",
    summary: "Displays running and waiting jobs across every project on the machine, or updates the slot cap.",
    usecases: [
      {
        title: "Inspect active and waiting queued builds across all repositories",
        cmd: "ocean-graft queue",
      },
      {
        title: "Limit machine-wide test concurrency to two slots on a memory-constrained laptop",
        cmd: "ocean-graft queue --slots 2",
      },
    ],
  },
  {
    name: "serve",
    sig: "serve NAME [--as SERVICE] [--on-demand] -- COMMAND...",
    cat: "runtime",
    catLabel: "Previews",
    summary: "Starts a long-running service in its own process group, optionally behind a wake-on-request TCP gateway.",
    usecases: [
      {
        title: "Start a dev server behind a 3.3 MB gateway that wakes on the next HTTP request",
        cmd: "ocean-graft serve tags --on-demand -- npm start",
      },
      {
        title: "Run a second named background worker inside the same session's port block",
        cmd: "ocean-graft serve tags --as worker -- npm run worker",
      },
      {
        title: "Launch a direct always-on dev server on the session's assigned port",
        cmd: "ocean-graft serve search -- npm run dev",
      },
    ],
  },
  {
    name: "services",
    sig: "services",
    cat: "runtime",
    catLabel: "Previews",
    summary: "Lists every service in the project with its port, running or asleep status, RSS memory, and idle time.",
    usecases: [
      {
        title: "Check preview URLs, live memory usage, and idle timers across all sessions",
        cmd: "ocean-graft services",
      },
      {
        title: "Confirm that reaped servers are asleep behind low-memory gateways",
        cmd: "ocean-graft services",
      },
    ],
  },
  {
    name: "stop",
    sig: "stop NAME [SERVICE]",
    cat: "runtime",
    catLabel: "Previews",
    summary: "Stops all services in a session, or only the named service, verifying kernel PID start times first.",
    usecases: [
      {
        title: "Stop one background worker while leaving the web server running",
        cmd: "ocean-graft stop tags worker",
      },
      {
        title: "Shut down every service and gateway attached to a session",
        cmd: "ocean-graft stop tags",
      },
    ],
  },
  {
    name: "reap",
    sig: "reap [--idle DURATION] [--watch INTERVAL]",
    cat: "runtime",
    catLabel: "Previews",
    summary: "Stops services in idle sessions across every project while keeping on-demand gateways listening.",
    usecases: [
      {
        title: "Reclaim RAM from dev servers idle for more than 15 minutes",
        cmd: "ocean-graft reap --idle 15m",
      },
      {
        title: "Put all running preview servers to sleep immediately after a review",
        cmd: "ocean-graft reap --idle 0s",
      },
      {
        title: "Run a periodic reaper loop in a dedicated terminal tab",
        cmd: "ocean-graft reap --idle 15m --watch 1m",
      },
    ],
  },
  {
    name: "wake",
    sig: "wake NAME",
    cat: "runtime",
    catLabel: "Previews",
    summary: "Restarts services that reap stopped while a session was idle.",
    usecases: [
      {
        title: "Pre-warm a reaped session's dev server before running browser checks",
        cmd: "ocean-graft wake tags",
      },
      {
        title: "Bring non-gateway background services back online after reap",
        cmd: "ocean-graft wake alpha",
      },
    ],
  },
  {
    name: "touch",
    sig: "touch NAME",
    cat: "runtime",
    catLabel: "Previews",
    summary: "Updates a session's activity timestamp so reap keeps its services running.",
    usecases: [
      {
        title: "Reset a session's idle timer from a custom editor or agent turn hook",
        cmd: "ocean-graft touch tags",
      },
      {
        title: "Keep a preview server warm during manual debugging",
        cmd: "ocean-graft touch search",
      },
    ],
  },

  // Agents, MCP, and hooks (5)
  {
    name: "setup",
    sig: "setup AGENTS... [--global | --no-instructions] [--dry-run] [--command PATH]",
    cat: "agents",
    catLabel: "Agents",
    summary: "Registers ocean-graft mcp in Codex, Cursor, Gemini CLI, or OpenCode configs and syncs agent instructions.",
    usecases: [
      {
        title: "Configure MCP and repo instructions for every installed coding agent at once",
        cmd: "ocean-graft setup all",
      },
      {
        title: "Preview exact config and markdown changes without modifying any files",
        cmd: "ocean-graft setup all --dry-run",
      },
      {
        title: "Write instructions into each agent's global file instead of the repository",
        cmd: "ocean-graft setup codex gemini --global",
      },
      {
        title: "Register only the MCP server without touching AGENTS.md or GEMINI.md",
        cmd: "ocean-graft setup cursor --no-instructions",
      },
    ],
  },
  {
    name: "instructions",
    sig: "instructions",
    cat: "agents",
    catLabel: "Agents",
    summary: "Prints the neutral agent instructions derived from the plugin SKILL.md.",
    usecases: [
      {
        title: "Inspect the exact workflow section that ocean-graft setup writes to AGENTS.md",
        cmd: "ocean-graft instructions",
      },
      {
        title: "Pipe the instructions into a custom agent prompt or system config",
        cmd: "ocean-graft instructions > .agent-rules.md",
      },
    ],
  },
  {
    name: "mcp",
    sig: "mcp",
    cat: "agents",
    catLabel: "MCP",
    summary: "Serves all 8 ocean-graft tools over JSON-RPC 2.0 MCP on stdin and stdout.",
    usecases: [
      {
        title: "Start the stdio MCP server from Claude Code, Codex, Cursor, Gemini CLI, or OpenCode",
        cmd: "ocean-graft mcp",
      },
      {
        title: "Bind the MCP server to a specific repository when launched from another directory",
        cmd: "ocean-graft --project /path/to/repo mcp",
      },
    ],
  },
  {
    name: "api",
    sig: "api TOOL '[JSON]'",
    cat: "agents",
    catLabel: "JSON API",
    summary: "Invokes any MCP tool directly from the shell with JSON arguments and prints its JSON result.",
    usecases: [
      {
        title: "Read structured project, session, checkpoint, and overlap state in scripts",
        cmd: "ocean-graft api status '{}'",
      },
      {
        title: "Fork multiple identical candidate workspaces for a best-of-N run",
        cmd: "ocean-graft api fork '{\"name\":\"cand\",\"count\":3}'",
      },
      {
        title: "Run rebase, queued tests, and fast-forward landing from automation or CI",
        cmd: "ocean-graft api land '{\"session\":\"fix\",\"commit_message\":\"fix bug\"}'",
      },
      {
        title: "Discard losing candidate sessions while saving WIP branches by default",
        cmd: "ocean-graft api discard '{\"session\":\"cand-2\"}'",
      },
    ],
  },
  {
    name: "hook",
    sig: "hook EVENT",
    cat: "agents",
    catLabel: "Claude hooks",
    summary: "Handles Claude Code lifecycle hook events from stdin JSON without blocking turns.",
    usecases: [
      {
        title: "Route claude --worktree and worktree subagents into warm sessions",
        cmd: "ocean-graft hook worktree-create",
      },
      {
        title: "Save unfinished work to ocean-graft/<name> when a worktree closes",
        cmd: "ocean-graft hook worktree-remove",
      },
      {
        title: "Auto-checkpoint modified sessions at the end of every agent turn",
        cmd: "ocean-graft hook stop",
      },
      {
        title: "Inject session orientation context when a Claude Code session starts",
        cmd: "ocean-graft hook session-start",
      },
      {
        title: "Reset the active session's idle timer on each user prompt",
        cmd: "ocean-graft hook prompt",
      },
    ],
  },
];
