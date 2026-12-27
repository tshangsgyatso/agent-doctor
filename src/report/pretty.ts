import { palette } from "../color.js";
import type { DiagnosticReport, Finding, Severity } from "../types.js";
import { TOOL_NAME } from "../version.js";

function severityLabel(severity: Severity, color: ReturnType<typeof palette>): string {
  if (severity === "error") return `${color.red}${color.bold}error${color.reset}`;
  if (severity === "warn") return `${color.yellow}${color.bold}warn ${color.reset}`;
  return `${color.cyan}info ${color.reset}`;
}

function scoreColor(score: number, color: ReturnType<typeof palette>): string {
  if (score >= 90) return color.green;
  if (score >= 70) return color.yellow;
  return color.red;
}

function formatFinding(finding: Finding, color: ReturnType<typeof palette>, fixHints: boolean): string {
  const loc = finding.line ? `:${finding.line}${finding.column ? `:${finding.column}` : ""}` : "";
  const path = finding.path ? ` ${color.dim}${finding.path}${color.reset}` : "";
  const lines = [
    `  ${severityLabel(finding.severity, color)}  ${color.bold}${finding.ruleId}${color.reset}  ${finding.message}${path}`,
    `         ${color.dim}${finding.file}${loc}${color.reset}`,
  ];
  if (fixHints && finding.hint) {
    lines.push(`         ${color.cyan}hint:${color.reset} ${finding.hint}`);
  }
  return lines.join("\n");
}

export function renderPretty(report: DiagnosticReport, options: { color: boolean; fixHints: boolean }): string {
  const color = palette(options.color);
  const lines: string[] = [];
  lines.push(`${color.bold}${TOOL_NAME}${color.reset} ${color.dim}${report.version}${color.reset}`);
  lines.push(`${color.dim}Scanning ${report.target}${color.reset}`);
  lines.push("");

  if (report.files.length === 0) {
    lines.push(`${color.yellow}No agent config files found.${color.reset}`);
    lines.push(`${color.dim}Looked for .cursor/mcp.json, mcp.json, .mcp.json, claude_desktop_config.json, CLAUDE.md, AGENTS.md, .cursorrules, .codex/config.toml${color.reset}`);
    lines.push("");
  } else {
    lines.push(`${color.dim}Files: ${report.files.join(", ")}${color.reset}`);
    lines.push("");
  }

  if (report.findings.length === 0) {
    lines.push(`${color.green}${color.bold}No issues found.${color.reset}`);
  } else {
    let currentFile = "";
    for (const finding of report.findings) {
      if (finding.file !== currentFile) {
        currentFile = finding.file;
        lines.push(`${color.bold}${currentFile}${color.reset}`);
      }
      lines.push(formatFinding(finding, color, options.fixHints));
    }
  }

  lines.push("");
  const score = report.summary.score;
  lines.push(
    `${color.bold}Health score:${color.reset} ${scoreColor(score, color)}${score}/100${color.reset}`,
  );
  lines.push(
    `${report.summary.errors} error${report.summary.errors === 1 ? "" : "s"}, ${report.summary.warnings} warning${report.summary.warnings === 1 ? "" : "s"}, ${report.summary.infos} info`,
  );
  return `${lines.join("\n")}\n`;
}
