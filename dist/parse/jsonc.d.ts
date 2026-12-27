import type { JsoncResult, SourceLoc } from "../types.js";
export declare function parseJsonc(text: string): JsoncResult;
export declare function jsonPathGet(locations: Map<string, SourceLoc>, path: string): SourceLoc | undefined;
//# sourceMappingURL=jsonc.d.ts.map