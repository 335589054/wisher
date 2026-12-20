import { type WisherConfig, type WisherMode, type WisherPermissionMode, type WisherPromptStyle } from '../shared/types.js';
export declare const DEFAULT_API_PREFIX = "/api/wisher";
export declare const DEFAULT_MODE: WisherMode;
export declare const DEFAULT_PERMISSION_MODE: WisherPermissionMode;
export declare const DEFAULT_PROMPT_STYLE: WisherPromptStyle;
export declare function resolveConfig(rawConfig?: Record<string, unknown>): WisherConfig;
