import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseToml } from "../dist/parse/toml.js";

describe("parseToml", () => {
  it("parses Codex-style mcp_servers tables", () => {
    const result = parseToml(`
model = "gpt-5"

[mcp_servers.local]
command = "node"
args = ["./mcp-server.js"]
`);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.value.model, "gpt-5");
    const servers = result.value.mcp_servers as { local: { command: string; args: string[] } };
    assert.equal(servers.local.command, "node");
    assert.deepEqual(servers.local.args, ["./mcp-server.js"]);
  });

  it("reports invalid TOML with line info", () => {
    const result = parseToml(`command = "node"\nargs = [`);
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.ok(result.line >= 2);
  });
});
