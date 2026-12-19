import { type WisherMode } from '../shared/types.js';
import type { WisherStateStore } from './state-store.js';
export declare const WISHER_PROMPT_SECTION_NAME = "wisher-system-prompt";
export declare const WISHER_PROMPT_SECTION_ORDER = 9500;
export declare function buildWisherSystemPrompt(mode: WisherMode, context?: {
    workspacePath?: string;
    workspaceTitle?: string;
}): string;
export declare function installPromptSection(ctx: {
    systemPrompt?: {
        section?: (opts: unknown) => () => void;
    };
}, store: WisherStateStore): () => void;
