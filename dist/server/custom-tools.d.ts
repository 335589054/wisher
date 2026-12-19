import { type PresentWishFormInput, type PresentWishFormOutput, type RawWishFormAnswer } from '../shared/types.js';
import type { WisherStateStore } from './state-store.js';
export declare function normalizeWishFormInput(input: PresentWishFormInput): PresentWishFormInput;
export declare function compressFormAnswers(callId: string, rawInput: PresentWishFormInput, rawAnswers: Record<string, RawWishFormAnswer> | undefined): PresentWishFormOutput;
export interface WishFormManager {
    awaitSubmission(sessionId: string, callId: string, input: PresentWishFormInput, signal?: AbortSignal): Promise<PresentWishFormOutput>;
    submitForm(callId: string, rawAnswers: Record<string, RawWishFormAnswer>): PresentWishFormOutput;
    cancelAll(): void;
}
export declare function createFormManager(store: WisherStateStore): WishFormManager;
export declare function registerWisherTools(ctx: any, store: WisherStateStore, formManager: WishFormManager): () => void;
