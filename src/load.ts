import { readFileSync, statSync } from "node:fs";
import type { DiscoveredFile } from "./discover.js";
import { parseJsonc } from "./parse/jsonc.js";
import { parseToml } from "./parse/toml.js";
import type { McpServer, ParsedFile } from "./types.js";

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return undefined;
}

function serverPath(parent: string, name: string): string {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? `${parent}.${name}` : `${parent}[${JSON.stringify(name)}]`;
}

function extractServers(
  data: unknown,
  locations: Map<string, { line: number; column: number; offset: number }>,
  keys: string[],
): McpServer[] {
  const root = asRecord(data);
  if (!root) return [];
  for (const key of keys) {
    const block = asRecord(root[key]);
    if (!block) continue;
    return Object.entries(block).map(([name, config]) => {
      const path = serverPath(key, name);
      return {
        name,
        config: asRecord(config) ?? { value: config },
        path,
        loc: locations.get(path) ?? locations.get(`${key}.${name}`),
      };
    });
  }
  return [];
}

export function loadFile(file: DiscoveredFile): ParsedFile {
  const text = readFileSync(file.absPath, "utf8");
  const sizeBytes = statSync(file.absPath).size;
  const parsed: ParsedFile = {
    absPath: file.absPath,
    relPath: file.relPath,
    kind: file.kind,
    text,
    sizeBytes,
    servers: [],
  };

  if (file.kind === "mcp-json" || file.kind === "unknown") {
    const json = parseJsonc(text);
    parsed.json = json;
    if (json.ok) {
      parsed.data = json.value;
      parsed.servers = extractServers(json.value, json.locations, ["mcpServers", "servers"]);
    }
  }

  if (file.kind === "mcp-toml") {
    const toml = parseToml(text);
    parsed.toml = toml;
    if (toml.ok) {
      parsed.data = toml.value;
      parsed.servers = extractServers(toml.value, toml.locations, ["mcp_servers", "mcpServers"]);
    }
  }

  return parsed;
}
