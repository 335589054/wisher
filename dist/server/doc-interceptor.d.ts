import { DOC_CARD_EVENT_TYPE, WELCOME_EVENT_TYPE } from '../shared/events.js';
import type { MarkdownDocCardEventData } from '../shared/types.js';
import type { WisherStateStore } from './state-store.js';
export { DOC_CARD_EVENT_TYPE, WELCOME_EVENT_TYPE };
export declare function commitSessionPluginRecord(session: any, type: string, data: unknown): Promise<unknown>;
export declare function extractMarkdownMutations(toolName: string, args: Record<string, unknown> | undefined, result: any, workspacePath?: string, callId?: string): MarkdownDocCardEventData[];
export declare function installDocCardInterceptor(ctx: any, store: WisherStateStore): () => void;
