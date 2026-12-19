export const PRESENT_WISH_FORM_PARAMETERS = {
    type: 'object',
    additionalProperties: false,
    required: ['title', 'sections'],
    properties: {
        title: {
            type: 'string',
            description: '表单标题，简明概括本轮需要共同厘清的决策主题。',
        },
        description: {
            type: 'string',
            description: '可选副标题，说明填写这些问题的背景或目标。',
        },
        sections: {
            type: 'array',
            description: '分组问题列表；题量不设硬上限，按复杂度合理分组。前端会自动在多组时提供分步或折叠视图。',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['title', 'questions'],
                properties: {
                    id: {
                        type: 'string',
                        description: '可选分组唯一标识。',
                    },
                    title: {
                        type: 'string',
                        description: '分组名称，如「目标与受众」「核心交互」「接口与边界」。',
                    },
                    description: {
                        type: 'string',
                        description: '可选分组说明。',
                    },
                    questions: {
                        type: 'array',
                        description: '本组包含的问题列表。',
                        items: {
                            type: 'object',
                            additionalProperties: false,
                            required: ['id', 'type', 'prompt'],
                            properties: {
                                id: {
                                    type: 'string',
                                    description: '组内或全表单唯一的问题 ID。',
                                },
                                type: {
                                    type: 'string',
                                    enum: ['single', 'multi', 'text'],
                                    description: '题型：single（单选）、multi（多选）、text（简短或长文本）。前端会为每道 single/multi 自动附加「自定义填写（其他）」选项。',
                                },
                                prompt: {
                                    type: 'string',
                                    description: '具体问题文本。入门模式须避免晦涩技术术语；副驾模式可附选型对比；架构师模式直击工程契约。',
                                },
                                required: {
                                    type: 'boolean',
                                    description: '是否必填（默认 true）。',
                                },
                                placeholder: {
                                    type: 'string',
                                    description: 'text 题型的输入提示占位符。',
                                },
                                multiline: {
                                    type: 'boolean',
                                    description: 'text 题型是否使用多行文本框。',
                                },
                                options: {
                                    type: 'array',
                                    description: 'single/multi 题型的可选项列表；严禁在标签中预设默认选中，前端也绝不会预勾选。可附简短 hint 解释取舍。',
                                    items: {
                                        type: 'object',
                                        additionalProperties: false,
                                        required: ['label'],
                                        properties: {
                                            value: {
                                                type: 'string',
                                                description: '选项稳定值（可选，缺省默认取 label）。',
                                            },
                                            label: {
                                                type: 'string',
                                                description: '展示给用户的选项名称。',
                                            },
                                            hint: {
                                                type: 'string',
                                                description: '可选简短解释或利弊说明。',
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        },
    },
};
export const PRESENT_WISH_FORM_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['formId', 'formTitle', 'submittedAt', 'answers'],
    properties: {
        formId: { type: 'string' },
        formTitle: { type: 'string' },
        submittedAt: { type: 'string' },
        answers: {
            type: 'array',
            description: '精简压缩后的用户答卷，仅含 { section, question, userAnswer }，已剔除未选中选项与冗余说明。',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['section', 'question', 'userAnswer'],
                properties: {
                    section: { type: 'string' },
                    question: { type: 'string' },
                    userAnswer: {
                        oneOf: [
                            { type: 'string' },
                            { type: 'array', items: { type: 'string' } },
                        ],
                    },
                },
            },
        },
    },
};
export const EMIT_EXECUTION_PROMPTS_PARAMETERS = {
    type: 'object',
    additionalProperties: false,
    required: ['summary', 'referencedDocs', 'phases'],
    properties: {
        summary: {
            type: 'string',
            description: '本次整体执行方案的简明摘要。',
        },
        referencedDocs: {
            type: 'array',
            description: '已落盘的 .wisher/<doc>.md 或项目 .md 文档路径列表。执行提示词应优先引用这些路径而非堆砌全文。',
            items: { type: 'string' },
        },
        assumptions: {
            type: 'array',
            description: '仅当用户忽略阻塞缺口强制输出时，在此列出已显式声明的工程假设。',
            items: { type: 'string' },
        },
        phases: {
            type: 'array',
            description: '按顺序拆分的分阶段可执行提示词列表，避免单步执行会话上下文过长或超时。',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['id', 'phaseNumber', 'title', 'goal', 'prompt'],
                properties: {
                    id: {
                        type: 'string',
                        description: '阶段稳定 ID，如 phase-1。',
                    },
                    phaseNumber: {
                        type: 'integer',
                        description: '阶段序号，从 1 开始递增。',
                    },
                    title: {
                        type: 'string',
                        description: '阶段标题，如「Phase 1：骨架与契约 + 单测」。',
                    },
                    goal: {
                        type: 'string',
                        description: '本阶段交付目标与退出条件。',
                    },
                    prompt: {
                        type: 'string',
                        description: '可直接派发至开发执行会话的完整提示词（精确引用 .wisher/*.md 路径、目录/接口硬契约与验收命令）。',
                    },
                    verifyCommand: {
                        type: 'string',
                        description: '本阶段完成后建议执行的验证命令（如 pnpm test）。',
                    },
                },
            },
        },
    },
};
export const EMIT_EXECUTION_PROMPTS_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['cardId', 'summary', 'referencedDocs', 'assumptions', 'phases'],
    properties: {
        cardId: { type: 'string' },
        summary: { type: 'string' },
        referencedDocs: { type: 'array', items: { type: 'string' } },
        assumptions: { type: 'array', items: { type: 'string' } },
        phases: {
            type: 'array',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['id', 'phaseNumber', 'title', 'goal', 'prompt'],
                properties: {
                    id: { type: 'string' },
                    phaseNumber: { type: 'integer' },
                    title: { type: 'string' },
                    goal: { type: 'string' },
                    prompt: { type: 'string' },
                    verifyCommand: { type: 'string' },
                },
            },
        },
    },
};
