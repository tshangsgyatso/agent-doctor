import type { DiagnosticReport, Finding } from "../types.js";
import { TOOL_NAME } from "../version.js";

function escapeCell(value: string): string {
  return value.replaceAll("|", "\\|").replaceAll("\n", " ");
}

function findingRow(finding: Finding, fixHints: boolean): string {
  const loc = finding.line ? `${finding.file}:${finding.line}` : finding.file;
  const hint = fixHints ? escapeCell(finding.hint ?? "") : "";
  const cells = [
    finding.severity,
    finding.ruleId,
    escapeCell(loc),
    escapeCell(finding.path ?? ""),
    escapeCell(finding.message),
  ];
  if (fixHints) cells.push(hint);
  return `| ${cells.join(" | ")} |`;
}

export function renderMarkdown(report: DiagnosticReport, options: { fixHints: boolean }): string {
  const lines: string[] = [];
  lines.push(`## ${TOOL_NAME} report`);
  lines.push("");
  lines.push(`**Health score:** ${report.summary.score}/100`);
  lines.push("");
  lines.push(
    `${report.summary.filesScanned} file${report.summary.filesScanned === 1 ? "" : "s"} scanned · ${report.summary.errors} errors · ${report.summary.warnings} warnings · ${report.summary.infos} info`,
  );
  lines.push("");

  if (report.files.length > 0) {
    lines.push(`Scanned: ${report.files.map((file) => `\`${file}\``).join(", ")}`);
    lines.push("");
  }

  if (report.findings.length === 0) {
    lines.push("No issues found.");
    lines.push("");
    return lines.join("\n");
  }

  const headers = ["Severity", "Rule", "Location", "Path", "Message"];
  if (options.fixHints) headers.push("Fix hint");
  lines.push(`| ${headers.join(" | ")} |`);
  lines.push(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const finding of report.findings) {
    lines.push(findingRow(finding, options.fixHints));
  }
  lines.push("");
  return lines.join("\n");
}
