import { accessSync, constants, existsSync, statSync } from "node:fs";
import { delimiter, isAbsolute, join, resolve } from "node:path";

function isExecutable(filePath: string, platform: NodeJS.Platform): boolean {
  try {
    const stat = statSync(filePath);
    if (!stat.isFile()) return false;
    if (platform === "win32") return true;
    accessSync(filePath, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

function windowsCandidates(command: string, env: NodeJS.ProcessEnv): string[] {
  const pathext = (env.PATHEXT ?? ".EXE;.CMD;.BAT;.COM").split(";").filter(Boolean);
  const hasExt = /\.[A-Za-z0-9]+$/.test(command);
  if (hasExt) return [command];
  return [command, ...pathext.map((ext) => command + ext.toLowerCase()), ...pathext.map((ext) => command + ext)];
}

export function resolveExecutable(
  command: string,
  options: {
    cwd: string;
    env: NodeJS.ProcessEnv;
    platform: NodeJS.Platform;
  },
): { found: boolean; resolved?: string; checked: string } {
  const trimmed = command.trim();
  if (!trimmed) return { found: false, checked: command };

  const looksLikePath =
    isAbsolute(trimmed) || trimmed.startsWith(".") || trimmed.includes("/") || trimmed.includes("\\");

  if (looksLikePath) {
    const resolved = isAbsolute(trimmed) ? trimmed : resolve(options.cwd, trimmed);
    const candidates = options.platform === "win32" ? windowsCandidates(resolved, options.env) : [resolved];
    for (const candidate of candidates) {
      if (isExecutable(candidate, options.platform) || existsSync(candidate)) {
        return { found: existsSync(candidate), resolved: candidate, checked: resolved };
      }
    }
    return { found: false, resolved, checked: resolved };
  }

  const pathValue = options.env.PATH ?? options.env.Path ?? "";
  const dirs = pathValue.split(delimiter).filter(Boolean);
  const names = options.platform === "win32" ? windowsCandidates(trimmed, options.env) : [trimmed];

  for (const dir of dirs) {
    for (const name of names) {
      const candidate = join(dir, name);
      if (isExecutable(candidate, options.platform)) {
        return { found: true, resolved: candidate, checked: trimmed };
      }
    }
  }

  return { found: false, checked: trimmed };
}
