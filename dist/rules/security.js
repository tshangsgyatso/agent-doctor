import { locFromOffset } from "../loc.js";
import { asString, finding, isRecord } from "./helpers.js";
const BROAD_PATHS = new Set(["/", "~", "$HOME", "${HOME}", "$HOME/", "~/"]);
function stringArgs(value) {
    if (!Array.isArray(value))
        return [];
    return value.filter((item) => typeof item === "string");
}
function packageSpecFromNpx(args) {
    const tokens = [...args];
    let i = 0;
    while (i < tokens.length) {
        const token = tokens[i];
        if (token === "--") {
            i += 1;
            break;
        }
        if (token === "-y" || token === "--yes" || token === "-q" || token === "--quiet") {
            i += 1;
            continue;
        }
        if (token === "-p" || token === "--package") {
            const spec = tokens[i + 1];
            if (spec)
                return { spec, index: i + 1 };
            i += 2;
            continue;
        }
        if (token.startsWith("-")) {
            i += 1;
            continue;
        }
        return { spec: token, index: i };
    }
    if (i < tokens.length)
        return { spec: tokens[i], index: i };
    return undefined;
}
function isPinnedNpmSpec(spec) {
    if (spec.startsWith("github:") || spec.startsWith("git+") || spec.includes("://"))
        return true;
    if (spec.startsWith("@")) {
        const slash = spec.indexOf("/");
        if (slash === -1)
            return false;
        const rest = spec.slice(slash + 1);
        const at = rest.lastIndexOf("@");
        if (at <= 0)
            return false;
        const version = rest.slice(at + 1);
        return Boolean(version) && version !== "latest" && version !== "*";
    }
    const at = spec.lastIndexOf("@");
    if (at <= 0)
        return false;
    const version = spec.slice(at + 1);
    return Boolean(version) && version !== "latest" && version !== "*";
}
function isPinnedUvxSpec(spec) {
    if (spec.includes("==") || spec.includes("@") || spec.includes(">=") || spec.includes("<=")) {
        return !spec.endsWith("@latest");
    }
    return false;
}
function commandBase(command) {
    const parts = command.replaceAll("\\", "/").split("/");
    return (parts[parts.length - 1] ?? command).replace(/\.(cmd|exe|bat)$/i, "");
}
export function runSecurityRules(file) {
    const findings = [];
    const dangerous = [
        {
            ruleId: "AD304",
            regex: /--dangerously-skip-permissions\b/g,
            message: "Dangerous flag --dangerously-skip-permissions is present",
        },
        {
            ruleId: "AD305",
            regex: /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:ba)?sh\b/g,
            message: "Download piped into a shell (curl | sh)",
        },
        {
            ruleId: "AD306",
            regex: /\brm\s+(?:-[a-zA-Z]*f[a-zA-Z]*\s+|--force\s+)*-rf\b|\brm\s+-rf\b/g,
            message: "Destructive command rm -rf is present",
        },
    ];
    for (const item of dangerous) {
        item.regex.lastIndex = 0;
        let match;
        while ((match = item.regex.exec(file.text)) !== null) {
            const loc = locFromOffset(file.text, match.index);
            findings.push(finding(item.ruleId, file, item.message, {
                line: loc.line,
                column: loc.column,
            }));
        }
    }
    if (file.kind !== "mcp-json" && file.kind !== "mcp-toml")
        return findings;
    for (const server of file.servers) {
        if (!isRecord(server.config) || "value" in server.config)
            continue;
        const command = asString(server.config.command) ?? "";
        const args = stringArgs(server.config.args);
        const base = commandBase(command);
        if (base === "npx") {
            const pkg = packageSpecFromNpx(args);
            if (pkg && !isPinnedNpmSpec(pkg.spec)) {
                findings.push(finding("AD301", file, `Server '${server.name}' runs unpinned npx package '${pkg.spec}'`, {
                    path: `${server.path}.args`,
                    line: server.loc?.line,
                    column: server.loc?.column,
                    hint: `Pin the package: npx ${args.map((arg) => (arg === pkg.spec ? `${pkg.spec}@1.0.0` : arg)).join(" ")}`,
                }));
            }
        }
        if (base === "uvx") {
            const spec = args.find((arg) => !arg.startsWith("-"));
            if (spec && !isPinnedUvxSpec(spec)) {
                findings.push(finding("AD302", file, `Server '${server.name}' runs unpinned uvx package '${spec}'`, {
                    path: `${server.path}.args`,
                    line: server.loc?.line,
                    column: server.loc?.column,
                    hint: `Pin the package: uvx ${spec}==1.0.0`,
                }));
            }
        }
        for (const arg of args) {
            if (BROAD_PATHS.has(arg) || arg === process.env.HOME) {
                findings.push(finding("AD303", file, `Server '${server.name}' grants overly broad filesystem access via '${arg}'`, {
                    path: `${server.path}.args`,
                    line: server.loc?.line,
                    column: server.loc?.column,
                    hint: "Pass the project directory instead of /, ~, or $HOME.",
                }));
            }
        }
    }
    return findings;
}
//# sourceMappingURL=security.js.map