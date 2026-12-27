import type { DiagnosticReport, OutputFormat } from "../types.js";
import { renderJson } from "./json.js";
import { renderMarkdown } from "./markdown.js";
import { renderPretty } from "./pretty.js";
import { renderSarif } from "./sarif.js";

export function renderReport(
  report: DiagnosticReport,
  format: OutputFormat,
  options: { color: boolean; fixHints: boolean },
): string {
  switch (format) {
    case "json":
      return renderJson(report);
    case "markdown":
      return renderMarkdown(report, { fixHints: options.fixHints });
    case "sarif":
      return renderSarif(report);
    case "pretty":
    default:
      return renderPretty(report, options);
  }
}
