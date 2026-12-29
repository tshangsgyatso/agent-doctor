import type { SourceLoc, TomlResult } from "../types.js";

class TomlError extends Error {
  line: number;
  column: number;

  constructor(message: string, line: number, column: number) {
    super(message);
    this.line = line;
    this.column = column;
  }
}

interface Cursor {
  text: string;
  index: number;
  line: number;
  column: number;
}

function loc(cur: Cursor): SourceLoc {
  return { line: cur.line, column: cur.column, offset: cur.index };
}

function peek(cur: Cursor): string {
  return cur.text[cur.index] ?? "";
}

function eof(cur: Cursor): boolean {
  return cur.index >= cur.text.length;
}

function advance(cur: Cursor): string {
  const ch = cur.text[cur.index] ?? "";
  cur.index += 1;
  if (ch === "\n") {
    cur.line += 1;
    cur.column = 1;
  } else {
    cur.column += 1;
  }
  return ch;
}

function fail(cur: Cursor, message: string): never {
  throw new TomlError(message, cur.line, cur.column);
}

function skipSpaces(cur: Cursor): void {
  while (peek(cur) === " " || peek(cur) === "\t") advance(cur);
}

function skipComment(cur: Cursor): void {
  if (peek(cur) !== "#") return;
  while (!eof(cur) && peek(cur) !== "\n") advance(cur);
}

function skipBlank(cur: Cursor): void {
  while (!eof(cur)) {
    skipSpaces(cur);
    skipComment(cur);
    if (peek(cur) === "\n" || peek(cur) === "\r") {
      if (peek(cur) === "\r") advance(cur);
      if (peek(cur) === "\n") advance(cur);
      continue;
    }
    break;
  }
}

function parseBasicString(cur: Cursor): string {
  advance(cur);
  let out = "";
  while (!eof(cur)) {
    const ch = advance(cur);
    if (ch === '"') return out;
    if (ch === "\n") fail(cur, "Unterminated string");
    if (ch === "\\") {
      const esc = advance(cur);
      switch (esc) {
        case "b":
          out += "\b";
          break;
        case "t":
          out += "\t";
          break;
        case "n":
          out += "\n";
          break;
        case "f":
          out += "\f";
          break;
        case "r":
          out += "\r";
          break;
        case '"':
        case "\\":
          out += esc;
          break;
        case "u": {
          let hex = "";
          for (let i = 0; i < 4; i++) hex += advance(cur);
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) fail(cur, "Invalid unicode escape");
          out += String.fromCharCode(Number.parseInt(hex, 16));
          break;
        }
        default:
          fail(cur, `Invalid escape \\${esc}`);
      }
      continue;
    }
    out += ch;
  }
  fail(cur, "Unterminated string");
}

function parseLiteralString(cur: Cursor): string {
  advance(cur);
  let out = "";
  while (!eof(cur)) {
    const ch = advance(cur);
    if (ch === "'") return out;
    if (ch === "\n") fail(cur, "Unterminated literal string");
    out += ch;
  }
  fail(cur, "Unterminated literal string");
}

function parseBareKey(cur: Cursor): string {
  let out = "";
  while (/[A-Za-z0-9_-]/.test(peek(cur))) out += advance(cur);
  if (!out) fail(cur, "Expected key");
  return out;
}

function parseKey(cur: Cursor): string {
  skipSpaces(cur);
  if (peek(cur) === '"') return parseBasicString(cur);
  if (peek(cur) === "'") return parseLiteralString(cur);
  return parseBareKey(cur);
}

function parseDottedKey(cur: Cursor): string[] {
  const parts = [parseKey(cur)];
  skipSpaces(cur);
  while (peek(cur) === ".") {
    advance(cur);
    parts.push(parseKey(cur));
  }
  return parts;
}

function parseArray(cur: Cursor): unknown[] {
  advance(cur);
  const arr: unknown[] = [];
  while (!eof(cur)) {
    skipSpaces(cur);
    skipComment(cur);
    if (peek(cur) === "\n" || peek(cur) === "\r") {
      if (peek(cur) === "\r") advance(cur);
      if (peek(cur) === "\n") advance(cur);
      continue;
    }
    if (peek(cur) === "]") {
      advance(cur);
      return arr;
    }
    arr.push(parseValue(cur));
    skipSpaces(cur);
    skipComment(cur);
    if (peek(cur) === ",") {
      advance(cur);
      continue;
    }
    if (peek(cur) === "\n" || peek(cur) === "\r") continue;
    if (peek(cur) === "]") {
      advance(cur);
      return arr;
    }
    fail(cur, "Expected ',' or ']' in array");
  }
  fail(cur, "Unterminated array");
}

