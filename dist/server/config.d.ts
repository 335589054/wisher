import { type WisherConfig, type WisherMode } from '../shared/types.js';
export declare const DEFAULT_API_PREFIX = "/api/wisher";
export declare const DEFAULT_MODE: WisherMode;
export declare function resolveConfig(rawConfig?: Record<string, unknown>): WisherConfig;
