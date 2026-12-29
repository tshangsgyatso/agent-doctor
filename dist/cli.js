#!/usr/bin/env node
import { homedir } from "node:os";
import { resolve } from "node:path";
import { HELP_TEXT, parseArgs, UsageError } from "./args.js";
import { shouldUseColor } from "./color.js";
import { exitCode, runDoctor } from "./engine.js";
import { renderReport } from "./report/index.js";
import { VERSION } from "./version.js";
function main(argv) {
    let options;
    try {
        options = parseArgs(argv);
    }
    catch (err) {
        const message = err instanceof Error ? err.message : "Invalid arguments";
        process.stderr.write(`${message}\n\n${HELP_TEXT}`);
        return 2;
    }
    if (options.help) {
        process.stdout.write(HELP_TEXT);
        return 0;
    }
    if (options.version) {
        process.stdout.write(`${VERSION}\n`);
        return 0;
    }
    const color = shouldUseColor({
        env: process.env,
        isTTY: process.stdout.isTTY,
        force: options.color ? undefined : false,
    });
    try {
        const report = runDoctor({
            dir: resolve(options.dir),
            config: options.config,
            home: options.home,
            options: {
                cwd: process.cwd(),
                env: process.env,
                homedir: homedir(),
                platform: process.platform,
            },
        });
        const output = renderReport(report, options.format, {
            color: options.format === "pretty" ? color : false,
            fixHints: options.fixHints,
        });
        process.stdout.write(output);
        return exitCode(report, options.strict);
    }
    catch (err) {
        const message = err instanceof UsageError || err instanceof Error ? err.message : "Unexpected failure";
        process.stderr.write(`${message}\n`);
        return 2;
    }
}
const code = main(process.argv.slice(2));
process.exitCode = code;
//# sourceMappingURL=cli.js.map