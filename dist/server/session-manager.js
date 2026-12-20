import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { commitSessionPluginRecord, WELCOME_EVENT_TYPE } from './doc-interceptor.js';
export const WISHER_SESSION_TITLE = 'Wisher';
const workspaceProvisionQueue = new Map();
export function resolveService(ctx, name) {
    if (!ctx || (typeof ctx !== 'object' && typeof ctx !== 'function'))
        return undefined;
    try {
        if (typeof ctx.get === 'function') {
            const val = ctx.get(name);
            if (val !== undefined)
                return val;
        }
    }
    catch {
        // ignore Cordis uninjected lookup errors
    }
    try {
        return ctx[name];
    }
    catch {
        return undefined;
    }
}
export function isSessionModeLocked(ctx, store, sessionId) {
    if (typeof sessionId !== 'string' || sessionId.length === 0)
        return false;
    if (store.isModeLocked(sessionId))
        return true;
    try {
        const sessions = resolveService(ctx, 'sessions');
        const session = sessions?.get?.(sessionId);
        if (Array.isArray(session?.surface?.nodes) && session.surface.nodes.length > 0) {
            store.lockMode(sessionId);
            return true;
        }
    }
    catch {
        // ignore
    }
    try {
        const agents = resolveService(ctx, 'agents');
        const agent = agents?.get?.(sessionId);
        if (agent?.status === 'running' || (typeof agent?.phase?.lastTurn === 'number' && agent.phase.lastTurn >= 2)) {
            store.lockMode(sessionId);
            return true;
        }
    }
    catch {
        // ignore
    }
    return false;
}
export async function bootstrapNonBlankWisherSession(ctx, sessionId, welcomeData) {
    const sessions = resolveService(ctx, 'sessions');
    const agents = resolveService(ctx, 'agents');
    const agent = agents?.get?.(sessionId);
    const session = sessions?.get?.(sessionId) ?? agent?.session;
    if (!session || typeof session.append !== 'function')
        return;
    // Check if session already has events (e.g. turn/start already logged)
    const existingNodes = session.surface?.nodes;
    if (Array.isArray(existingNodes) && existingNodes.length > 0)
        return;
    try {
        // DSH v4 session format requires 1-indexed turns (Relationships.nextTurn = 1)
        session.append('turn/start', { turn: 1 });
        await commitSessionPluginRecord(session, WELCOME_EVENT_TYPE, welcomeData);
        session.append('turn/end', { turn: 1, reason: { kind: 'completed' } });
        if (agent?.phase && typeof agent.phase === 'object' && agent.phase.kind === 'idle' && (agent.phase.lastTurn ?? 0) < 1) {
            agent.phase.lastTurn = 1;
        }
    }
    catch (error) {
        ctx.logger?.warn?.(`[dsh-wisher] Failed to bootstrap non-blank state for session ${sessionId}:`, error);
    }
}
export async function ensureWorkspaceWisherSession(ctx, store, config, workspace) {
    const sessionController = resolveService(ctx, 'sessionController');
    const workspaceRegistry = resolveService(ctx, 'workspaceRegistry');
    if (!workspace?.id || !sessionController)
        return undefined;
    const inflight = workspaceProvisionQueue.get(workspace.id);
    if (inflight)
        return inflight;
    const task = (async () => {
        const archived = workspaceRegistry?.archivedSessionIds ?? [];
        const existingId = store.getWorkspaceSessionId(workspace.id);
        const wsSessionIds = Array.isArray(workspace.sessionIds) ? workspace.sessionIds : [];
        if (existingId && wsSessionIds.includes(existingId) && !archived.includes(existingId)) {
            store.registerWisherSession({
                sessionId: existingId,
                workspaceId: workspace.id,
                workspacePath: workspace.path,
            });
            return existingId;
        }
        // Create a fresh session inside the workspace and immediately mark it non-blank so
        // DSH sidebar displays it and future "New Session" actions will never reuse it.
        const created = await sessionController.create({ workspaceId: workspace.id });
        const sessionId = created?.sessionId;
        if (!sessionId)
            return undefined;
        store.registerWisherSession({
            sessionId,
            workspaceId: workspace.id,
            workspacePath: workspace.path,
            mode: config.defaultMode,
            permissionMode: config.defaultPermissionMode,
            promptStyle: config.defaultPromptStyle,
        });
        try {
            await sessionController.rename({
                sessionId,
                title: WISHER_SESSION_TITLE,
            });
        }
        catch (error) {
            ctx.logger?.warn?.(`[dsh-wisher] Rename session "${sessionId}" to Wisher skipped:`, error);
        }
        await bootstrapNonBlankWisherSession(ctx, sessionId, {
            sessionId,
            workspaceId: workspace.id,
            workspaceTitle: workspace.title ?? workspace.path,
            workspacePath: workspace.path,
            defaultMode: config.defaultMode,
            createdAt: new Date().toISOString(),
        });
        try {
            if (typeof workspaceRegistry?.pinSession === 'function') {
                await workspaceRegistry.pinSession(sessionId);
            }
            else if (typeof workspace.insertSessionBefore === 'function' && wsSessionIds.length > 0) {
                await workspace.insertSessionBefore(sessionId, wsSessionIds[0]);
            }
        }
        catch (error) {
            ctx.logger?.warn?.(`[dsh-wisher] Failed to pin Wisher session "${sessionId}":`, error);
        }
        return sessionId;
    })().finally(() => {
        workspaceProvisionQueue.delete(workspace.id);
    });
    workspaceProvisionQueue.set(workspace.id, task);
    return task;
}
export function setSessionSandboxModeBestEffort(ctx, sessionId, permissionMode) {
    try {
        const sessions = resolveService(ctx, 'sessions');
        const agents = resolveService(ctx, 'agents');
        const session = sessions?.get?.(sessionId) ?? agents?.get?.(sessionId)?.session;
        if (session && typeof session.append === 'function') {
            session.append('sandbox/mode', { mode: permissionMode });
        }
    }
    catch {
        // best-effort sync with DSH native sandbox mode
    }
}
function resolveSessionsRootDir(ctx, overrideRoot) {
    if (overrideRoot && overrideRoot.trim().length > 0)
        return resolve(overrideRoot);
    try {
        const sp = resolveService(ctx, 'sessionPersistence');
        const candidate = sp?.root ?? sp?.rootPath ?? sp?.directory;
        if (typeof candidate === 'string' && candidate.trim().length > 0) {
            return resolve(candidate);
        }
    }
    catch {
        // fall back to DSH_HOME
    }
    const dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh');
    return resolve(join(dshHome, 'sessions'));
}
export function deleteSessionLogDirectories(sessionId, sessionsRoot) {
    const deleted = [];
    if (!sessionId || typeof sessionId !== 'string')
        return deleted;
    // Guard strictly against path traversal or empty/wildcard names
    if (sessionId.includes('/') || sessionId.includes('\\') || sessionId.includes('..') || sessionId === '.') {
        return deleted;
    }
    if (!existsSync(sessionsRoot))
        return deleted;
    const tryRemove = (target) => {
        try {
            const resolved = resolve(target);
            if (basename(resolved) !== sessionId)
                return;
            if (!existsSync(resolved))
                return;
            const st = statSync(resolved);
            if (st.isDirectory()) {
                rmSync(resolved, { recursive: true, force: true });
                deleted.push(resolved);
            }
        }
        catch {
            // ignore permission/missing race
        }
    };
    // Direct child (<sessionsRoot>/<sessionId>)
    tryRemove(join(sessionsRoot, sessionId));
    // Project-grouped layout (<sessionsRoot>/<encoded-cwd>/<sessionId>)
    try {
        const entries = readdirSync(sessionsRoot, { withFileTypes: true });
        for (const entry of entries) {
            if (!entry.isDirectory())
                continue;
            if (entry.name === sessionId)
                continue;
            tryRemove(join(sessionsRoot, entry.name, sessionId));
        }
    }
    catch {
        // ignore scan failure
    }
    return deleted;
}
export async function disableWorkspaceWisherSession(ctx, store, workspaceId, options = {}) {
    const sessionIds = store.getWorkspaceSessionIds(workspaceId);
    const registry = resolveService(ctx, 'workspaceRegistry');
    const agents = resolveService(ctx, 'agents');
    const sessions = resolveService(ctx, 'sessions');
    const sessionsRoot = resolveSessionsRootDir(ctx, options.sessionsRoot);
    const deletedPaths = [];
    let ws;
    try {
        ws = registry?.get?.(workspaceId);
    }
    catch {
        ws = undefined;
    }
    for (const sid of sessionIds) {
        // 1. Stop any running agent for this Wisher session
        try {
            const agent = agents?.get?.(sid);
            if (agent) {
                if (typeof agent.stop === 'function')
                    await agent.stop();
                else if (typeof agent.abort === 'function')
                    await agent.abort();
            }
        }
        catch {
            // best-effort
        }
        // 2. Archive first so DSH unpins & stops any active workspace activity cleanly
        try {
            if (typeof registry?.archiveSession === 'function') {
                await registry.archiveSession(sid, { stopActivity: true });
            }
        }
        catch {
            // session may not exist on host anymore
        }
        // 3. Detach from workspace.sessionIds so it no longer appears in this workspace
        try {
            if (typeof ws?.detachSession === 'function') {
                await ws.detachSession(sid);
            }
        }
        catch {
            // ignore if already detached
        }
        // 4. Close/evict in-memory session handle if host exposes a method
        try {
            if (typeof sessions?.close === 'function')
                await sessions.close(sid);
            else if (typeof sessions?.delete === 'function')
                await sessions.delete(sid);
            else if (typeof sessions?.release === 'function')
                await sessions.release(sid);
        }
        catch {
            // ignore
        }
        // 5. Remove persisted session directory on disk
        const removedDirs = deleteSessionLogDirectories(sid, sessionsRoot);
        deletedPaths.push(...removedDirs);
    }
    // 6. Remove from Wisher state store (workspace mapping, session record, pending forms)
    const removedFromStore = store.removeWorkspaceWisher(workspaceId);
    const allDeletedIds = [...new Set([...sessionIds, ...removedFromStore])];
    try {
        ctx.emit?.('system-prompt/change');
        ctx.emit?.('tools/change');
    }
    catch {
        // best-effort
    }
    return {
        ok: true,
        workspaceId,
        deletedSessionIds: allDeletedIds,
        deletedPaths,
    };
}
export function installWorkspaceAutoProvisioner(ctx, store, config) {
    if (!config.autoProvisionSessions)
        return () => { };
    const provisionAll = async () => {
        const registry = resolveService(ctx, 'workspaceRegistry');
        if (!registry || typeof registry.list !== 'function')
            return;
        let workspaces = [];
        try {
            workspaces = registry.list();
        }
        catch {
            return;
        }
        for (const ws of workspaces) {
            try {
                await ensureWorkspaceWisherSession(ctx, store, config, ws);
            }
            catch (error) {
                ctx.logger?.warn?.(`[dsh-wisher] Auto-provision failed for workspace "${ws?.id}":`, error);
            }
        }
    };
    // Initial provisioning on startup (non-blocking)
    void provisionAll();
    if (typeof ctx.on !== 'function')
        return () => { };
    const off = ctx.on('domain/changed', (change) => {
        if (change?.domain === 'workspace') {
            void provisionAll();
        }
    });
    return typeof off === 'function' ? off : () => { };
}
export function collectSiblingSessionsByWorkspace(ctx, store) {
    const result = {};
    const registry = resolveService(ctx, 'workspaceRegistry');
    if (!registry || typeof registry.list !== 'function')
        return result;
    const sessionsSvc = resolveService(ctx, 'sessions');
    const agentsSvc = resolveService(ctx, 'agents');
    let archivedList = [];
    let workspaces = [];
    try {
        archivedList = Array.isArray(registry.archivedSessionIds) ? registry.archivedSessionIds : [];
        workspaces = registry.list() ?? [];
    }
    catch {
        return result;
    }
    const archived = new Set(archivedList);
    for (const ws of workspaces) {
        if (!ws?.id)
            continue;
        try {
            const list = [];
            const headerById = new Map();
            try {
                const headers = typeof ws.getSessionHeaders === 'function' ? ws.getSessionHeaders() : [];
                for (const h of headers) {
                    if (h?.id)
                        headerById.set(h.id, h);
                }
            }
            catch {
                // WorkspaceRegistry.getSessionHeaders() throws if any member header is unindexed;
                // fall back safely to live sessions / fallback labels without breaking status or mode routes.
            }
            const sessionIds = Array.isArray(ws.sessionIds) ? ws.sessionIds : [];
            for (const sid of sessionIds) {
                if (archived.has(sid) || store.isWisherSession(sid))
                    continue;
                try {
                    const liveSession = sessionsSvc?.get?.(sid);
                    const liveAgent = agentsSvc?.get?.(sid);
                    const header = liveSession?.header ?? headerById.get(sid);
                    const title = (typeof header?.title === 'string' && header.title.trim().length > 0 ? header.title.trim() : undefined) ??
                        (typeof header?.customTitle === 'string' && header.customTitle.trim().length > 0 ? header.customTitle.trim() : undefined) ??
                        `会话 ${sid.slice(0, 8)}`;
                    const surfaceNodes = liveSession?.surface?.nodes;
                    const blank = Array.isArray(surfaceNodes) ? surfaceNodes.length === 0 : false;
                    list.push({
                        sessionId: sid,
                        workspaceId: ws.id,
                        title,
                        updatedAt: typeof header?.updatedAt === 'string' ? header.updatedAt : '',
                        blank,
                        running: liveAgent?.status === 'running',
                    });
                }
                catch {
                    list.push({
                        sessionId: sid,
                        workspaceId: ws.id,
                        title: `会话 ${sid.slice(0, 8)}`,
                        updatedAt: '',
                        blank: false,
                        running: false,
                    });
                }
            }
            result[ws.id] = list;
        }
        catch {
            result[ws.id] = [];
        }
    }
    return result;
}
export async function sendPromptToSession(ctx, sessionId, text) {
    const controller = resolveService(ctx, 'sessionController');
    if (!controller || typeof controller.prompt !== 'function') {
        throw new Error('sessionController.prompt 不可用，无法发送提示词。');
    }
    const abortController = new AbortController();
    await controller.prompt({
        sessionId,
        requestId: randomUUID(),
        mode: 'queue',
        content: [{ type: 'text', text }],
    }, abortController.signal);
}
export async function dispatchExecutionPrompt(ctx, store, input) {
    const promptText = typeof input.promptText === 'string' ? input.promptText.trim() : '';
    if (!promptText) {
        throw new Error('派发内容不能为空。');
    }
    const sessionController = resolveService(ctx, 'sessionController');
    const workspaceRegistry = resolveService(ctx, 'workspaceRegistry');
    const sessionsSvc = resolveService(ctx, 'sessions');
    if (!sessionController) {
        throw new Error('sessionController 服务不可用，无法派发。');
    }
    const wisherRecord = store.getSession(input.wisherSessionId);
    let workspaceId = wisherRecord?.workspaceId;
    if (!workspaceId && workspaceRegistry?.list) {
        const foundWs = workspaceRegistry
            .list()
            .find((ws) => Array.isArray(ws.sessionIds) && ws.sessionIds.includes(input.wisherSessionId));
        workspaceId = foundWs?.id;
    }
    let targetSessionId;
    let targetSessionTitle;
    if (input.mode === 'new-session') {
        const createReq = workspaceId ? { workspaceId } : {};
        const created = await sessionController.create(createReq);
        if (!created?.sessionId) {
            throw new Error('创建新的开发执行会话失败。');
        }
        targetSessionId = created.sessionId;
        const rawTitle = (input.phaseTitle ?? 'Wisher 执行任务').trim();
        targetSessionTitle = rawTitle.slice(0, 60) || 'Wisher 执行任务';
        try {
            await sessionController.rename({
                sessionId: targetSessionId,
                title: targetSessionTitle,
            });
        }
        catch {
            // ignore if sessionTitle service not mounted
        }
    }
    else {
        targetSessionId = typeof input.targetSessionId === 'string' ? input.targetSessionId.trim() : '';
        if (!targetSessionId) {
            throw new Error('请选择目标已有会话。');
        }
        if (store.isWisherSession(targetSessionId)) {
            throw new Error('不能把开发执行提示词派发回 Wisher 规划会话，请选择普通开发会话。');
        }
        const archived = workspaceRegistry?.archivedSessionIds ?? [];
        if (archived.includes(targetSessionId)) {
            throw new Error(`目标会话 "${targetSessionId}" 已归档，无法直接派发。`);
        }
        const live = sessionsSvc?.get?.(targetSessionId);
        targetSessionTitle =
            live?.header?.title ??
                live?.header?.customTitle ??
                `会话 ${targetSessionId.slice(0, 8)}`;
    }
    await sendPromptToSession(ctx, targetSessionId, promptText);
    const record = {
        id: randomUUID(),
        cardId: input.cardId,
        phaseId: input.phaseId,
        phaseTitle: input.phaseTitle ?? input.phaseId,
        mode: input.mode,
        targetSessionId,
        targetSessionTitle,
        dispatchedAt: new Date().toISOString(),
    };
    store.recordDispatch(input.cardId, input.phaseId, record);
    return {
        ok: true,
        targetSessionId,
        targetSessionTitle,
        dispatchRecord: record,
    };
}
