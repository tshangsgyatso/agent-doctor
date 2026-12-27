export class UsageError extends Error {
}
const FORMATS = new Set(["pretty", "json", "markdown", "sarif"]);
export function parseArgs(argv) {
    const options = {
        dir: ".",
        format: "pretty",
        strict: false,
        fixHints: false,
        home: false,
        color: true,
        help: false,
        version: false,
    };
    const positional = [];
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--") {
            positional.push(...argv.slice(i + 1));
            break;
        }
        if (arg === "-h" || arg === "--help") {
            options.help = true;
            continue;
        }
        if (arg === "-v" || arg === "--version") {
            options.version = true;
            continue;
        }
        if (arg === "--strict") {
            options.strict = true;
            continue;
        }
        if (arg === "--fix-hints") {
            options.fixHints = true;
            continue;
        }
        if (arg === "--home") {
            options.home = true;
            continue;
        }
        if (arg === "--no-color") {
            options.color = false;
            continue;
        }
        if (arg === "--config") {
            const value = argv[++i];
            if (!value)
                throw new UsageError("--config requires a path");
            options.config = value;
            continue;
        }
        if (arg.startsWith("--config=")) {
            options.config = arg.slice("--config=".length);
            continue;
        }
        if (arg === "--format") {
            const value = argv[++i];
            if (!value)
                throw new UsageError("--format requires pretty|json|markdown|sarif");
            if (!FORMATS.has(value)) {
                throw new UsageError(`Unknown format '${value}'. Use pretty, json, markdown, or sarif.`);
            }
            options.format = value;
            continue;
        }
        if (arg.startsWith("--format=")) {
            const value = arg.slice("--format=".length);
            if (!FORMATS.has(value)) {
                throw new UsageError(`Unknown format '${value}'. Use pretty, json, markdown, or sarif.`);
            }
            options.format = value;
            continue;
        }
        if (arg.startsWith("-")) {
            throw new UsageError(`Unknown flag '${arg}'`);
        }
        positional.push(arg);
    }
    if (positional.length > 1) {
        throw new UsageError("Expected at most one directory argument");
    }
    if (positional[0])
        options.dir = positional[0];
    return options;
}
export const HELP_TEXT = `agent-doctor — diagnose MCP servers, agent configs, leaked secrets, and toolchain issues

Usage:
  agent-doctor [dir] [options]
  agent-doctor --config <path> [options]
  agent-doctor --home [options]

Options:
  --config <path>              Inspect a specific config file
  --home                       Also scan user-level Cursor/Claude/Codex/Windsurf configs
  --format <pretty|json|markdown|sarif>
                               Output format (default: pretty)
  --strict                     Exit 1 on warnings as well as errors
  --fix-hints                  Print copy-pasteable remediation hints
  --no-color                   Disable ANSI colors
  -h, --help                   Show this help
  -v, --version                Show version

Discovers:
  .cursor/mcp.json, mcp.json, .mcp.json, claude_desktop_config.json,
  CLAUDE.md, AGENTS.md, .cursorrules, .codex/config.toml

Exit codes:
  0  no errors (warnings allowed unless --strict)
  1  errors found (or warnings with --strict)
  2  usage or runtime failure
`;
//# sourceMappingURL=args.js.map