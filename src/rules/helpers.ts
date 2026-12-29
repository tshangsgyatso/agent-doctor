import { ruleMeta } from "./catalog.js";
import type { Finding, ParsedFile } from "../types.js";

export function finding(
  ruleId: string,
  file: ParsedFile,
  message: string,
  extra: Partial<Pick<Finding, "line" | "column" | "path" | "hint">> = {},
): Finding {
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

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}