function parseInlineTable(cur: Cursor): Record<string, unknown> {
  advance(cur);
  const obj: Record<string, unknown> = {};
  skipSpaces(cur);
  if (peek(cur) === "}") {
    advance(cur);
    return obj;
  }
  while (!eof(cur)) {
    const key = parseDottedKey(cur);
    skipSpaces(cur);
    if (peek(cur) !== "=") fail(cur, "Expected '=' in inline table");
    advance(cur);
    skipSpaces(cur);
    assignPath(obj, key, parseValue(cur));
    skipSpaces(cur);
    if (peek(cur) === ",") {
      advance(cur);
      skipSpaces(cur);
      continue;
    }
    if (peek(cur) === "}") {
      advance(cur);
      return obj;
    }
    fail(cur, "Expected ',' or '}' in inline table");
  }
  fail(cur, "Unterminated inline table");
}

function parseValue(cur: Cursor): unknown {
  skipSpaces(cur);
  const ch = peek(cur);
  if (ch === '"') return parseBasicString(cur);
  if (ch === "'") return parseLiteralString(cur);
  if (ch === "[") return parseArray(cur);
  if (ch === "{") return parseInlineTable(cur);
  if (ch === "t" && cur.text.startsWith("true", cur.index)) {
    cur.index += 4;
    cur.column += 4;
    return true;
  }
  if (ch === "f" && cur.text.startsWith("false", cur.index)) {
    cur.index += 5;
    cur.column += 5;
    return false;
  }
  const start = cur.index;
  while (!eof(cur) && !/[\s,\]}#]/.test(peek(cur))) advance(cur);
  const raw = cur.text.slice(start, cur.index);
  if (!raw) fail(cur, "Expected value");
  if (/^[+-]?\d+$/.test(raw)) return Number.parseInt(raw, 10);
  if (/^[+-]?\d+\.\d+$/.test(raw)) return Number.parseFloat(raw);
  fail(cur, `Unsupported TOML value '${raw}'`);
}

function assignPath(target: Record<string, unknown>, parts: string[], value: unknown): void {
  let current: Record<string, unknown> = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]!;
    const next = current[part];
    if (next === undefined) {
      const created: Record<string, unknown> = {};
      current[part] = created;
      current = created;
    } else if (next && typeof next === "object" && !Array.isArray(next)) {
      current = next as Record<string, unknown>;
    } else {
      throw new Error(`Cannot assign nested key '${parts.join(".")}'`);
    }
  }
  current[parts[parts.length - 1]!] = value;
}

function ensureTable(root: Record<string, unknown>, parts: string[]): Record<string, unknown> {
  let current = root;
  for (const part of parts) {
    const next = current[part];
    if (next === undefined) {
      const created: Record<string, unknown> = {};
      current[part] = created;
      current = created;
    } else if (next && typeof next === "object" && !Array.isArray(next)) {
      current = next as Record<string, unknown>;
    } else {
      throw new Error(`Cannot open table '${parts.join(".")}'`);
    }
  }
  return current;
}

export function parseToml(text: string): TomlResult {
  const cur: Cursor = { text, index: 0, line: 1, column: 1 };
  const root: Record<string, unknown> = {};
  const locations = new Map<string, SourceLoc>();
  let current = root;
  let currentPath: string[] = [];

  try {
    skipBlank(cur);
    while (!eof(cur)) {
      const start = loc(cur);
      if (peek(cur) === "[") {
        advance(cur);
        const arrayTable = peek(cur) === "[";
        if (arrayTable) fail(cur, "Array tables are not supported");
        const parts = parseDottedKey(cur);
        skipSpaces(cur);
        if (peek(cur) !== "]") fail(cur, "Expected ']' after table name");
        advance(cur);
        current = ensureTable(root, parts);
        currentPath = parts;
        locations.set(parts.join("."), start);
      } else {
        const parts = parseDottedKey(cur);
        skipSpaces(cur);
        if (peek(cur) !== "=") fail(cur, "Expected '=' after key");
        advance(cur);
        skipSpaces(cur);
        const value = parseValue(cur);
        assignPath(current, parts, value);
        locations.set([...currentPath, ...parts].join("."), start);
      }
      skipSpaces(cur);
      skipComment(cur);
      if (eof(cur)) break;
      if (peek(cur) === "\n" || peek(cur) === "\r") {
        if (peek(cur) === "\r") advance(cur);
        if (peek(cur) === "\n") advance(cur);
        skipBlank(cur);
        continue;
      }
      fail(cur, "Unexpected content after value");
    }
    return { ok: true, value: root, locations };
  } catch (err) {
    if (err instanceof TomlError) {
      return { ok: false, message: err.message, line: err.line, column: err.column };
    }
    const message = err instanceof Error ? err.message : "Invalid TOML";
    return { ok: false, message, line: cur.line, column: cur.column };
  }
}
