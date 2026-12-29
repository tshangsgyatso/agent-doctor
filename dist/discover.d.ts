import type { FileKind } from "./types.js";
export interface DiscoveredFile {
    absPath: string;
    relPath: string;
    kind: FileKind;
}
export declare function classifyFile(filePath: string): FileKind;
export declare function discoverWorkspace(dir: string): DiscoveredFile[];
export declare function homeConfigCandidates(home: string, platform: NodeJS.Platform, env: NodeJS.ProcessEnv): Array<{
    absPath: string;
    relPath: string;
    kind: FileKind;
}>;
export declare function discoverHome(platform: NodeJS.Platform, env: NodeJS.ProcessEnv, home?: string): DiscoveredFile[];
export declare function discoverConfigFile(configPath: string, cwd: string): DiscoveredFile;
//# sourceMappingURL=discover.d.ts.map