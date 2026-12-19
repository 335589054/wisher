import { VALID_WISHER_MODES } from '../shared/types.js';
import { collectSiblingSessionsByWorkspace, dispatchExecutionPrompt, ensureWorkspaceWisherSession, isSessionModeLocked, resolveService, sendPromptToSession, } from './session-manager.js';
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
export const TRIGGER_PROMPTS_USER_MESSAGE = '请立即审计当前项目需求、技术契约与验收标准是否已完备。若无关键阻塞缺口，请调用 `emit_execution_prompts` 生成分阶段可执行开发提示词（优先引用 `.wisher/*.md` 路径）；若仍存在会导致开发期返工的关键空白，请主动拒绝生成并明确列出缺失项与补全建议。';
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
                await sendPromptToSession(ctx, sessionId, TRIGGER_PROMPTS_USER_MESSAGE);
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
