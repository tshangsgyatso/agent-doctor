import type { AnalyzeOptions, DiagnosticReport, Finding, ParsedFile } from "./types.js";
export interface RunRequest {
    dir: string;
    config?: string;
    home?: boolean;
    options: AnalyzeOptions;
}
export declare function analyzeParsedFile(file: ParsedFile, options: AnalyzeOptions): Finding[];
export declare function runDoctor(request: RunRequest): DiagnosticReport;
export declare function exitCode(report: DiagnosticReport, strict: boolean): number;
//# sourceMappingURL=engine.d.ts.map