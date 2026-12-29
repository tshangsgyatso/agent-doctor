import { locFromOffset } from "../loc.js";
import { finding, isRecord } from "./helpers.js";
const SECRET_PATTERNS = [
    {
        ruleId: "AD202",
        regex: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/g,
        label: "Anthropic API key",
    },
    {
        ruleId: "AD201",
        regex: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}\b/g,
        label: "OpenAI-style API key",
    },
    {
        ruleId: "AD203",
        regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b/g,
        label: "GitHub token",
    },
    {
        ruleId: "AD203",
        regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g,
        label: "GitHub fine-grained token",
    },
    {
        ruleId: "AD204",
        regex: /\bAKIA[0-9A-Z]{16}\b/g,
        label: "AWS access key ID",
    },
    {
        ruleId: "AD205",
        regex: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
        label: "Slack token",
    },
];
const PLACEHOLDER = /^(?:\$\{?[A-Za-z_][A-Za-z0-9_]*\}?|<[^>]+>|your[_-].+|changeme|placeholder|example|todo|xxx+)$/i;
const SECRET_KEY = /(api[_-]?key|token|secret|password|passwd|authorization|auth|bearer|credential|private[_-]?key)/i;
const GENERIC_VALUE = /^(?:Bearer\s+)?[A-Za-z0-9_\-+/=.]{16,}$/;
const ENV_PLACEHOLDER = /\$\{(?:env:)?([A-Za-z_][A-Za-z0-9_]*)\}/g;
function looksLikePlaceholder(value) {
    const trimmed = value.trim();
    if (!trimmed)
        return true;
    if (PLACEHOLDER.test(trimmed))
        return true;
    if (/^\$\{.+\}$/.test(trimmed))
        return true;
    return false;
}
function redact(value) {
    if (value.length <= 8)
        return "***";
    return `${value.slice(0, 4)}…${value.slice(-2)}`;
}
function scanRawSecrets(file) {
    const findings = [];
    const seen = new Set();
    for (const pattern of SECRET_PATTERNS) {
        pattern.regex.lastIndex = 0;
        let match;
        while ((match = pattern.regex.exec(file.text)) !== null) {
            const value = match[0];
            if (pattern.ruleId === "AD201" && value.startsWith("sk-ant-"))
                continue;
            const key = `${pattern.ruleId}:${match.index}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            const loc = locFromOffset(file.text, match.index);
            findings.push(finding(pattern.ruleId, file, `Hardcoded ${pattern.label} detected (${redact(value)})`, {
                line: loc.line,
                column: loc.column,
                hint: `Remove the plaintext secret, rotate it, and reference an environment variable instead.`,
            }));
        }
    }
    return findings;
}
function walkEnv(file, value, path, findings, matchedSecrets) {
    if (Array.isArray(value)) {
        value.forEach((item, index) => walkEnv(file, item, `${path}[${index}]`, findings, matchedSecrets));
        return;
    }
    if (!isRecord(value))
        return;
    for (const [key, child] of Object.entries(value)) {
        const childPath = path ? `${path}.${key}` : key;
        if (typeof child === "string") {
            const inEnvBlock = path.endsWith(".env") || path === "env";
            if (child.trim() === "" && (inEnvBlock || SECRET_KEY.test(key))) {
                findings.push(finding("AD208", file, `Empty ${inEnvBlock ? "env" : "secret-like"} value for '${key}'`, {
                    path: childPath,
                    hint: `Set ${childPath} or remove the empty key.`,
                }));
            }
            const alreadyMatched = [...matchedSecrets].some((secret) => child.includes(secret));
            if (!alreadyMatched &&
                (SECRET_KEY.test(key) || path.endsWith(".headers") || path.endsWith(".env") || path === "env") &&
                !looksLikePlaceholder(child) &&
                GENERIC_VALUE.test(child.trim())) {
                findings.push(finding("AD206", file, `Hardcoded secret-like value in '${childPath}' (${redact(child.trim())})`, {
                    path: childPath,
                    hint: `Replace ${childPath} with \${${key.replace(/[^A-Za-z0-9_]/g, "_").toUpperCase()}}.`,
                }));
            }
        }
        else {
            walkEnv(file, child, childPath, findings, matchedSecrets);
        }
    }
}
function scanEnvPlaceholders(file, options) {
    const findings = [];
    const seen = new Set();
    ENV_PLACEHOLDER.lastIndex = 0;
    let match;
    while ((match = ENV_PLACEHOLDER.exec(file.text)) !== null) {
        const name = match[1];
        const id = `${name}:${match.index}`;
        if (seen.has(id))
            continue;
        seen.add(id);
        const current = options.env[name];
        if (current === undefined || current === "") {
            const loc = locFromOffset(file.text, match.index);
            findings.push(finding("AD207", file, `Environment variable ${name} is not set`, {
                line: loc.line,
                column: loc.column,
                hint: `export ${name}=...`,
            }));
        }
    }
    return findings;
}
function collectMatchedSecrets(file) {
    const matched = new Set();
    for (const pattern of SECRET_PATTERNS) {
        pattern.regex.lastIndex = 0;
        let match;
        while ((match = pattern.regex.exec(file.text)) !== null) {
            if (pattern.ruleId === "AD201" && match[0].startsWith("sk-ant-"))
                continue;
            matched.add(match[0]);
        }
    }
    return matched;
}
export function runSecretRules(file, options) {
    const findings = scanRawSecrets(file);
    const matched = collectMatchedSecrets(file);
    if (file.data !== undefined) {
        walkEnv(file, file.data, "", findings, matched);
    }
    else if (file.kind === "mcp-json" || file.kind === "mcp-toml") {
        // still scan env-looking assignments in broken files via raw text
        const emptyEnv = /"(?:env|ENV)"\s*:\s*\{([\s\S]*?)\}/g;
        let block;
        while ((block = emptyEnv.exec(file.text)) !== null) {
            const inner = block[1] ?? "";
            const empty = /"([^"]+)"\s*:\s*""/g;
            let item;
            while ((item = empty.exec(inner)) !== null) {
                const loc = locFromOffset(file.text, block.index + item.index);
                findings.push(finding("AD208", file, `Empty env value for '${item[1]}'`, {
                    line: loc.line,
                    column: loc.column,
                }));
            }
        }
    }
    findings.push(...scanEnvPlaceholders(file, options));
    return findings;
}
//# sourceMappingURL=secrets.js.map