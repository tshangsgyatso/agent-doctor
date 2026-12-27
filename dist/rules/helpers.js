import { ruleMeta } from "./catalog.js";
export function finding(ruleId, file, message, extra = {}) {
    const meta = ruleMeta(ruleId);
    return {
        ruleId,
        severity: meta.severity,
        category: meta.category,
        message,
        file: file.relPath,
        hint: extra.hint ?? meta.help,
        ...extra,
    };
}
export function isRecord(value) {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
export function asString(value) {
    return typeof value === "string" ? value : undefined;
}
//# sourceMappingURL=helpers.js.map