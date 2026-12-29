import { finding, isRecord } from "./helpers.js";
function mcpRoot(file) {
    return isRecord(file.data) ? file.data : undefined;
}
export function runSyntaxRules(file) {
    const findings = [];
    if (file.kind === "mcp-json" || (file.kind === "unknown" && file.json)) {
        if (file.json && !file.json.ok) {
            findings.push(finding("AD001", file, `Invalid JSON/JSONC: ${file.json.message}`, {
                line: file.json.line,
                column: file.json.column,
                hint: `Fix the syntax error at line ${file.json.line}, column ${file.json.column}.`,
            }));
            return findings;
        }
        if (file.json?.ok) {
            for (const dup of file.json.duplicates) {
                findings.push(finding("AD005", file, `Duplicate key '${dup.key}' at ${dup.path}`, {
                    line: dup.line,
                    column: dup.column,
                    path: dup.path,
                    hint: `Remove or rename the duplicate '${dup.key}' key.`,
                }));
            }
        }
    }
    if (file.kind === "mcp-toml") {
        if (file.toml && !file.toml.ok) {
            findings.push(finding("AD001", file, `Invalid TOML: ${file.toml.message}`, {
                line: file.toml.line,
                column: file.toml.column,
                hint: `Fix the TOML syntax error at line ${file.toml.line}, column ${file.toml.column}.`,
            }));
            return findings;
        }
    }
    if (file.kind !== "mcp-json" && file.kind !== "mcp-toml")
        return findings;
    const root = mcpRoot(file);
    if (!root) {
        findings.push(finding("AD002", file, "MCP config root must be an object with mcpServers", {
            hint: 'Use { "mcpServers": { "name": { "command": "..." } } }.',
        }));
        return findings;
    }
    const serversKey = file.kind === "mcp-toml" ? "mcp_servers" : "mcpServers";
    const altKey = file.kind === "mcp-toml" ? "mcpServers" : "servers";
    const serversValue = root[serversKey] ?? root[altKey] ?? root.mcp_servers ?? root.mcpServers;
    if (serversValue === undefined) {
        findings.push(finding("AD002", file, `Missing '${serversKey}' object`, {
            hint: file.kind === "mcp-toml"
                ? "Add an [mcp_servers.<name>] table for each server."
                : 'Add "mcpServers": { ... } at the top level.',
        }));
        return findings;
    }
    if (!isRecord(serversValue)) {
        findings.push(finding("AD002", file, `'${serversKey}' must be an object`, {
            path: serversKey,
        }));
        return findings;
    }
    for (const server of file.servers) {
        const raw = root && isRecord(serversValue) ? serversValue[server.name] : undefined;
        if (!isRecord(raw)) {
            findings.push(finding("AD006", file, `Server '${server.name}' must be an object`, {
                path: server.path,
                line: server.loc?.line,
                column: server.loc?.column,
            }));
            continue;
        }
        const command = raw.command;
        const url = raw.url;
        const hasCommand = typeof command === "string" && command.trim() !== "";
        const hasUrl = typeof url === "string" && url.trim() !== "";
        if (!hasCommand && !hasUrl) {
            findings.push(finding("AD003", file, `Server '${server.name}' is missing command or url`, {
                path: server.path,
                line: server.loc?.line,
                column: server.loc?.column,
                hint: `Add "command" or "url" to ${server.path}.`,
            }));
        }
        if ("args" in raw && !Array.isArray(raw.args)) {
            findings.push(finding("AD004", file, `Server '${server.name}' has non-array args`, {
                path: `${server.path}.args`,
                line: server.loc?.line,
                column: server.loc?.column,
                hint: `Set ${server.path}.args to an array of strings.`,
            }));
        }
        else if (Array.isArray(raw.args) && raw.args.some((item) => typeof item !== "string")) {
            findings.push(finding("AD004", file, `Server '${server.name}' args must contain only strings`, {
                path: `${server.path}.args`,
                line: server.loc?.line,
                column: server.loc?.column,
            }));
        }
    }
    return findings;
}
//# sourceMappingURL=syntax.js.map