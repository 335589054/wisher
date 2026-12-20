import { resolveConfig } from './config.js';
import { createFormManager, registerWisherTools } from './custom-tools.js';
import { installDocCardInterceptor } from './doc-interceptor.js';
import { installPromptSection } from './prompts.js';
import { installWisherRoutes } from './routes.js';
import { installWorkspaceAutoProvisioner } from './session-manager.js';
import { createWisherStateStore } from './state-store.js';
import { installToolGuard } from './tool-guard.js';
export const name = 'wisher';
export const inject = ['tools', 'sessions', 'systemPrompt'];
export function apply(ctx, rawConfig = {}) {
    const config = resolveConfig(rawConfig);
    const store = createWisherStateStore(config, ctx.logger);
    const formManager = createFormManager(store);
    const runtimeServices = {};
    const routeServiceCtx = {
        get(serviceName) {
            if (serviceName === 'workspaceRegistry' && runtimeServices.workspaceRegistry !== undefined) {
                return runtimeServices.workspaceRegistry;
            }
            if (serviceName === 'sessionController' && runtimeServices.sessionController !== undefined) {
                return runtimeServices.sessionController;
            }
            if (serviceName === 'agents' && runtimeServices.agents !== undefined) {
                return runtimeServices.agents;
            }
            try {
                if (typeof ctx.get === 'function') {
                    const val = ctx.get(serviceName);
                    if (val !== undefined)
                        return val;
                }
            }
            catch {
                // ignore uninjected Cordis error
            }
            try {
                return ctx[serviceName];
            }
            catch {
                return undefined;
            }
        },
        get sessions() {
            return this.get('sessions');
        },
        get agents() {
            return this.get('agents');
        },
        get workspaceRegistry() {
            return this.get('workspaceRegistry');
        },
        get sessionController() {
            return this.get('sessionController');
        },
        get sessionPersistence() {
            return this.get('sessionPersistence');
        },
        get webServer() {
            return this.get('webServer');
        },
        get logger() {
            return ctx.logger;
        },
        inject: typeof ctx.inject === 'function' ? ctx.inject.bind(ctx) : undefined,
        emit: typeof ctx.emit === 'function' ? ctx.emit.bind(ctx) : undefined,
    };
    const disposers = [];
    disposers.push(installWisherRoutes(routeServiceCtx, config, store, formManager));
    if (config.enabled) {
        disposers.push(installPromptSection(ctx, store));
        disposers.push(installToolGuard(ctx, config, store));
        disposers.push(registerWisherTools(ctx, store, formManager));
        disposers.push(installDocCardInterceptor(ctx, store));
        // Lock Wisher session mode as soon as a user prompt enters the inbox or the agent begins running
        if (typeof ctx.on === 'function') {
            const extractEventSessionId = (ev) => ev?.agent?.id ?? ev?.agent?.session?.id ?? ev?.session?.id ?? ev?.sessionId;
            const offInbox = ctx.on('agent/inbox/inserted', (ev) => {
                const sid = extractEventSessionId(ev);
                if (sid && store.isWisherSession(sid)) {
                    store.lockMode(sid);
                }
            });
            const offStatus = ctx.on('agent/status', (ev) => {
                const sid = extractEventSessionId(ev);
                if (sid && store.isWisherSession(sid) && ev?.status === 'running') {
                    store.lockMode(sid);
                }
            });
            if (typeof offInbox === 'function')
                disposers.push(offInbox);
            if (typeof offStatus === 'function')
                disposers.push(offStatus);
        }
        // Optional host services for automatic workspace session provisioning
        if (typeof ctx.inject === 'function') {
            try {
                ctx.inject(['workspaceRegistry', 'sessionController'], (wsCtx) => {
                    runtimeServices.workspaceRegistry = wsCtx.workspaceRegistry;
                    runtimeServices.sessionController = wsCtx.sessionController;
                    try {
                        runtimeServices.agents = wsCtx.get?.('agents') ?? wsCtx.agents;
                    }
                    catch {
                        // optional
                    }
                    const disposeProvision = installWorkspaceAutoProvisioner(wsCtx, store, config);
                    wsCtx.effect?.(() => () => {
                        runtimeServices.workspaceRegistry = undefined;
                        runtimeServices.sessionController = undefined;
                        runtimeServices.agents = undefined;
                        if (typeof disposeProvision === 'function')
                            disposeProvision();
                    });
                });
            }
            catch {
                // Fallback when workspaceRegistry / sessionController are directly attached (tests)
                disposers.push(installWorkspaceAutoProvisioner(ctx, store, config));
            }
        }
        else {
            disposers.push(installWorkspaceAutoProvisioner(ctx, store, config));
        }
    }
    const cleanup = () => {
        for (const d of disposers.reverse()) {
            try {
                d?.();
            }
            catch {
                // ignore cleanup error
            }
        }
    };
    if (typeof ctx.effect === 'function') {
        ctx.effect(() => cleanup);
    }
    ctx.logger?.info?.(`[dsh-wisher] ${config.enabled ? 'enabled' : 'disabled'} ` +
        `(defaultMode=${config.defaultMode}, autoProvision=${config.autoProvisionSessions}, restrictMdToWorkspace=${config.restrictMdToWorkspace})`);
    return cleanup;
}
export * from '../shared/types.js';
export * from '../shared/schemas.js';
export { resolveConfig } from './config.js';
export { createWisherStateStore, WisherStateStore } from './state-store.js';
export { buildWisherSystemPrompt, buildTriggerPromptsUserMessage, installPromptSection } from './prompts.js';
export { evaluateWisherToolCall, isAllowedMarkdownPath, extractApplyPatchPaths, installToolGuard, } from './tool-guard.js';
export { compressFormAnswers, createFormManager, registerWisherTools } from './custom-tools.js';
export { DOC_CARD_EVENT_TYPE, WELCOME_EVENT_TYPE, extractMarkdownMutations, installDocCardInterceptor, } from './doc-interceptor.js';
export { WISHER_SESSION_TITLE, resolveService, isSessionModeLocked, ensureWorkspaceWisherSession, disableWorkspaceWisherSession, deleteSessionLogDirectories, setSessionSandboxModeBestEffort, dispatchExecutionPrompt, installWorkspaceAutoProvisioner, collectSiblingSessionsByWorkspace, } from './session-manager.js';
export { installWisherRoutes, TRIGGER_PROMPTS_USER_MESSAGE } from './routes.js';
