import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeScore } from "../dist/score.js";
import type { Finding } from "../dist/types.js";

function finding(severity: Finding["severity"]): Finding {
  return {
    ruleId: "AD001",
    severity,
    category: "syntax",
    message: "x",
    file: "mcp.json",
  };
}

describe("computeScore", () => {
  it("starts at 100 with no findings", () => {
    assert.equal(computeScore([]), 100);
  });

  it("deducts deterministically and floors at 0", () => {
    assert.equal(computeScore([finding("error"), finding("warn"), finding("info")]), 83);
    const many = Array.from({ length: 20 }, () => finding("error"));
    assert.equal(computeScore(many), 0);
  });
});
