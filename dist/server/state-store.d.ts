import { type DispatchRecord, type PendingWishFormSummary, type PresentWishFormOutput, type SiblingSessionSummary, type WisherConfig, type WisherMode, type WisherPermissionMode, type WisherPromptStyle, type WisherSessionRecord, type WisherStatusSnapshot } from '../shared/types.js';
export declare class WisherStateStore {
    private readonly config;
    private readonly logger;
    private state;
    private readonly pendingForms;
    constructor(config: WisherConfig, logger?: {
        warn?: (...args: unknown[]) => void;
    });
    private load;
    private save;
    isWisherSession(sessionId: string | undefined): boolean;
    getSession(sessionId: string | undefined): WisherSessionRecord | undefined;
    getMode(sessionId: string | undefined): WisherMode;
    getPermissionMode(sessionId: string | undefined): WisherPermissionMode;
    setPermissionMode(sessionId: string, permissionMode: WisherPermissionMode): WisherSessionRecord;
    getPromptStyle(sessionId: string | undefined): WisherPromptStyle;
    setPromptStyle(sessionId: string, promptStyle: WisherPromptStyle): WisherSessionRecord;
    getWorkspaceSessionIds(workspaceId: string | undefined): string[];
    removeWorkspaceWisher(workspaceId: string, explicitSessionId?: string): string[];
    isModeLocked(sessionId: string | undefined): boolean;
    lockMode(sessionId: string): WisherSessionRecord | undefined;
    setMode(sessionId: string, mode: WisherMode): WisherSessionRecord;
    registerWisherSession(input: {
        sessionId: string;
        workspaceId: string;
        workspacePath: string;
        mode?: WisherMode;
        permissionMode?: WisherPermissionMode;
        promptStyle?: WisherPromptStyle;
    }): WisherSessionRecord;
    getWorkspaceSessionId(workspaceId: string | undefined): string | undefined;
    setPendingForm(summary: PendingWishFormSummary): void;
    deletePendingForm(callId: string): void;
    getPendingForm(callId: string): PendingWishFormSummary | undefined;
    recordFormSubmission(callId: string, output: PresentWishFormOutput): void;
    getFormSubmission(callId: string): PresentWishFormOutput | undefined;
    recordDispatch(cardId: string, phaseId: string, record: DispatchRecord): void;
    getDispatches(cardId: string, phaseId?: string): DispatchRecord[];
    getSnapshot(siblingSessionsByWorkspace?: Record<string, SiblingSessionSummary[]>): WisherStatusSnapshot;
}
export declare function createWisherStateStore(config: WisherConfig, logger?: {
    warn?: (...args: unknown[]) => void;
}): WisherStateStore;
