const ANSI = {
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
const PLAIN = {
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
export function shouldUseColor(options) {
    if (options.force === false)
        return false;
    const env = options.env ?? process.env;
    if (env.NO_COLOR !== undefined && env.NO_COLOR !== "")
        return false;
    if (env.FORCE_COLOR === "0")
        return false;
    if (options.force === true)
        return true;
    if (env.FORCE_COLOR !== undefined && env.FORCE_COLOR !== "")
        return true;
    return Boolean(options.isTTY);
}
export function palette(enabled) {
    return enabled ? ANSI : PLAIN;
}
//# sourceMappingURL=color.js.map