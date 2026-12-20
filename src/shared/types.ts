export type WisherMode = 'chat' | 'beginner' | 'copilot' | 'architect';

export type WisherPermissionMode = 'read-only' | 'workspace-write';

export interface WisherPermissionMeta {
  id: WisherPermissionMode;
  label: string;
  description: string;
}

export const WISHER_PERMISSION_MODES: readonly WisherPermissionMeta[] = [
  {
    id: 'read-only',
    label: '仅读取',
    description: '允许只读探查与工作区内 .md 文档写/改，拦截代码修改与命令执行',
  },
  {
    id: 'workspace-write',
    label: '工作区内修改',
    description: '允许在当前工作区内修改文件与运行命令（方便测试数据与验证）',
  },
] as const;

export const VALID_WISHER_PERMISSIONS = new Set<WisherPermissionMode>(
  WISHER_PERMISSION_MODES.map((p) => p.id),
);

export type WisherPromptStyle = 'default' | 'concise';

export interface WisherPromptStyleMeta {
  id: WisherPromptStyle;
  label: string;
  description: string;
}

export const WISHER_PROMPT_STYLES: readonly WisherPromptStyleMeta[] = [
  {
    id: 'default',
    label: '默认',
    description: '不注入额外的提示词风格约束',
  },
  {
    id: 'concise',
    label: '精简',
    description: '提示模型只输出关键阻断项、模型可能犹豫的细节、项目框架和实现目标',
  },
] as const;

export const VALID_WISHER_PROMPT_STYLES = new Set<WisherPromptStyle>(
  WISHER_PROMPT_STYLES.map((s) => s.id),
);

export interface WisherModeMeta {
  id: WisherMode;
  label: string;
  shortLabel: string;
  autonomy: string;
  description: string;
}

/** Fixed left-to-right order required by Wisher specification. */
export const WISHER_MODES: readonly WisherModeMeta[] = [
  {
    id: 'chat',
    label: '聊天模式',
    shortLabel: '聊天',
    autonomy: '低节奏引导',
    description: '慢节奏苏格拉底式对话，每次 1~2 个问题，不主动甩大表单',
  },
  {
    id: 'beginner',
    label: '入门模式',
    shortLabel: '入门',
    autonomy: '高技术自主性',
    description: '禁用晦涩术语，用生活场景与预期体验对齐，由模型承担技术栈契约',
  },
  {
    id: 'copilot',
    label: '副驾模式',
    shortLabel: '副驾',
    autonomy: '中等自主性',
    description: '共创式对齐功能边界、技术选型与数据结构，表单附简明利弊说明',
  },
  {
    id: 'architect',
    label: '架构师模式',
    shortLabel: '架构师',
    autonomy: '极低自主性',
    description: '高密度工程对齐目录/接口 Schema/并发边界与验收标准，严禁越权拍板',
  },
] as const;

export const VALID_WISHER_MODES = new Set<WisherMode>(WISHER_MODES.map((m) => m.id));

export const WISHER_CUSTOM_OPTION_VALUE = '__wisher_custom__';
export const WISHER_CUSTOM_OPTION_LABEL = '自定义填写（其他）';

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
