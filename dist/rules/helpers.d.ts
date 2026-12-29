import type { Finding, ParsedFile } from "../types.js";
export declare function finding(ruleId: string, file: ParsedFile, message: string, extra?: Partial<Pick<Finding, "line" | "column" | "path" | "hint">>): Finding;
export declare function isRecord(value: unknown): value is Record<string, unknown>;
export declare function asString(value: unknown): string | undefined;
//# sourceMappingURL=helpers.d.ts.map