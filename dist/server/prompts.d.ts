import { type WisherMode, type WisherPermissionMode, type WisherPromptStyle } from '../shared/types.js';
import type { WisherStateStore } from './state-store.js';
export declare const WISHER_PROMPT_SECTION_NAME = "wisher-system-prompt";
export declare const WISHER_PROMPT_SECTION_ORDER = 9500;
export declare const TRIGGER_PROMPTS_USER_MESSAGE = "\u8BF7\u7ACB\u5373\u5BA1\u8BA1\u5F53\u524D\u9879\u76EE\u9700\u6C42\u3001\u6280\u672F\u5951\u7EA6\u4E0E\u9A8C\u6536\u6807\u51C6\u662F\u5426\u5DF2\u5B8C\u5907\u3002\u82E5\u65E0\u5173\u952E\u963B\u585E\u7F3A\u53E3\uFF0C\u8BF7\u8C03\u7528 `emit_execution_prompts` \u751F\u6210\u5206\u9636\u6BB5\u53EF\u6267\u884C\u5F00\u53D1\u63D0\u793A\u8BCD\uFF08\u4F18\u5148\u5F15\u7528 `.wisher/*.md` \u8DEF\u5F84\uFF09\uFF1B\u82E5\u4ECD\u5B58\u5728\u4F1A\u5BFC\u81F4\u5F00\u53D1\u671F\u8FD4\u5DE5\u7684\u5173\u952E\u7A7A\u767D\uFF0C\u8BF7\u4E3B\u52A8\u62D2\u7EDD\u751F\u6210\u5E76\u660E\u786E\u5217\u51FA\u7F3A\u5931\u9879\u4E0E\u8865\u5168\u5EFA\u8BAE\u3002";
export declare function buildTriggerPromptsUserMessage(promptStyle?: WisherPromptStyle): string;
export declare function buildWisherSystemPrompt(mode: WisherMode, context?: {
    workspacePath?: string;
    workspaceTitle?: string;
    permissionMode?: WisherPermissionMode;
    promptStyle?: WisherPromptStyle;
}): string;
export declare function installPromptSection(ctx: {
    systemPrompt?: {
        section?: (opts: unknown) => () => void;
    };
}, store: WisherStateStore): () => void;
