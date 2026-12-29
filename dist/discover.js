import { existsSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
const WORKSPACE_CANDIDATES = [
    { rel: ".cursor/mcp.json", kind: "mcp-json" },
    { rel: "mcp.json", kind: "mcp-json" },
    { rel: ".mcp.json", kind: "mcp-json" },
    { rel: "claude_desktop_config.json", kind: "mcp-json" },
    { rel: "mcp_config.json", kind: "mcp-json" },
    { rel: "CLAUDE.md", kind: "instructions" },
    { rel: "AGENTS.md", kind: "instructions" },
    { rel: ".cursorrules", kind: "instructions" },
    { rel: ".codex/config.toml", kind: "mcp-toml" },
];
export function classifyFile(filePath) {
    const normalized = filePath.replaceAll("\\", "/");
    const base = normalized.split("/").pop() ?? normalized;
    if (base === "config.toml" || normalized.endsWith(".toml"))
        return "mcp-toml";
    if (base === "CLAUDE.md" ||
        base === "AGENTS.md" ||
        base === ".cursorrules" ||
        base.endsWith(".md")) {
        return "instructions";
    }
    if (base.endsWith(".json") || base.endsWith(".jsonc"))
        return "mcp-json";
    return "unknown";
}
function existingFile(absPath) {
    try {
        return existsSync(absPath) && statSync(absPath).isFile();
    }
    catch {
        return false;
    }
}
export function discoverWorkspace(dir) {
    const root = resolve(dir);
    const found = [];
    const seen = new Set();
    for (const candidate of WORKSPACE_CANDIDATES) {
        const absPath = join(root, candidate.rel);
        if (!existingFile(absPath) || seen.has(absPath))
            continue;
        seen.add(absPath);
        found.push({ absPath, relPath: candidate.rel, kind: candidate.kind });
    }
    return found;
}
export function homeConfigCandidates(home, platform, env) {
    const candidates = [
        { absPath: join(home, ".cursor", "mcp.json"), relPath: "~/.cursor/mcp.json", kind: "mcp-json" },
        { absPath: join(home, ".claude.json"), relPath: "~/.claude.json", kind: "mcp-json" },
        { absPath: join(home, ".claude", "settings.json"), relPath: "~/.claude/settings.json", kind: "mcp-json" },
        { absPath: join(home, ".codex", "config.toml"), relPath: "~/.codex/config.toml", kind: "mcp-toml" },
        {
            absPath: join(home, ".codeium", "windsurf", "mcp_config.json"),
            relPath: "~/.codeium/windsurf/mcp_config.json",
            kind: "mcp-json",
        },
        { absPath: join(home, ".windsurf", "mcp.json"), relPath: "~/.windsurf/mcp.json", kind: "mcp-json" },
    ];
    if (platform === "darwin") {
        candidates.push({
            absPath: join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json"),
            relPath: "~/Library/Application Support/Claude/claude_desktop_config.json",
            kind: "mcp-json",
        });
    }
    else if (platform === "win32") {
        const appData = env.APPDATA ?? join(home, "AppData", "Roaming");
        candidates.push({
            absPath: join(appData, "Claude", "claude_desktop_config.json"),
            relPath: "%APPDATA%/Claude/claude_desktop_config.json",
            kind: "mcp-json",
        });
    }
    else {
        const configHome = env.XDG_CONFIG_HOME ?? join(home, ".config");
        candidates.push({
            absPath: join(configHome, "Claude", "claude_desktop_config.json"),
            relPath: "~/.config/Claude/claude_desktop_config.json",
            kind: "mcp-json",
        });
    }
    return candidates;
}
export function discoverHome(platform, env, home = homedir()) {
    const found = [];
    for (const candidate of homeConfigCandidates(home, platform, env)) {
        if (!existingFile(candidate.absPath))
            continue;
        found.push(candidate);
    }
    return found;
}
export function discoverConfigFile(configPath, cwd) {
    const absPath = resolve(cwd, configPath);
    if (!existingFile(absPath)) {
        throw new Error(`Config file not found: ${configPath}`);
    }
    return {
        absPath,
        relPath: configPath,
        kind: classifyFile(absPath),
    };
}
//# sourceMappingURL=discover.js.map