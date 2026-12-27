class ParseError extends Error {
    line;
    column;
    constructor(message, line, column) {
        super(message);
        this.line = line;
        this.column = column;
    }
}
class Scanner {
    text;
    index = 0;
    line = 1;
    column = 1;
    constructor(text) {
        this.text = text;
    }
    peek() {
        return this.text[this.index] ?? "";
    }
    eof() {
        return this.index >= this.text.length;
    }
    loc() {
        return { line: this.line, column: this.column, offset: this.index };
    }
    advance() {
        const ch = this.text[this.index] ?? "";
        this.index += 1;
        if (ch === "\n") {
            this.line += 1;
            this.column = 1;
        }
        else {
            this.column += 1;
        }
        return ch;
    }
    error(message) {
        throw new ParseError(message, this.line, this.column);
    }
}
function skipTrivia(scanner) {
    while (!scanner.eof()) {
        const ch = scanner.peek();
        if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f" || ch === "\v") {
            scanner.advance();
            continue;
        }
        if (ch === "/" && scanner.text[scanner.index + 1] === "/") {
            scanner.advance();
            scanner.advance();
            while (!scanner.eof() && scanner.peek() !== "\n")
                scanner.advance();
            continue;
        }
        if (ch === "/" && scanner.text[scanner.index + 1] === "*") {
            scanner.advance();
            scanner.advance();
            let closed = false;
            while (!scanner.eof()) {
                if (scanner.peek() === "*" && scanner.text[scanner.index + 1] === "/") {
                    scanner.advance();
                    scanner.advance();
                    closed = true;
                    break;
                }
                scanner.advance();
            }
            if (!closed)
                scanner.error("Unterminated block comment");
            continue;
        }
        break;
    }
}
function parseString(scanner) {
    if (scanner.peek() !== '"')
        scanner.error("Expected string");
    scanner.advance();
    let out = "";
    while (!scanner.eof()) {
        const ch = scanner.advance();
        if (ch === '"')
            return out;
        if (ch === "\n" || ch === "\r")
            scanner.error("Unterminated string");
        if (ch === "\\") {
            if (scanner.eof())
                scanner.error("Unterminated string escape");
            const esc = scanner.advance();
            switch (esc) {
                case '"':
                case "\\":
                case "/":
                    out += esc;
                    break;
                case "b":
                    out += "\b";
                    break;
                case "f":
                    out += "\f";
                    break;
                case "n":
                    out += "\n";
                    break;
                case "r":
                    out += "\r";
                    break;
                case "t":
                    out += "\t";
                    break;
                case "u": {
                    let hex = "";
                    for (let i = 0; i < 4; i++) {
                        if (scanner.eof())
                            scanner.error("Invalid unicode escape");
                        hex += scanner.advance();
                    }
                    if (!/^[0-9a-fA-F]{4}$/.test(hex))
                        scanner.error("Invalid unicode escape");
                    out += String.fromCharCode(Number.parseInt(hex, 16));
                    break;
                }
                default:
                    scanner.error(`Invalid escape \\${esc}`);
            }
            continue;
        }
        if (ch.charCodeAt(0) < 0x20)
            scanner.error("Unescaped control character in string");
        out += ch;
    }
    scanner.error("Unterminated string");
}
function parseNumber(scanner) {
    const start = scanner.index;
    if (scanner.peek() === "-")
        scanner.advance();
    if (scanner.peek() === "0") {
        scanner.advance();
    }
    else if (scanner.peek() >= "1" && scanner.peek() <= "9") {
        while (scanner.peek() >= "0" && scanner.peek() <= "9")
            scanner.advance();
    }
    else {
        scanner.error("Invalid number");
    }
    if (scanner.peek() === ".") {
        scanner.advance();
        if (!(scanner.peek() >= "0" && scanner.peek() <= "9"))
            scanner.error("Invalid number");
        while (scanner.peek() >= "0" && scanner.peek() <= "9")
            scanner.advance();
    }
    if (scanner.peek() === "e" || scanner.peek() === "E") {
        scanner.advance();
        if (scanner.peek() === "+" || scanner.peek() === "-")
            scanner.advance();
        if (!(scanner.peek() >= "0" && scanner.peek() <= "9"))
            scanner.error("Invalid number");
        while (scanner.peek() >= "0" && scanner.peek() <= "9")
            scanner.advance();
    }
    const raw = scanner.text.slice(start, scanner.index);
    const value = Number(raw);
    if (!Number.isFinite(value))
        scanner.error("Invalid number");
    return value;
}
function parseLiteral(scanner, literal, value) {
    for (const ch of literal) {
        if (scanner.peek() !== ch)
            scanner.error(`Expected ${literal}`);
        scanner.advance();
    }
    return value;
}
function joinPath(base, key) {
    if (typeof key === "number")
        return `${base}[${key}]`;
    if (!base)
        return key;
    return /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`;
}
function parseValue(scanner, state, path) {
    skipTrivia(scanner);
    if (scanner.eof())
        scanner.error("Unexpected end of input");
    const loc = scanner.loc();
    if (path)
        state.locations.set(path, loc);
    const ch = scanner.peek();
    if (ch === "{")
        return parseObject(scanner, state, path);
    if (ch === "[")
        return parseArray(scanner, state, path);
    if (ch === '"')
        return parseString(scanner);
    if (ch === "-" || (ch >= "0" && ch <= "9"))
        return parseNumber(scanner);
    if (ch === "t")
        return parseLiteral(scanner, "true", true);
    if (ch === "f")
        return parseLiteral(scanner, "false", false);
    if (ch === "n")
        return parseLiteral(scanner, "null", null);
    scanner.error(`Unexpected token '${ch}'`);
}
function parseObject(scanner, state, path) {
    scanner.advance();
    const obj = {};
    const seen = new Set();
    skipTrivia(scanner);
    if (scanner.peek() === "}") {
        scanner.advance();
        return obj;
    }
    while (!scanner.eof()) {
        skipTrivia(scanner);
        if (scanner.peek() === "}") {
            scanner.advance();
            return obj;
        }
        if (scanner.peek() !== '"')
            scanner.error("Expected object key");
        const keyLoc = scanner.loc();
        const key = parseString(scanner);
        const childPath = joinPath(path, key);
        state.locations.set(childPath, keyLoc);
        if (seen.has(key)) {
            state.duplicates.push({ key, path: childPath, line: keyLoc.line, column: keyLoc.column });
        }
        seen.add(key);
        skipTrivia(scanner);
        if (scanner.peek() !== ":")
            scanner.error("Expected ':' after object key");
        scanner.advance();
        obj[key] = parseValue(scanner, state, childPath);
        skipTrivia(scanner);
        if (scanner.peek() === ",") {
            scanner.advance();
            skipTrivia(scanner);
            if (scanner.peek() === "}") {
                scanner.advance();
                return obj;
            }
            continue;
        }
        if (scanner.peek() === "}") {
            scanner.advance();
            return obj;
        }
        scanner.error("Expected ',' or '}' in object");
    }
    scanner.error("Unterminated object");
}
function parseArray(scanner, state, path) {
    scanner.advance();
    const arr = [];
    skipTrivia(scanner);
    if (scanner.peek() === "]") {
        scanner.advance();
        return arr;
    }
    while (!scanner.eof()) {
        const childPath = joinPath(path, arr.length);
        arr.push(parseValue(scanner, state, childPath));
        skipTrivia(scanner);
        if (scanner.peek() === ",") {
            scanner.advance();
            skipTrivia(scanner);
            if (scanner.peek() === "]") {
                scanner.advance();
                return arr;
            }
            continue;
        }
        if (scanner.peek() === "]") {
            scanner.advance();
            return arr;
        }
        scanner.error("Expected ',' or ']' in array");
    }
    scanner.error("Unterminated array");
}
export function parseJsonc(text) {
    const scanner = new Scanner(text);
    const state = { duplicates: [], locations: new Map() };
    try {
        skipTrivia(scanner);
        if (scanner.eof()) {
            return { ok: false, message: "Empty document", line: 1, column: 1 };
        }
        const value = parseValue(scanner, state, "");
        skipTrivia(scanner);
        if (!scanner.eof())
            scanner.error("Unexpected trailing content");
        return { ok: true, value, duplicates: state.duplicates, locations: state.locations };
    }
    catch (err) {
        if (err instanceof ParseError) {
            return { ok: false, message: err.message, line: err.line, column: err.column };
        }
        throw err;
    }
}
export function jsonPathGet(locations, path) {
    return locations.get(path);
}
//# sourceMappingURL=jsonc.js.map