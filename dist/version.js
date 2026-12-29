import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
function readVersion() {
    const candidates = [join(here, "..", "package.json"), join(here, "..", "..", "package.json")];
    for (const candidate of candidates) {
        try {
            const pkg = JSON.parse(readFileSync(candidate, "utf8"));
            if (pkg.version)
                return pkg.version;
        }
        catch {
            // try next candidate
        }
    }
    return "0.1.0";
}
export const VERSION = readVersion();
export const TOOL_NAME = "agent-doctor";
export const TOOL_URL = "https://github.com/tshangsgyatso/agent-doctor";
//# sourceMappingURL=version.js.map