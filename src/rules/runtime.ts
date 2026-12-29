import { dirname } from "node:path";
import type { AnalyzeOptions, Finding, ParsedFile } from "../types.js";
import { resolveExecutable } from "../which.js";
import { asString, finding, isRecord } from "./helpers.js";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

function isLocalHost(hostname: string): boolean {
  return LOCAL_HOSTS.has(hostname.toLowerCase());
}

export function runRuntimeRules(file: ParsedFile, options: AnalyzeOptions): Finding[] {
  if (file.kind !== "mcp-json" && file.kind !== "mcp-toml") return [];
  const findings: Finding[] = [];
  const configDir = dirname(file.absPath);

  for (const server of file.servers) {
    if (!isRecord(server.config) || "value" in server.config) continue;
    const command = asString(server.config.command)?.trim();
    const url = asString(server.config.url)?.trim();
    const type = asString(server.config.type)?.toLowerCase();

    if (command) {
      if (/\$\{[^}]+\}/.test(command) || command.includes("$")) {
        // unresolved placeholders are handled by secret/env rules
      } else {
        const resolved = resolveExecutable(command, {
          cwd: configDir,
          env: options.env,
          platform: options.platform,
        });
        if (!resolved.found) {
          findings.push(
            finding(
              "AD101",
              file,
              `Server '${server.name}' command '${command}' was not found on PATH or at the given path`,
              {
                path: `${server.path}.command`,
                line: server.loc?.line,
                column: server.loc?.column,
                hint: `Install '${command}' or update ${server.path}.command to a valid executable.`,
              },
            ),
          );
        }
      }
    }

    if (url) {
      let parsed: URL | undefined;
      try {
        parsed = new URL(url);
      } catch {
        findings.push(
          finding("AD102", file, `Server '${server.name}' has an invalid URL '${url}'`, {
            path: `${server.path}.url`,
            line: server.loc?.line,
            column: server.loc?.column,
            hint: `Replace ${server.path}.url with a valid https:// endpoint.`,
          }),
        );
      }

      if (parsed) {
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          findings.push(
            finding(
              "AD102",
              file,
              `Server '${server.name}' URL uses unsupported protocol '${parsed.protocol}'`,
              {
                path: `${server.path}.url`,
                line: server.loc?.line,
                column: server.loc?.column,
              },
            ),
          );
        } else if (parsed.protocol === "http:" && !isLocalHost(parsed.hostname)) {
          findings.push(
            finding(
              "AD103",
              file,
              `Server '${server.name}' uses http:// for non-localhost host '${parsed.hostname}'`,
              {
                path: `${server.path}.url`,
                line: server.loc?.line,
                column: server.loc?.column,
                hint: `Change ${url} to https://${parsed.host}${parsed.pathname}${parsed.search}`,
              },
            ),
          );
        }

        if (type === "sse" || parsed.pathname.endsWith("/sse") || parsed.pathname.includes("/sse/")) {
          findings.push(
            finding("AD104", file, `Server '${server.name}' uses deprecated SSE transport`, {
              path: `${server.path}.url`,
              line: server.loc?.line,
              column: server.loc?.column,
              hint: 'Switch to Streamable HTTP ("type": "http") if the server supports it.',
            }),
          );
        }
      }
    } else if (type === "sse") {
      findings.push(
        finding("AD104", file, `Server '${server.name}' uses deprecated SSE transport`, {
          path: `${server.path}.type`,
          line: server.loc?.line,
          column: server.loc?.column,
        }),
      );
    }
  }

  return findings;
}
