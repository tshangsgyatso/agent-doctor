import { resolve } from "node:path";
import { discoverConfigFile, discoverHome, discoverWorkspace } from "./discover.js";
import { loadFile } from "./load.js";
import { runContextRules } from "./rules/context.js";
import { runRuntimeRules } from "./rules/runtime.js";
import { runSecretRules } from "./rules/secrets.js";
import { runSecurityRules } from "./rules/security.js";
import { runSyntaxRules } from "./rules/syntax.js";
import { computeScore, countBySeverity } from "./score.js";
import { VERSION } from "./version.js";
function uniqueFiles(files) {
    const seen = new Set();
    const out = [];
    for (const file of files) {
        if (seen.has(file.absPath))
            continue;
        seen.add(file.absPath);
        out.push(file);
    }
    return out;
}
export function analyzeParsedFile(file, options) {
    return [
        ...runSyntaxRules(file),
        ...runRuntimeRules(file, options),
        ...runSecretRules(file, options),
        ...runSecurityRules(file),
        ...runContextRules(file),
    ];
}
export function runDoctor(request) {
    const files = [];
    if (request.config) {
        files.push(discoverConfigFile(request.config, request.options.cwd));
    }
    else {
        files.push(...discoverWorkspace(request.dir));
        if (request.home) {
            files.push(...discoverHome(request.options.platform, request.options.env, request.options.homedir));
        }
    }
    const discovered = uniqueFiles(files);
    const findings = [];
    for (const file of discovered) {
        const parsed = loadFile(file);
        findings.push(...analyzeParsedFile(parsed, request.options));
    }
    findings.sort((a, b) => {
        const fileCmp = a.file.localeCompare(b.file);
        if (fileCmp !== 0)
            return fileCmp;
        const lineCmp = (a.line ?? 0) - (b.line ?? 0);
        if (lineCmp !== 0)
            return lineCmp;
        return a.ruleId.localeCompare(b.ruleId);
    });
    const counts = countBySeverity(findings);
    return {
        version: VERSION,
        target: request.config ? resolve(request.options.cwd, request.config) : resolve(request.dir),
        files: discovered.map((file) => file.relPath),
        findings,
        summary: {
            ...counts,
            filesScanned: discovered.length,
            score: computeScore(findings),
        },
    };
}
export function exitCode(report, strict) {
    if (report.summary.errors > 0)
        return 1;
    if (strict && report.summary.warnings > 0)
        return 1;
    return 0;
}
//# sourceMappingURL=engine.js.map