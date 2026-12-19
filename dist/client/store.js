import * as React from 'react';
const DEFAULT_API_PREFIX = '/api/wisher';
function makeStore(initial) {
    let value = initial;
    const listeners = new Set();
    return {
        get: () => value,
        update: (updater) => {
            const next = updater(value);
            if (Object.is(value, next))
                return;
            value = next;
            for (const fn of listeners)
                fn();
        },
        subscribe: (fn) => {
            listeners.add(fn);
            return () => {
                listeners.delete(fn);
            };
        },
    };
}
const initialState = {
    loaded: false,
    enabled: true,
    defaultMode: 'chat',
    apiPrefix: DEFAULT_API_PREFIX,
    sessions: {},
    workspaceToSession: {},
    pendingForms: {},
    submittedForms: {},
    dispatches: {},
    siblingSessionsByWorkspace: {},
    modeError: null,
    pendingModeSession: {},
    pendingFormsSubmit: {},
    pendingTriggerSession: {},
    pendingDispatchKey: {},
};
export const wisherStore = makeStore(initialState);
let uiWorkspaceRef;
export function setUiWorkspaceRef(ref) {
    uiWorkspaceRef = ref;
}
export function navigateToSession(sessionId) {
    if (!sessionId)
        return false;
    if (uiWorkspaceRef && typeof uiWorkspaceRef.openSession === 'function') {
        uiWorkspaceRef.openSession(sessionId);
        return true;
    }
    return false;
}
export function useWisherState() {
    return React.useSyncExternalStore(wisherStore.subscribe, wisherStore.get, wisherStore.get);
}
export function applyServerSnapshot(data) {
    if (!data || typeof data !== 'object')
        return;
    wisherStore.update((prev) => ({
        ...prev,
        loaded: true,
        enabled: typeof data.enabled === 'boolean' ? data.enabled : prev.enabled,
        defaultMode: typeof data.defaultMode === 'string' ? data.defaultMode : prev.defaultMode,
        apiPrefix: typeof data.apiPrefix === 'string' && data.apiPrefix.startsWith('/') ? data.apiPrefix : prev.apiPrefix,
        sessions: data.sessions ? { ...data.sessions } : prev.sessions,
        workspaceToSession: data.workspaceToSession ? { ...data.workspaceToSession } : prev.workspaceToSession,
        pendingForms: data.pendingForms ? { ...data.pendingForms } : prev.pendingForms,
        submittedForms: data.submittedForms ? { ...data.submittedForms } : prev.submittedForms,
        dispatches: data.dispatches ? { ...data.dispatches } : prev.dispatches,
        siblingSessionsByWorkspace: data.siblingSessionsByWorkspace
            ? { ...data.siblingSessionsByWorkspace }
            : prev.siblingSessionsByWorkspace,
    }));
}
export function isWisherSession(state, sessionId) {
    if (!state.enabled || typeof sessionId !== 'string' || sessionId.length === 0)
        return false;
    return Object.hasOwn(state.sessions, sessionId);
}
export function getSessionRecord(state, sessionId) {
    if (!sessionId)
        return undefined;
    return state.sessions[sessionId];
}
export function getSiblingSessionsForWisher(state, wisherSessionId) {
    const rec = getSessionRecord(state, wisherSessionId);
    if (rec?.workspaceId && Array.isArray(state.siblingSessionsByWorkspace[rec.workspaceId])) {
        return state.siblingSessionsByWorkspace[rec.workspaceId];
    }
    const all = [];
    for (const list of Object.values(state.siblingSessionsByWorkspace)) {
        if (Array.isArray(list))
            all.push(...list);
    }
    return all;
}
let lastRefreshAt = 0;
let inflightRefresh = null;
export async function refreshWisherStatus() {
    if (typeof fetch !== 'function')
        return;
    if (inflightRefresh)
        return inflightRefresh;
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    lastRefreshAt = Date.now();
    inflightRefresh = (async () => {
        try {
            const res = await fetch(`${prefix}/status`, { cache: 'no-store', credentials: 'same-origin' });
            if (!res.ok)
                return;
            const data = (await res.json());
            applyServerSnapshot(data);
        }
        catch {
            // ignore transient offline error
        }
        finally {
            inflightRefresh = null;
        }
    })();
    return inflightRefresh;
}
export function ensureStatusSynced(force = false) {
    const now = Date.now();
    if (!force && now - lastRefreshAt < 1500)
        return;
    void refreshWisherStatus();
}
export function markKnownWisherSession(sessionId, fallbackMode) {
    if (typeof sessionId !== 'string' || sessionId.length === 0)
        return;
    const state = wisherStore.get();
    if (!Object.hasOwn(state.sessions, sessionId)) {
        const now = new Date().toISOString();
        wisherStore.update((s) => ({
            ...s,
            sessions: Object.hasOwn(s.sessions, sessionId)
                ? s.sessions
                : {
                    ...s.sessions,
                    [sessionId]: {
                        sessionId,
                        workspaceId: '',
                        workspacePath: '',
                        mode: fallbackMode ?? s.defaultMode,
                        createdAt: now,
                        updatedAt: now,
                    },
                },
        }));
        ensureStatusSynced(true);
    }
}
export function useIsSessionModeLocked(props, state, sessionId) {
    const rec = getSessionRecord(state, sessionId);
    const serverLocked = Boolean(rec?.modeLocked);
    const clientStarted = typeof props?.useSession === 'function'
        ? props.useSession((s) => {
            if (!s)
                return false;
            if (s.running ||
                s.promptAttempted ||
                s.firstPromptPendingTurn ||
                (Array.isArray(s.pendingSubmissions) && s.pendingSubmissions.length > 0) ||
                (Array.isArray(s.acceptedSubmissions) && s.acceptedSubmissions.length > 0)) {
                return true;
            }
            if (Array.isArray(s.events)) {
                return s.events.some((ev) => ev?.type === 'user/message' || ev?.type === 'assistant/message');
            }
            return false;
        })
        : false;
    return serverLocked || Boolean(clientStarted);
}
export async function switchWisherMode(sessionId, mode) {
    if (!sessionId)
        return false;
    const prev = wisherStore.get().sessions[sessionId];
    if (prev?.modeLocked) {
        wisherStore.update((s) => ({
            ...s,
            modeError: '当前会话已发送对话，Wisher 模式已锁定，无法修改。',
        }));
        return false;
    }
    wisherStore.update((s) => ({
        ...s,
        modeError: null,
        sessions: {
            ...s.sessions,
            [sessionId]: {
                ...(prev ?? {
                    sessionId,
                    workspaceId: '',
                    workspacePath: '',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                }),
                mode,
                updatedAt: new Date().toISOString(),
            },
        },
        pendingModeSession: { ...s.pendingModeSession, [sessionId]: true },
    }));
    try {
        const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
        const res = await fetch(`${prefix}/mode`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, mode }),
        });
        let body = {};
        try {
            body = (await res.json());
        }
        catch {
            body = {};
        }
        if (!res.ok || body.ok === false) {
            if (res.status === 409 && body.snapshot) {
                applyServerSnapshot(body.snapshot);
            }
            throw new Error(body.error ?? `HTTP ${res.status}`);
        }
        if (body.record) {
            wisherStore.update((s) => ({
                ...s,
                sessions: {
                    ...s.sessions,
                    [sessionId]: body.record,
                },
            }));
        }
        if (body.snapshot)
            applyServerSnapshot(body.snapshot);
        return true;
    }
    catch (error) {
        const reason = error?.message ?? '模式切换失败';
        if (typeof console !== 'undefined' && typeof console.warn === 'function') {
            console.warn('[dsh-wisher] switchWisherMode failed:', reason);
        }
        wisherStore.update((s) => {
            const restored = { ...s.sessions };
            if (prev)
                restored[sessionId] = prev;
            else
                delete restored[sessionId];
            if (s.sessions[sessionId]?.modeLocked && restored[sessionId]) {
                restored[sessionId] = { ...restored[sessionId], modeLocked: true };
            }
            return { ...s, sessions: restored, modeError: reason };
        });
        return false;
    }
    finally {
        wisherStore.update((s) => {
            const next = { ...s.pendingModeSession };
            delete next[sessionId];
            return { ...s, pendingModeSession: next };
        });
    }
}
export async function submitWishForm(sessionId, callId, answers) {
    wisherStore.update((s) => ({
        ...s,
        pendingFormsSubmit: { ...s.pendingFormsSubmit, [callId]: true },
    }));
    try {
        const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
        const res = await fetch(`${prefix}/form/submit`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId, callId, answers }),
        });
        const body = (await res.json());
        if (!res.ok || !body.ok || !body.result) {
            return { ok: false, error: body.error ?? `提交失败 (HTTP ${res.status})` };
        }
        wisherStore.update((s) => ({
            ...s,
            submittedForms: { ...s.submittedForms, [callId]: body.result },
        }));
        if (body.snapshot)
            applyServerSnapshot(body.snapshot);
        return { ok: true, result: body.result };
    }
    catch (error) {
        return { ok: false, error: error?.message ?? '网络异常，表单提交失败' };
    }
    finally {
        wisherStore.update((s) => {
            const next = { ...s.pendingFormsSubmit };
            delete next[callId];
            return { ...s, pendingFormsSubmit: next };
        });
    }
}
export async function dispatchPromptPhase(payload) {
    const key = `${payload.cardId}:${payload.phaseId}`;
    wisherStore.update((s) => ({
        ...s,
        pendingDispatchKey: { ...s.pendingDispatchKey, [key]: true },
    }));
    try {
        const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
        const res = await fetch(`${prefix}/dispatch`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload),
        });
        const body = (await res.json());
        if (!res.ok || !body.ok || !body.dispatchRecord) {
            return { ok: false, error: body.error ?? `派发失败 (HTTP ${res.status})` };
        }
        wisherStore.update((s) => {
            const existing = s.dispatches[key] ?? [];
            return {
                ...s,
                dispatches: {
                    ...s.dispatches,
                    [key]: [...existing, body.dispatchRecord],
                },
            };
        });
        if (body.snapshot)
            applyServerSnapshot(body.snapshot);
        return { ok: true, dispatchRecord: body.dispatchRecord };
    }
    catch (error) {
        return { ok: false, error: error?.message ?? '派发请求失败' };
    }
    finally {
        wisherStore.update((s) => {
            const next = { ...s.pendingDispatchKey };
            delete next[key];
            return { ...s, pendingDispatchKey: next };
        });
    }
}
export async function triggerGeneratePrompts(sessionId) {
    if (!sessionId)
        return { ok: false, error: '无效会话' };
    wisherStore.update((s) => ({
        ...s,
        pendingTriggerSession: { ...s.pendingTriggerSession, [sessionId]: true },
    }));
    try {
        const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
        const res = await fetch(`${prefix}/trigger-prompts`, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId }),
        });
        const body = (await res.json());
        if (!res.ok || !body.ok) {
            return { ok: false, error: body.error ?? `触发失败 (HTTP ${res.status})` };
        }
        if (body.snapshot)
            applyServerSnapshot(body.snapshot);
        return { ok: true };
    }
    catch (error) {
        return { ok: false, error: error?.message ?? '触发失败' };
    }
    finally {
        wisherStore.update((s) => {
            const next = { ...s.pendingTriggerSession };
            delete next[sessionId];
            return { ...s, pendingTriggerSession: next };
        });
    }
}
export function safeJsonParse(raw) {
    if (raw && typeof raw === 'object')
        return raw;
    if (typeof raw !== 'string' || raw.trim().length === 0)
        return undefined;
    try {
        return JSON.parse(raw);
    }
    catch {
        return undefined;
    }
}
export function extractToolBlockArgs(props) {
    const block = props?.block;
    const direct = safeJsonParse(props?.input) ??
        safeJsonParse(props?.arguments) ??
        safeJsonParse(props?.args) ??
        safeJsonParse(block?.call?.args) ??
        safeJsonParse(block?.call?.arguments) ??
        safeJsonParse(block?.args) ??
        safeJsonParse(block?.arguments) ??
        safeJsonParse(block?.call?.argsRaw) ??
        safeJsonParse(block?.argsRaw) ??
        safeJsonParse(props?.argsRaw);
    return direct;
}
export function resolveActiveSessionId(props, state) {
    const nodeData = props?.node?.data ?? props?.data;
    const direct = (typeof nodeData?.sessionId === 'string' && nodeData.sessionId) ||
        (typeof props?.sessionId === 'string' && props.sessionId) ||
        '';
    if (direct)
        return direct;
    if (typeof document !== 'undefined') {
        const el = document.querySelector('[data-conversation-session]');
        const domSid = el?.getAttribute('data-conversation-session');
        if (domSid)
            return domSid;
    }
    const cwd = typeof props?.cwd === 'string' ? props.cwd.replace(/\//g, '\\').toLowerCase() : '';
    if (cwd) {
        const match = Object.values(state.sessions).find((s) => (s.workspacePath || '').replace(/\//g, '\\').toLowerCase() === cwd);
        if (match)
            return match.sessionId;
    }
    return '';
}
export function extractToolBlockOutput(props) {
    if (props?.result && typeof props.result === 'object') {
        return props.result;
    }
    const block = props?.block;
    if (!block || !Array.isArray(block.content))
        return undefined;
    for (const item of block.content) {
        if (item?.type === 'text' && typeof item.text === 'string') {
            const parsed = safeJsonParse(item.text);
            if (parsed !== undefined)
                return parsed;
        }
    }
    return undefined;
}
