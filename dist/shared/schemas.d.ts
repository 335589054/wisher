export declare const PRESENT_WISH_FORM_PARAMETERS: {
    readonly type: "object";
    readonly additionalProperties: false;
    readonly required: readonly ["title", "sections"];
    readonly properties: {
        readonly title: {
            readonly type: "string";
            readonly description: "表单标题，简明概括本轮需要共同厘清的决策主题。";
        };
        readonly description: {
            readonly type: "string";
            readonly description: "可选副标题，说明填写这些问题的背景或目标。";
        };
        readonly sections: {
            readonly type: "array";
            readonly description: "分组问题列表；题量不设硬上限，按复杂度合理分组。前端会自动在多组时提供分步或折叠视图。";
            readonly items: {
                readonly type: "object";
                readonly additionalProperties: false;
                readonly required: readonly ["title", "questions"];
                readonly properties: {
                    readonly id: {
                        readonly type: "string";
                        readonly description: "可选分组唯一标识。";
                    };
                    readonly title: {
                        readonly type: "string";
                        readonly description: "分组名称，如「目标与受众」「核心交互」「接口与边界」。";
                    };
                    readonly description: {
                        readonly type: "string";
                        readonly description: "可选分组说明。";
                    };
                    readonly questions: {
                        readonly type: "array";
                        readonly description: "本组包含的问题列表。";
                        readonly items: {
                            readonly type: "object";
                            readonly additionalProperties: false;
                            readonly required: readonly ["id", "type", "prompt"];
                            readonly properties: {
                                readonly id: {
                                    readonly type: "string";
                                    readonly description: "组内或全表单唯一的问题 ID。";
                                };
                                readonly type: {
                                    readonly type: "string";
                                    readonly enum: readonly ["single", "multi", "text"];
                                    readonly description: "题型：single（单选）、multi（多选）、text（简短或长文本）。前端会为每道 single/multi 自动附加「自定义填写（其他）」选项。";
                                };
                                readonly prompt: {
                                    readonly type: "string";
                                    readonly description: "具体问题文本。入门模式须避免晦涩技术术语；副驾模式可附选型对比；架构师模式直击工程契约。";
                                };
                                readonly required: {
                                    readonly type: "boolean";
                                    readonly description: "是否必填（默认 true）。";
                                };
                                readonly placeholder: {
                                    readonly type: "string";
                                    readonly description: "text 题型的输入提示占位符。";
                                };
                                readonly multiline: {
                                    readonly type: "boolean";
                                    readonly description: "text 题型是否使用多行文本框。";
                                };
                                readonly options: {
                                    readonly type: "array";
                                    readonly description: "single/multi 题型的可选项列表；严禁在标签中预设默认选中，前端也绝不会预勾选。可附简短 hint 解释取舍。";
                                    readonly items: {
                                        readonly type: "object";
                                        readonly additionalProperties: false;
                                        readonly required: readonly ["label"];
                                        readonly properties: {
                                            readonly value: {
                                                readonly type: "string";
                                                readonly description: "选项稳定值（可选，缺省默认取 label）。";
                                            };
                                            readonly label: {
                                                readonly type: "string";
                                                readonly description: "展示给用户的选项名称。";
                                            };
                                            readonly hint: {
                                                readonly type: "string";
                                                readonly description: "可选简短解释或利弊说明。";
                                            };
                                        };
                                    };
                                };
                            };
                        };
                    };
                };
            };
        };
    };
};
export declare const PRESENT_WISH_FORM_OUTPUT_SCHEMA: {
    readonly type: "object";
    readonly additionalProperties: false;
    readonly required: readonly ["formId", "formTitle", "submittedAt", "answers"];
    readonly properties: {
        readonly formId: {
            readonly type: "string";
        };
        readonly formTitle: {
            readonly type: "string";
        };
        readonly submittedAt: {
            readonly type: "string";
        };
        readonly answers: {
            readonly type: "array";
            readonly description: "精简压缩后的用户答卷，仅含 { section, question, userAnswer }，已剔除未选中选项与冗余说明。";
            readonly items: {
                readonly type: "object";
                readonly additionalProperties: false;
                readonly required: readonly ["section", "question", "userAnswer"];
                readonly properties: {
                    readonly section: {
                        readonly type: "string";
                    };
                    readonly question: {
                        readonly type: "string";
                    };
                    readonly userAnswer: {
                        readonly oneOf: readonly [{
                            readonly type: "string";
                        }, {
                            readonly type: "array";
                            readonly items: {
                                readonly type: "string";
                            };
                        }];
                    };
                };
            };
        };
    };
};
export declare const EMIT_EXECUTION_PROMPTS_PARAMETERS: {
    readonly type: "object";
    readonly additionalProperties: false;
    readonly required: readonly ["summary", "referencedDocs", "phases"];
    readonly properties: {
        readonly summary: {
            readonly type: "string";
            readonly description: "本次整体执行方案的简明摘要。";
        };
        readonly referencedDocs: {
            readonly type: "array";
            readonly description: "已落盘的 .wisher/<doc>.md 或项目 .md 文档路径列表。执行提示词应优先引用这些路径而非堆砌全文。";
            readonly items: {
                readonly type: "string";
            };
        };
        readonly assumptions: {
            readonly type: "array";
            readonly description: "仅当用户忽略阻塞缺口强制输出时，在此列出已显式声明的工程假设。";
            readonly items: {
                readonly type: "string";
            };
        };
        readonly phases: {
            readonly type: "array";
            readonly description: "按顺序拆分的分阶段可执行提示词列表，避免单步执行会话上下文过长或超时。";
            readonly items: {
                readonly type: "object";
                readonly additionalProperties: false;
                readonly required: readonly ["id", "phaseNumber", "title", "goal", "prompt"];
                readonly properties: {
                    readonly id: {
                        readonly type: "string";
                        readonly description: "阶段稳定 ID，如 phase-1。";
                    };
                    readonly phaseNumber: {
                        readonly type: "integer";
                        readonly description: "阶段序号，从 1 开始递增。";
                    };
                    readonly title: {
                        readonly type: "string";
                        readonly description: "阶段标题，如「Phase 1：骨架与契约 + 单测」。";
                    };
                    readonly goal: {
                        readonly type: "string";
                        readonly description: "本阶段交付目标与退出条件。";
                    };
                    readonly prompt: {
                        readonly type: "string";
                        readonly description: "可直接派发至开发执行会话的完整提示词（精确引用 .wisher/*.md 路径、目录/接口硬契约与验收命令）。";
                    };
                    readonly verifyCommand: {
                        readonly type: "string";
                        readonly description: "本阶段完成后建议执行的验证命令（如 pnpm test）。";
                    };
                };
            };
        };
    };
};
export declare const EMIT_EXECUTION_PROMPTS_OUTPUT_SCHEMA: {
    readonly type: "object";
    readonly additionalProperties: false;
    readonly required: readonly ["cardId", "summary", "referencedDocs", "assumptions", "phases"];
    readonly properties: {
        readonly cardId: {
            readonly type: "string";
        };
        readonly summary: {
            readonly type: "string";
        };
        readonly referencedDocs: {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
            };
        };
        readonly assumptions: {
            readonly type: "array";
            readonly items: {
                readonly type: "string";
            };
        };
        readonly phases: {
            readonly type: "array";
            readonly items: {
                readonly type: "object";
                readonly additionalProperties: false;
                readonly required: readonly ["id", "phaseNumber", "title", "goal", "prompt"];
                readonly properties: {
                    readonly id: {
                        readonly type: "string";
                    };
                    readonly phaseNumber: {
                        readonly type: "integer";
                    };
                    readonly title: {
                        readonly type: "string";
                    };
                    readonly goal: {
                        readonly type: "string";
                    };
                    readonly prompt: {
                        readonly type: "string";
                    };
                    readonly verifyCommand: {
                        readonly type: "string";
                    };
                };
            };
        };
    };
};
