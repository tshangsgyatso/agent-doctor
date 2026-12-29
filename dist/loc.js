export function locFromOffset(text, offset) {
    let line = 1;
    let column = 1;
    const limit = Math.max(0, Math.min(offset, text.length));
    for (let i = 0; i < limit; i++) {
        if (text.charCodeAt(i) === 10) {
            line += 1;
            column = 1;
        }
        else {
            column += 1;
        }
    }
    return { line, column, offset: limit };
}
export function lineText(text, line) {
    const lines = text.split(/\r?\n/);
    return lines[line - 1] ?? "";
}
//# sourceMappingURL=loc.js.map