export interface Palette {
  reset: string;
  bold: string;
  dim: string;
  red: string;
  yellow: string;
  cyan: string;
  green: string;
  magenta: string;
  gray: string;
  white: string;
}

const ANSI: Palette = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
  magenta: "\x1b[35m",
  gray: "\x1b[90m",
  white: "\x1b[37m",
};

const PLAIN: Palette = {
  reset: "",
  bold: "",
  dim: "",
  red: "",
  yellow: "",
  cyan: "",
  green: "",
  magenta: "",
  gray: "",
  white: "",
};

export function shouldUseColor(options: {
  env?: NodeJS.ProcessEnv;
  isTTY?: boolean;
  force?: boolean;
}): boolean {
  if (options.force === false) return false;
  const env = options.env ?? process.env;
  if (env.NO_COLOR !== undefined && env.NO_COLOR !== "") return false;
  if (env.FORCE_COLOR === "0") return false;
  if (options.force === true) return true;
  if (env.FORCE_COLOR !== undefined && env.FORCE_COLOR !== "") return true;
  return Boolean(options.isTTY);
}

export function palette(enabled: boolean): Palette {
  return enabled ? ANSI : PLAIN;
}
