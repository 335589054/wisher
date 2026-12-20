import type { SiblingSessionSummary, WisherConfig, WisherPermissionMode, WisherWelcomeEventData } from '../shared/types.js';
import type { WisherStateStore } from './state-store.js';
export declare const WISHER_SESSION_TITLE = "Wisher";
export declare function resolveService<T = any>(ctx: any, name: string): T | undefined;
export declare function isSessionModeLocked(ctx: any, store: WisherStateStore, sessionId: string | undefined): boolean;
export declare function bootstrapNonBlankWisherSession(ctx: any, sessionId: string, welcomeData: WisherWelcomeEventData): Promise<void>;
export declare function ensureWorkspaceWisherSession(ctx: any, store: WisherStateStore, config: WisherConfig, workspace: {
    id: string;
    path: string;
    title?: string;
    sessionIds?: string[];
    insertSessionBefore?: (sid: string, before?: string) => Promise<void>;
}): Promise<string | undefined>;
export declare function setSessionSandboxModeBestEffort(ctx: any, sessionId: string, permissionMode: WisherPermissionMode): void;
export declare function deleteSessionLogDirectories(sessionId: string, sessionsRoot: string): string[];
export declare function disableWorkspaceWisherSession(ctx: any, store: WisherStateStore, workspaceId: string, options?: {
    sessionsRoot?: string;
}): Promise<{
    ok: true;
    workspaceId: string;
    deletedSessionIds: string[];
    deletedPaths: string[];
}>;
export declare function installWorkspaceAutoProvisioner(ctx: any, store: WisherStateStore, config: WisherConfig): () => void;
export declare function collectSiblingSessionsByWorkspace(ctx: any, store: WisherStateStore): Record<string, SiblingSessionSummary[]>;
export declare function sendPromptToSession(ctx: any, sessionId: string, text: string): Promise<void>;
export declare function dispatchExecutionPrompt(ctx: any, store: WisherStateStore, input: {
    wisherSessionId: string;
    cardId: string;
    phaseId: string;
    phaseTitle?: string;
    mode: 'new-session' | 'existing-session';
    targetSessionId?: string;
    promptText: string;
}): Promise<{
    ok: boolean;
    targetSessionId: string;
    targetSessionTitle: string;
    dispatchRecord: {
        id: `${string}-${string}-${string}-${string}-${string}`;
        cardId: string;
        phaseId: string;
        phaseTitle: string;
        mode: "new-session" | "existing-session";
        targetSessionId: string;
        targetSessionTitle: string;
        dispatchedAt: string;
    };
}>;
