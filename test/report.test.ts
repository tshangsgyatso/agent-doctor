import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderReport } from "../dist/report/index.js";
import type { DiagnosticReport } from "../dist/types.js";

const report: DiagnosticReport = {
  version: "0.1.0",
  target: "/tmp/demo",
  files: ["mcp.json"],
  findings: [
    {
      ruleId: "AD003",
      severity: "error",
      category: "syntax",
      message: "Server 'x' is missing command or url",
      file: "mcp.json",
      line: 4,
      column: 5,
      path: "mcpServers.x",
      hint: "Add command or url",
    },
  ],
  summary: { errors: 1, warnings: 0, infos: 0, filesScanned: 1, score: 88 },
};

describe("reporters", () => {
  it("renders pretty output with optional fix hints", () => {
    const plain = renderReport(report, "pretty", { color: false, fixHints: false });
    assert.match(plain, /AD003/);
    assert.equal(plain.includes("hint:"), false);
    const hinted = renderReport(report, "pretty", { color: false, fixHints: true });
    assert.match(hinted, /hint: Add command or url/);
  });

  it("renders JSON, markdown, and SARIF", () => {
    const json = JSON.parse(renderReport(report, "json", { color: false, fixHints: false })) as DiagnosticReport;
    assert.equal(json.summary.score, 88);

    const markdown = renderReport(report, "markdown", { color: false, fixHints: true });
    assert.match(markdown, /\| error \| AD003 \|/);

    const sarif = JSON.parse(renderReport(report, "sarif", { color: false, fixHints: true })) as {
      version: string;
      runs: Array<{ results: Array<{ ruleId: string }> }>;
    };
    assert.equal(sarif.version, "2.1.0");
    assert.equal(sarif.runs[0]?.results[0]?.ruleId, "AD003");
  });
});
