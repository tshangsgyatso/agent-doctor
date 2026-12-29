import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { locFromOffset } from "../loc.js";
import type { Finding, ParsedFile } from "../types.js";
import { finding } from "./helpers.js";

const MAX_INSTRUCTION_BYTES = 25 * 1024;
const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^)]+)\)/g;
const BARE_REL_RE = /(?:^|[\s`"'(])((?:\.\.?\/)[A-Za-z0-9_./-]+\.[A-Za-z0-9]+)/g;

function isExternal(target: string): boolean {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|mailto:)/i.test(target);
}

function cleanTarget(raw: string): string {
  const trimmed = raw.trim().replace(/^<|>$/g, "");
  const withoutTitle = trimmed.split(/\s+/)[0] ?? trimmed;
  return withoutTitle.split("#")[0] ?? withoutTitle;
}

export function runContextRules(file: ParsedFile): Finding[] {
  if (file.kind !== "instructions") return [];
  const findings: Finding[] = [];
  const base = file.relPath.replaceAll("\\", "/").split("/").pop() ?? file.relPath;

  if ((base === "CLAUDE.md" || base === "AGENTS.md") && file.sizeBytes > MAX_INSTRUCTION_BYTES) {
    findings.push(
      finding(
        "AD401",
        file,
        `${base} is ${file.sizeBytes} bytes; files over ${MAX_INSTRUCTION_BYTES} bytes bloat agent context`,
        {
          line: 1,
          column: 1,
          hint: `Split ${base} into a short root file plus linked references.`,
        },
      ),
    );
  }

  const seen = new Set<string>();
  const dir = dirname(file.absPath);

  const consider = (raw: string, offset: number): void => {
    const target = cleanTarget(raw);
    if (!target || isExternal(target) || target.startsWith("/")) return;
    if (seen.has(target)) return;
    seen.add(target);
    const resolved = resolve(dir, target);
    if (!existsSync(resolved)) {
      const loc = locFromOffset(file.text, offset);
      findings.push(
        finding("AD402", file, `Broken relative reference '${target}'`, {
          line: loc.line,
          column: loc.column,
          hint: `Create ${target} or update the reference in ${file.relPath}.`,
        }),
      );
    }
  };

  LINK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = LINK_RE.exec(file.text)) !== null) {
    consider(match[2] ?? "", match.index);
  }

  BARE_REL_RE.lastIndex = 0;
  while ((match = BARE_REL_RE.exec(file.text)) !== null) {
    consider(match[1] ?? "", match.index);
  }

  return findings;
}
