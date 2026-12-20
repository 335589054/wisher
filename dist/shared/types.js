export const WISHER_PERMISSION_MODES = [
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
];
export const VALID_WISHER_PERMISSIONS = new Set(WISHER_PERMISSION_MODES.map((p) => p.id));
export const WISHER_PROMPT_STYLES = [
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
];
export const VALID_WISHER_PROMPT_STYLES = new Set(WISHER_PROMPT_STYLES.map((s) => s.id));
/** Fixed left-to-right order required by Wisher specification. */
export const WISHER_MODES = [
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
];
export const VALID_WISHER_MODES = new Set(WISHER_MODES.map((m) => m.id));
export const WISHER_CUSTOM_OPTION_VALUE = '__wisher_custom__';
export const WISHER_CUSTOM_OPTION_LABEL = '自定义填写（其他）';
