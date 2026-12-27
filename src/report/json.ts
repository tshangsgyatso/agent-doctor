import type { DiagnosticReport } from "../types.js";

export function renderJson(report: DiagnosticReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}
