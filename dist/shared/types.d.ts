export type WisherMode = 'chat' | 'beginner' | 'copilot' | 'architect';
export type WisherPermissionMode = 'read-only' | 'workspace-write';
export interface WisherPermissionMeta {
    id: WisherPermissionMode;
    label: string;
    description: string;
}
export declare const WISHER_PERMISSION_MODES: readonly WisherPermissionMeta[];
export declare const VALID_WISHER_PERMISSIONS: Set<WisherPermissionMode>;
export type WisherPromptStyle = 'default' | 'concise';
export interface WisherPromptStyleMeta {
    id: WisherPromptStyle;
    label: string;
    description: string;
}
export declare const WISHER_PROMPT_STYLES: readonly WisherPromptStyleMeta[];
export declare const VALID_WISHER_PROMPT_STYLES: Set<WisherPromptStyle>;
export interface WisherModeMeta {
    id: WisherMode;
    label: string;
    shortLabel: string;
    autonomy: string;
    description: string;
}
/** Fixed left-to-right order required by Wisher specification. */
export declare const WISHER_MODES: readonly WisherModeMeta[];
export declare const VALID_WISHER_MODES: Set<WisherMode>;
export declare const WISHER_CUSTOM_OPTION_VALUE = "__wisher_custom__";
export declare const WISHER_CUSTOM_OPTION_LABEL = "\u81EA\u5B9A\u4E49\u586B\u5199\uFF08\u5176\u4ED6\uFF09";
export type WishFormQuestionType = 'single' | 'multi' | 'text';
export interface WishFormOption {
    value: string;
    label: string;
    hint?: string;
}
export interface WishFormQuestion {
    id: string;
    type: WishFormQuestionType;
    prompt: string;
    required?: boolean;
    placeholder?: string;
    multiline?: boolean;
    options?: WishFormOption[];
}
export interface WishFormSection {
    id?: string;
    title: string;
    description?: string;
    questions: WishFormQuestion[];
}
export interface PresentWishFormInput {
    title: string;
    description?: string;
    sections: WishFormSection[];
}
export interface RawWishFormAnswer {
    selectedValues?: string[];
    customText?: string;
    text?: string;
}
export interface WishFormAnswerItem {
    section: string;
    question: string;
    userAnswer: string | string[];
}
export interface PresentWishFormOutput {
    formId: string;
    formTitle: string;
    submittedAt: string;
    answers: WishFormAnswerItem[];
}
export interface ExecutionPromptPhase {
    id: string;
    phaseNumber: number;
    title: string;
    goal: string;
    prompt: string;
    verifyCommand?: string;
}
export interface EmitExecutionPromptsInput {
    summary: string;
    referencedDocs: string[];
    assumptions?: string[];
    phases: ExecutionPromptPhase[];
}
export interface EmitExecutionPromptsOutput {
    cardId: string;
    summary: string;
    referencedDocs: string[];
    assumptions: string[];
    phases: ExecutionPromptPhase[];
}
export interface DispatchRecord {
    id: string;
    cardId: string;
    phaseId: string;
    phaseTitle: string;
    mode: 'new-session' | 'existing-session';
    targetSessionId: string;
    targetSessionTitle: string;
    dispatchedAt: string;
}
export interface MarkdownDocCardEventData {
    callId: string;
    toolName: string;
    filePath: string;
    relativePath: string;
    operation: 'create' | 'update';
    content: string;
    lineCount: number;
    charCount: number;
    updatedAt: string;
}
export interface WisherWelcomeEventData {
    sessionId: string;
    workspaceId: string;
    workspaceTitle: string;
    workspacePath: string;
    defaultMode: WisherMode;
    createdAt: string;
}
export interface WisherSessionRecord {
    sessionId: string;
    workspaceId: string;
    workspacePath: string;
    mode: WisherMode;
    modeLocked?: boolean;
    permissionMode?: WisherPermissionMode;
    promptStyle?: WisherPromptStyle;
    createdAt: string;
    updatedAt: string;
}
export interface PendingWishFormSummary {
    callId: string;
    sessionId: string;
    input: PresentWishFormInput;
    createdAt: string;
}
export interface SiblingSessionSummary {
    sessionId: string;
    workspaceId: string;
    title: string;
    updatedAt: string;
    blank: boolean;
    running: boolean;
}
export interface WisherStatusSnapshot {
    enabled: boolean;
    defaultMode: WisherMode;
    defaultPermissionMode: WisherPermissionMode;
    defaultPromptStyle: WisherPromptStyle;
    apiPrefix: string;
    sessions: Record<string, WisherSessionRecord>;
    workspaceToSession: Record<string, string>;
    pendingForms: Record<string, PendingWishFormSummary>;
    submittedForms: Record<string, PresentWishFormOutput>;
    dispatches: Record<string, DispatchRecord[]>;
    siblingSessionsByWorkspace: Record<string, SiblingSessionSummary[]>;
}
export interface WisherConfig {
    enabled: boolean;
    defaultMode: WisherMode;
    defaultPermissionMode: WisherPermissionMode;
    defaultPromptStyle: WisherPromptStyle;
    autoProvisionSessions: boolean;
    restrictMdToWorkspace: boolean;
    apiPrefix: string;
    stateFilePath: string;
}
