import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseJsonc } from "../dist/parse/jsonc.js";

describe("parseJsonc", () => {
  it("parses JSONC comments and trailing commas", () => {
    const result = parseJsonc(`{
      // line comment
      "mcpServers": {
        "local": { "command": "node", },
      },
    }`);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.deepEqual(result.value, { mcpServers: { local: { command: "node" } } });
  });

  it("reports line and column for syntax errors", () => {
    const result = parseJsonc(`{\n  "a": 1\n  "b": 2\n}`);
    assert.equal(result.ok, false);
    if (result.ok) return;
    assert.equal(result.line, 3);
    assert.match(result.message, /Expected ',' or '}'/);
  });

  it("detects duplicate keys with locations", () => {
    const result = parseJsonc(`{\n  "mcpServers": {\n    "fs": { "command": "node" },\n    "fs": { "command": "npx" }\n  }\n}`);
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.equal(result.duplicates.length, 1);
    assert.equal(result.duplicates[0]?.key, "fs");
    assert.equal(result.duplicates[0]?.line, 4);
  });
});
