export type Severity = "error" | "warn" | "info";
export type Category = "syntax" | "runtime" | "secrets" | "security" | "context";
export type OutputFormat = "pretty" | "json" | "markdown" | "sarif";
export type FileKind = "mcp-json" | "mcp-toml" | "instructions" | "unknown";
export interface SourceLoc {
    line: number;
    column: number;
    offset: number;
}
export interface Finding {
    ruleId: string;
    severity: Severity;
    category: Category;
    message: string;
    file: string;
    line?: number;
    column?: number;
    path?: string;
    hint?: string;
}
export interface RuleMeta {
    id: string;
    name: string;
    severity: Severity;
    category: Category;
    description: string;
    help: string;
}
export interface DuplicateKey {
    key: string;
    path: string;
    line: number;
    column: number;
}
export interface JsoncSuccess {
    ok: true;
    value: unknown;
    duplicates: DuplicateKey[];
    locations: Map<string, SourceLoc>;
}
export interface JsoncFailure {
    ok: false;
    message: string;
    line: number;
    column: number;
}
export type JsoncResult = JsoncSuccess | JsoncFailure;
export interface TomlSuccess {
    ok: true;
    value: Record<string, unknown>;
    locations: Map<string, SourceLoc>;
}
export interface TomlFailure {
    ok: false;
    message: string;
    line: number;
    column: number;
}
export type TomlResult = TomlSuccess | TomlFailure;
export interface McpServer {
    name: string;
    config: Record<string, unknown>;
    path: string;
    loc?: SourceLoc;
}
export interface ParsedFile {
    absPath: string;
    relPath: string;
    kind: FileKind;
    text: string;
    sizeBytes: number;
    json?: JsoncResult;
    toml?: TomlResult;
    servers: McpServer[];
    data?: unknown;
}
export interface AnalyzeOptions {
    cwd: string;
    env: NodeJS.ProcessEnv;
    homedir: string;
    platform: NodeJS.Platform;
}
export interface ReportSummary {
    errors: number;
    warnings: number;
    infos: number;
    filesScanned: number;
    score: number;
}
export interface DiagnosticReport {
    version: string;
    target: string;
    files: string[];
    findings: Finding[];
    summary: ReportSummary;
}
export interface CliOptions {
    dir: string;
    config?: string;
    format: OutputFormat;
    strict: boolean;
    fixHints: boolean;
    home: boolean;
    color: boolean;
    help: boolean;
    version: boolean;
}
//# sourceMappingURL=types.d.ts.map