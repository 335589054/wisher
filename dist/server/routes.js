import { VALID_WISHER_MODES, VALID_WISHER_PERMISSIONS, VALID_WISHER_PROMPT_STYLES, } from '../shared/types.js';
import { buildTriggerPromptsUserMessage, TRIGGER_PROMPTS_USER_MESSAGE } from './prompts.js';
import { collectSiblingSessionsByWorkspace, disableWorkspaceWisherSession, dispatchExecutionPrompt, ensureWorkspaceWisherSession, isSessionModeLocked, resolveService, sendPromptToSession, setSessionSandboxModeBestEffort, } from './session-manager.js';
export { TRIGGER_PROMPTS_USER_MESSAGE };
const MAX_BODY_BYTES = 512 * 1024;
function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
    });
    res.end(JSON.stringify(payload));
}
async function readJsonBody(req) {
    if (req && req.body && typeof req.body === 'object') {
        return req.body;
    }
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
        const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
        total += buf.length;
        if (total > MAX_BODY_BYTES) {
            throw new Error('request body too large');
        }
        chunks.push(buf);
    }
    if (chunks.length === 0)
        return {};
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function registerWebRoute(webServer, path, handler, method = 'GET') {
    if (!webServer)
        return null;
    if (typeof webServer.register === 'function') {
        return webServer.register({ kind: 'exact', path, handler });
    }
    const fnName = method.toLowerCase();
    if (typeof webServer[fnName] === 'function') {
        return webServer[fnName](path, handler);
    }
    return null;
}
export function installWisherRoutes(ctx, config, store, formManager) {
    const buildSnapshot = () => {
        try {
            const current = store.getSnapshot();
            for (const sid of Object.keys(current.sessions)) {
                try {
                    isSessionModeLocked(ctx, store, sid);
                }
                catch {
                    // ignore per-session lock probe error
                }
            }
            return store.getSnapshot(collectSiblingSessionsByWorkspace(ctx, store));
        }
        catch {
            return store.getSnapshot({});
        }
    };
    const registerAll = (webServer) => {
        if (!webServer)
            return () => { };
        const disposers = [];
        const prefix = config.apiPrefix;
        const add = (path, method, handler) => {
            const d = registerWebRoute(webServer, path, handler, method);
            if (typeof d === 'function')
                disposers.push(d);
        };
        add(`${prefix}/status`, 'GET', (req, res) => {
            if (req?.method && req.method !== 'GET' && req.method !== 'HEAD') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                sendJson(res, 200, buildSnapshot());
            }
            catch (error) {
                sendJson(res, 200, store.getSnapshot({}));
                ctx.logger?.warn?.('[dsh-wisher] GET /status snapshot fallback:', error);
            }
        });
        add(`${prefix}/mode`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
                const mode = body.mode;
                if (!sessionId || !VALID_WISHER_MODES.has(mode)) {
                    sendJson(res, 400, { ok: false, error: 'Invalid sessionId or Wisher mode' });
                    return;
                }
                if (isSessionModeLocked(ctx, store, sessionId)) {
                    sendJson(res, 409, {
                        ok: false,
                        code: 'WISHER_MODE_LOCKED',
                        error: '当前会话已发送对话，Wisher 模式已锁定，无法修改。',
                        snapshot: buildSnapshot(),
                    });
                    return;
                }
                const record = store.setMode(sessionId, mode);
                try {
                    ctx.emit?.('system-prompt/change');
                    ctx.emit?.('tools/change');
                }
                catch {
                    // best-effort notification
                }
                sendJson(res, 200, { ok: true, record, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 400, { ok: false, error: error?.message ?? 'Invalid request' });
            }
        });
        add(`${prefix}/permission`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
                const permissionMode = body.permissionMode;
                if (!sessionId || !store.isWisherSession(sessionId)) {
                    sendJson(res, 400, { ok: false, error: 'Invalid Wisher sessionId' });
                    return;
                }
                if (!VALID_WISHER_PERMISSIONS.has(permissionMode)) {
                    sendJson(res, 400, { ok: false, error: 'Invalid permissionMode' });
                    return;
                }
                const record = store.setPermissionMode(sessionId, permissionMode);
                setSessionSandboxModeBestEffort(ctx, sessionId, permissionMode);
                try {
                    ctx.emit?.('system-prompt/change');
                    ctx.emit?.('tools/change');
                }
                catch {
                    // best-effort notification
                }
                sendJson(res, 200, { ok: true, record, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 400, { ok: false, error: error?.message ?? 'Invalid request' });
            }
        });
        add(`${prefix}/prompt-style`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
                const promptStyle = body.promptStyle;
                if (!sessionId || !store.isWisherSession(sessionId)) {
                    sendJson(res, 400, { ok: false, error: 'Invalid Wisher sessionId' });
                    return;
                }
                if (!VALID_WISHER_PROMPT_STYLES.has(promptStyle)) {
                    sendJson(res, 400, { ok: false, error: 'Invalid promptStyle' });
                    return;
                }
                const record = store.setPromptStyle(sessionId, promptStyle);
                try {
                    ctx.emit?.('system-prompt/change');
                }
                catch {
                    // best-effort notification
                }
                sendJson(res, 200, { ok: true, record, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 400, { ok: false, error: error?.message ?? 'Invalid request' });
            }
        });
        add(`${prefix}/ensure`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId.trim() : '';
                const registry = resolveService(ctx, 'workspaceRegistry');
                const ws = registry?.get?.(workspaceId);
                if (!ws) {
                    sendJson(res, 404, { ok: false, error: `Workspace "${workspaceId}" not found` });
                    return;
                }
                const sessionId = await ensureWorkspaceWisherSession(ctx, store, config, ws);
                sendJson(res, 200, { ok: true, sessionId, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 500, { ok: false, error: error?.message ?? 'Failed to ensure Wisher session' });
            }
        });
        add(`${prefix}/disable`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const workspaceId = typeof body.workspaceId === 'string' ? body.workspaceId.trim() : '';
                if (!workspaceId) {
                    sendJson(res, 400, { ok: false, error: 'Missing workspaceId' });
                    return;
                }
                const result = await disableWorkspaceWisherSession(ctx, store, workspaceId, {
                    sessionsRoot: typeof body.sessionsRoot === 'string' ? body.sessionsRoot : undefined,
                });
                sendJson(res, 200, { ...result, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 500, { ok: false, error: error?.message ?? 'Failed to disable Wisher session' });
            }
        });
        add(`${prefix}/form/submit`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const callId = typeof body.callId === 'string' ? body.callId.trim() : '';
                if (!callId) {
                    sendJson(res, 400, { ok: false, error: 'Missing callId' });
                    return;
                }
                const result = formManager.submitForm(callId, body.answers ?? {});
                sendJson(res, 200, { ok: true, result, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 400, { ok: false, error: error?.message ?? 'Form submission failed' });
            }
        });
        add(`${prefix}/dispatch`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const result = await dispatchExecutionPrompt(ctx, store, {
                    wisherSessionId: String(body.wisherSessionId ?? ''),
                    cardId: String(body.cardId ?? ''),
                    phaseId: String(body.phaseId ?? ''),
                    phaseTitle: typeof body.phaseTitle === 'string' ? body.phaseTitle : undefined,
                    mode: body.mode === 'existing-session' ? 'existing-session' : 'new-session',
                    targetSessionId: typeof body.targetSessionId === 'string' ? body.targetSessionId : undefined,
                    promptText: String(body.promptText ?? ''),
                });
                sendJson(res, 200, { ...result, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 400, { ok: false, error: error?.message ?? 'Dispatch failed' });
            }
        });
        add(`${prefix}/trigger-prompts`, 'POST', async (req, res) => {
            if (req?.method && req.method !== 'POST') {
                sendJson(res, 405, { ok: false, error: 'Method Not Allowed' });
                return;
            }
            try {
                const body = await readJsonBody(req);
                const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
                if (!sessionId || !store.isWisherSession(sessionId)) {
                    sendJson(res, 400, { ok: false, error: 'Invalid Wisher sessionId' });
                    return;
                }
                const promptStyle = store.getPromptStyle(sessionId);
                await sendPromptToSession(ctx, sessionId, buildTriggerPromptsUserMessage(promptStyle));
                store.lockMode(sessionId);
                sendJson(res, 200, { ok: true, snapshot: buildSnapshot() });
            }
            catch (error) {
                sendJson(res, 400, { ok: false, error: error?.message ?? 'Trigger failed' });
            }
        });
        return () => {
            for (const d of disposers.reverse()) {
                try {
                    d();
                }
                catch {
                    // ignore
                }
            }
        };
    };
    if (typeof ctx.inject === 'function') {
        let disposeWeb;
        try {
            ctx.inject(['webServer'], (webCtx) => {
                disposeWeb = registerAll(webCtx.webServer);
                if (typeof disposeWeb === 'function') {
                    webCtx.effect?.(() => disposeWeb);
                }
            });
            return () => {
                disposeWeb?.();
            };
        }
        catch {
            // Fallback for headless/test environments without async service injection
        }
    }
    const webServer = typeof ctx.get === 'function' ? ctx.get('webServer') : ctx.webServer;
    const dispose = registerAll(webServer);
    return typeof dispose === 'function' ? dispose : () => { };
}
