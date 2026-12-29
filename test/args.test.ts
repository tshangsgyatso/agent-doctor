import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseArgs, UsageError } from "../dist/args.js";
import { shouldUseColor } from "../dist/color.js";

describe("parseArgs", () => {
  it("parses directory, format, and flags", () => {
    const options = parseArgs(["./proj", "--format", "sarif", "--strict", "--fix-hints", "--home"]);
    assert.equal(options.dir, "./proj");
    assert.equal(options.format, "sarif");
    assert.equal(options.strict, true);
    assert.equal(options.fixHints, true);
    assert.equal(options.home, true);
  });

  it("rejects unknown formats", () => {
    assert.throws(() => parseArgs(["--format", "xml"]), UsageError);
  });
});

describe("shouldUseColor", () => {
  it("disables color when NO_COLOR is set", () => {
    assert.equal(shouldUseColor({ env: { NO_COLOR: "1" }, isTTY: true }), false);
  });
});
