import assert from "node:assert/strict";
import { join } from "node:path";
import { describe, it } from "node:test";
import { repoRoot, runCli } from "./helpers.js";

describe("CLI", () => {
  it("prints help and version", () => {
    const help = runCli(["--help"]);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /agent-doctor/);
    assert.match(help.stdout, /--fix-hints/);

    const version = runCli(["--version"]);
    assert.equal(version.status, 0);
    assert.match(version.stdout.trim(), /^\d+\.\d+\.\d+$/);
  });

  it("exits 0 on the clean fixture", () => {
    const result = runCli(["examples/clean-workspace"]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.match(result.stdout, /Health score: 100\/100/);
    assert.match(result.stdout, /No issues found/);
  });

  it("exits 1 on the broken MCP fixture", () => {
    const result = runCli(["examples/broken-mcp", "--fix-hints"]);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stdout, /AD001/);
    assert.match(result.stdout, /AD003/);
    assert.match(result.stdout, /AD101/);
    assert.match(result.stdout, /AD301/);
    assert.match(result.stdout, /AD303/);
    assert.match(result.stdout, /hint:/);
  });

  it("detects leaked secrets in the leaked fixture", () => {
    const result = runCli(["examples/leaked-secrets", "--format", "json"]);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    const report = JSON.parse(result.stdout) as { findings: Array<{ ruleId: string }>; summary: { score: number } };
    const ids = new Set(report.findings.map((item) => item.ruleId));
    for (const id of ["AD201", "AD202", "AD203", "AD204", "AD206", "AD208"]) {
      assert.ok(ids.has(id), `missing ${id}`);
    }
    assert.ok(report.summary.score < 100);
  });

  it("emits markdown and valid SARIF", () => {
    const markdown = runCli(["examples/broken-mcp", "--format", "markdown"]);
    assert.equal(markdown.status, 1);
    assert.match(markdown.stdout, /## agent-doctor report/);
    assert.match(markdown.stdout, /Health score:/);

    const sarif = runCli(["examples/broken-mcp", "--format", "sarif"]);
    assert.equal(sarif.status, 1);
    const parsed = JSON.parse(sarif.stdout) as {
      version: string;
      runs: Array<{ tool: { driver: { name: string } }; results: unknown[] }>;
    };
    assert.equal(parsed.version, "2.1.0");
    assert.equal(parsed.runs[0]?.tool.driver.name, "agent-doctor");
    assert.ok((parsed.runs[0]?.results.length ?? 0) > 0);
  });

  it("supports --config and --strict", () => {
    const config = runCli(["--config", join("examples", "clean-workspace", ".cursor", "mcp.json")]);
    assert.equal(config.status, 0, config.stdout + config.stderr);

    const strict = runCli(["examples/broken-mcp", "--strict"]);
    assert.equal(strict.status, 1);
  });

  it("returns usage error for unknown flags", () => {
    const result = runCli(["--explode"]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /Unknown flag/);
  });

  it("honors NO_COLOR", () => {
    const result = runCli(["examples/clean-workspace"], { env: { NO_COLOR: "1" } });
    assert.equal(result.stdout.includes("\u001b["), false);
  });

  it("scans from the repository root of a fixture path", () => {
    const result = runCli([join(repoRoot, "examples", "clean-workspace")]);
    assert.equal(result.status, 0, result.stdout);
  });
});
