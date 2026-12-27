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
export declare function shouldUseColor(options: {
    env?: NodeJS.ProcessEnv;
    isTTY?: boolean;
    force?: boolean;
}): boolean;
export declare function palette(enabled: boolean): Palette;
//# sourceMappingURL=color.d.ts.map