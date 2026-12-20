import type { DispatchRecord, PresentWishFormOutput, RawWishFormAnswer, SiblingSessionSummary, WisherMode, WisherPermissionMode, WisherPromptStyle, WisherSessionRecord, WisherStatusSnapshot } from '../shared/types.js';
interface PendingCloseConfirm {
    workspaceId: string;
    sessionId: string;
}
interface ClientState extends WisherStatusSnapshot {
    loaded: boolean;
    modeError: string | null;
    permissionError: string | null;
    promptStyleError: string | null;
    pendingModeSession: Record<string, boolean>;
    pendingPermissionSession: Record<string, boolean>;
    pendingPromptStyleSession: Record<string, boolean>;
    pendingWorkspaceToggle: Record<string, boolean>;
    pendingCloseConfirm: PendingCloseConfirm | null;
    closeConfirmBusy: boolean;
    closeConfirmError: string | null;
    pendingFormsSubmit: Record<string, boolean>;
    pendingTriggerSession: Record<string, boolean>;
    pendingDispatchKey: Record<string, boolean>;
}
export declare const wisherStore: {
    get: () => ClientState;
    update: (updater: (prev: ClientState) => ClientState) => void;
    subscribe: (fn: () => void) => () => void;
};
export declare function setUiWorkspaceRef(ref: {
    openSession?: (sessionId: string) => void;
} | undefined): void;
export declare function navigateToSession(sessionId: string): boolean;
export declare function useWisherState(): ClientState;
export declare function applyServerSnapshot(data: Partial<WisherStatusSnapshot> | undefined): void;
export declare function isWisherSession(state: ClientState, sessionId: string | undefined): boolean;
export declare function getSessionRecord(state: ClientState, sessionId: string | undefined): WisherSessionRecord | undefined;
export declare function getSiblingSessionsForWisher(state: ClientState, wisherSessionId: string | undefined): SiblingSessionSummary[];
export declare function refreshWisherStatus(): Promise<void>;
export declare function ensureStatusSynced(force?: boolean): void;
export declare function markKnownWisherSession(sessionId: string, fallbackMode?: WisherMode): void;
export declare function useIsSessionModeLocked(props: any, state: ClientState, sessionId: string | undefined): boolean;
export declare function switchWisherMode(sessionId: string, mode: WisherMode): Promise<boolean>;
export declare function switchWisherPermission(sessionId: string, permissionMode: WisherPermissionMode): Promise<boolean>;
export declare function switchWisherPromptStyle(sessionId: string, promptStyle: WisherPromptStyle): Promise<boolean>;
export declare function getActiveWisherSessionForWorkspace(state: ClientState, workspaceId: string | undefined): string | undefined;
export declare function enableWorkspaceWisher(workspaceId: string): Promise<string | undefined>;
export declare function requestCloseWisherConfirm(workspaceId: string, sessionId: string): void;
export declare function cancelCloseWisherConfirm(): void;
export declare function confirmCloseWorkspaceWisher(): Promise<boolean>;
export declare function submitWishForm(sessionId: string, callId: string, answers: Record<string, RawWishFormAnswer>): Promise<{
    ok: true;
    result: PresentWishFormOutput;
} | {
    ok: false;
    error: string;
}>;
export declare function dispatchPromptPhase(payload: {
    wisherSessionId: string;
    cardId: string;
    phaseId: string;
    phaseTitle: string;
    mode: 'new-session' | 'existing-session';
    targetSessionId?: string;
    promptText: string;
}): Promise<{
    ok: true;
    dispatchRecord: DispatchRecord;
} | {
    ok: false;
    error: string;
}>;
export declare function triggerGeneratePrompts(sessionId: string): Promise<{
    ok: true;
} | {
    ok: false;
    error: string;
}>;
export declare function safeJsonParse<T>(raw: unknown): T | undefined;
export declare function extractToolBlockArgs<T>(props: any): T | undefined;
export declare function resolveActiveSessionId(props: any, state: ClientState): string;
export declare function extractToolBlockOutput<T>(props: any): T | undefined;
export {};
