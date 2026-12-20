import { type WisherConfig } from '../shared/types.js';
import type { WishFormManager } from './custom-tools.js';
import { TRIGGER_PROMPTS_USER_MESSAGE } from './prompts.js';
import type { WisherStateStore } from './state-store.js';
export { TRIGGER_PROMPTS_USER_MESSAGE };
export declare function installWisherRoutes(ctx: any, config: WisherConfig, store: WisherStateStore, formManager: WishFormManager): () => void;
