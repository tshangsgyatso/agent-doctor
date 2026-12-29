# agent-doctor

[![Release](https://img.shields.io/github/v/release/tshangsgyatso/agent-doctor)](https://github.com/tshangsgyatso/agent-doctor/releases/latest)
[![CI](https://github.com/tshangsgyatso/agent-doctor/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tshangsgyatso/agent-doctor/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

One command to diagnose broken MCP configs, agent instruction files, leaked secrets, and toolchain traps.

`agent-doctor` is a zero-dependency CLI and GitHub Action for teams running Cursor, Claude Desktop, Claude Code, Codex, and Windsurf. Point it at a repo and it reports syntax errors, missing binaries, insecure remote transports, hardcoded API keys, unpinned `npx`/`uvx` launches, and context-file hygiene — with a deterministic health score from 0 to 100.

```bash
npx github:tshangsgyatso/agent-doctor
```

## Why it exists

Agent configs fail in quiet ways: a trailing comma that one client accepts and another rejects, an MCP server whose binary is not on `PATH`, a `sk-` key pasted into `mcp.json`, or `npx -y some-package` pulling whatever is latest on Monday morning. Those failures show up as “the agent is dumb today,” not as a compiler error.

`agent-doctor` makes that class of failure visible in local terminals and pull requests.

## Quickstart

```bash
# Scan the current workspace
npx github:tshangsgyatso/agent-doctor

# Scan a specific directory and print remediation hints
npx github:tshangsgyatso/agent-doctor ./my-repo --fix-hints

# Inspect one file
npx github:tshangsgyatso/agent-doctor --config .cursor/mcp.json

# Also include user-level Cursor / Claude / Codex / Windsurf configs
npx github:tshangsgyatso/agent-doctor --home

# Machine-readable output
npx github:tshangsgyatso/agent-doctor --format json
npx github:tshangsgyatso/agent-doctor --format sarif > agent-doctor.sarif
npx github:tshangsgyatso/agent-doctor --format markdown --fix-hints
```

Requires Node.js 20 or newer. No runtime dependencies.

agent-doctor is not published to npm. The `agent-doctor` name on npm belongs to a different project, so install straight from GitHub with `npx github:tshangsgyatso/agent-doctor`, or clone the repo and run `node dist/cli.js`.

### Sample terminal output

```text
agent-doctor 0.1.0
Scanning /repo/examples/broken-mcp

Files: .cursor/mcp.json, mcp.json, AGENTS.md, .codex/config.toml

.cursor/mcp.json
  error  AD003  Server 'missing-entry' is missing command or url
         .cursor/mcp.json:4:22
  error  AD101  Server 'ghost-bin' command 'definitely-not-a-real-mcp-binary' was not found on PATH or at the given path
         .cursor/mcp.json:7:18
  warn   AD103  Server 'remote-http' uses http:// for non-localhost host 'mcp.example.com'
         .cursor/mcp.json:11:20
  warn   AD301  Server 'filesystem' runs unpinned npx package '@modelcontextprotocol/server-filesystem'
         .cursor/mcp.json:18:19
  warn   AD303  Server 'filesystem' grants overly broad filesystem access via '/'
         .cursor/mcp.json:18:19
  error  AD005  Duplicate key 'dup' at mcpServers.dup
         .cursor/mcp.json:34:5
mcp.json
  error  AD001  Invalid JSON/JSONC: Expected ',' or '}' in object
         mcp.json:5:7

Health score: 0/100
9 errors, 6 warnings, 0 info
```

Run `node dist/cli.js examples/broken-mcp --fix-hints` in this repository for the live report.

## What it scans

Workspace discovery looks for:

- `.cursor/mcp.json`
- `mcp.json`
- `.mcp.json`
- `claude_desktop_config.json`
- `CLAUDE.md`
- `AGENTS.md`
- `.cursorrules`
- `.codex/config.toml`

`--home` adds user-level locations for Cursor, Claude Desktop, Claude Code, Codex, and Windsurf.

JSONC is supported, including comments and trailing commas. Codex TOML is parsed with a built-in reader.

## Rules

| ID | Severity | Category | What it catches |
| --- | --- | --- | --- |
| AD001 | error | Syntax | Invalid JSON, JSONC, or TOML, with line and column |
| AD002 | error | Syntax | Missing `mcpServers` / `mcp_servers` structure |
| AD003 | error | Syntax | Server missing both `command` and `url` |
| AD004 | error | Syntax | `args` is not an array of strings |
| AD005 | error | Syntax | Duplicate object keys |
| AD006 | error | Syntax | Server entry is not an object |
| AD101 | error | Runtime | Command missing from `PATH` or absolute path does not exist |
| AD102 | error | Runtime | Invalid or unsupported MCP URL |
| AD103 | warn | Runtime | `http://` used for a non-localhost remote server |
| AD104 | warn | Runtime | Deprecated SSE transport |
| AD201 | error | Secrets | Hardcoded OpenAI-style `sk-` key |
| AD202 | error | Secrets | Hardcoded Anthropic `sk-ant-` key |
| AD203 | error | Secrets | Hardcoded GitHub `ghp_` / `github_pat_` token |
| AD204 | error | Secrets | Hardcoded AWS `AKIA` access key ID |
| AD205 | error | Secrets | Hardcoded Slack `xox` token |
| AD206 | error | Secrets | Generic bearer / secret-like values |
| AD207 | warn | Secrets | `${ENV_VAR}` placeholder is not set |
| AD208 | warn | Secrets | Empty env or secret value |
| AD301 | warn | Security | Unpinned `npx -y <pkg>` |
| AD302 | warn | Security | Unpinned `uvx <pkg>` |
| AD303 | warn | Security | Filesystem args of `/`, `~`, or `$HOME` |
| AD304 | error | Security | `--dangerously-skip-permissions` |
| AD305 | error | Security | `curl \| sh` style pipe-to-shell |
| AD306 | error | Security | `rm -rf` in agent or MCP config |
| AD401 | warn | Context | `CLAUDE.md` / `AGENTS.md` larger than 25KB |
| AD402 | warn | Context | Broken relative file references in instruction files |

Health score starts at 100 and subtracts 12 per error, 4 per warning, and 1 per info finding, floored at 0.

Default exit code is `1` when any error is present, otherwise `0`. `--strict` also fails on warnings.

## GitHub Action

```yaml
name: agent-doctor
on:
  pull_request:
  push:

jobs:
  diagnose:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - uses: tshangsgyatso/agent-doctor@v0.1.0
        with:
          directory: "."
          format: pretty
          strict: "false"
          fix-hints: "true"
```

The Action writes a Markdown summary to the workflow run and exits non-zero when errors are found, so leaked keys and broken MCP configs fail CI instead of landing on `main`.

## Output formats

- `pretty` — colored terminal report (`NO_COLOR` disables ANSI)
- `json` — full findings payload for scripts
- `markdown` — PR comment / job summary
- `sarif` — SARIF 2.1.0 for GitHub code scanning

## Fixtures

This repository includes:

- `examples/clean-workspace` — healthy configs, score 100
- `examples/broken-mcp` — syntax, runtime, transport, and security failures
- `examples/leaked-secrets` — fake credentials for detector coverage

The leaked-secrets fixture uses clearly fake values. Slack `xox` tokens are asserted in unit tests; they are not committed because GitHub push protection blocks even example Slack tokens. Rotate any real credential that ever landed in an agent config.

## Development

```bash
npm ci
npm run build
npm run typecheck
npm test
```

Tests use Node’s built-in `node:test` runner.

## More from Gyatso Tshangs

- [skill-preflight](https://github.com/tshangsgyatso/skill-preflight) — pre-install security inspection for AI Agent Skills, with a 0–100 score and file:line findings ([web inspector](https://skill-preflight.apps.grok.bot))
- [Interaction Patterns](https://interaction-patterns.apps.grok.bot) — 12 interactive post-chat AI UX patterns with copyable React, TypeScript, and Tailwind code
- [Agent Rewind](https://agent-rewind.apps.grok.bot) — replay an AI agent trace, approve or reject steps, rewind and compare Branch A/B forks
- [Knowly Type](https://knowlytype.com) — AI voice input for iOS, macOS, and Windows

## License

MIT © Gyatso Tshangs
