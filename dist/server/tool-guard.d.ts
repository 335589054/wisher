import type { WisherConfig, WisherPermissionMode } from '../shared/types.js';
import type { WisherStateStore } from './state-store.js';
export declare const WISHER_CUSTOM_TOOLS: Set<string>;
export declare const WISHER_READONLY_TOOLS: Set<string>;
export declare const WISHER_MD_MUTATION_TOOLS: Set<string>;
export type ToolGuardVerdict = {
    allowed: true;
} | {
    allowed: false;
    code: string;
    reason: string;
    targetPath?: string;
};
export declare function unwrapService<T>(service: T): T;
export declare function isAllowedMarkdownPath(rawPath: unknown, workspaceRoot?: string, restrictToWorkspace?: boolean): {
    ok: true;
    normalizedPath: string;
} | {
    ok: false;
    reason: string;
};
export declare function extractApplyPatchPaths(patchText: unknown): string[];
export declare const WISHER_SHELL_TOOLS: Set<string>;
export declare function evaluateWisherToolCall(toolName: string, args: Record<string, unknown> | undefined, options?: {
    workspaceRoot?: string;
    restrictToWorkspace?: boolean;
    permissionMode?: WisherPermissionMode;
}): ToolGuardVerdict;
export declare function extractSessionIdFromScope(scope: unknown): string | undefined;
export declare function extractWorkspaceFromExec(exec: any, store: WisherStateStore): string | undefined;
export declare function installToolGuard(ctx: any, config: WisherConfig, store: WisherStateStore): () => void;
export declare function resolveSafeRelativePath(workspacePath: string | undefined, targetPath: string): string;
