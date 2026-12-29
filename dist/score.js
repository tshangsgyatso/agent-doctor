const WEIGHTS = {
    error: 12,
    warn: 4,
    info: 1,
};
export function computeScore(findings) {
    let score = 100;
    for (const item of findings) {
        score -= WEIGHTS[item.severity];
    }
    return Math.max(0, score);
}
export function countBySeverity(findings) {
    let errors = 0;
    let warnings = 0;
    let infos = 0;
    for (const item of findings) {
        if (item.severity === "error")
            errors += 1;
        else if (item.severity === "warn")
            warnings += 1;
        else
            infos += 1;
    }
    return { errors, warnings, infos };
}
//# sourceMappingURL=score.js.map