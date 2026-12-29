import type { Finding } from "./types.js";
export declare function computeScore(findings: Finding[]): number;
export declare function countBySeverity(findings: Finding[]): {
    errors: number;
    warnings: number;
    infos: number;
};
//# sourceMappingURL=score.d.ts.map