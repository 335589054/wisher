import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { VALID_WISHER_MODES, VALID_WISHER_PERMISSIONS, VALID_WISHER_PROMPT_STYLES, } from '../shared/types.js';
const EMPTY_STATE = {
    version: 1,
    sessions: {},
    workspaceToSession: {},
    submittedForms: {},
    dispatches: {},
};
function sanitizePersisted(raw, defaultMode, defaultPermissionMode = 'read-only', defaultPromptStyle = 'default') {
    if (!raw || typeof raw !== 'object') {
        return {
            version: 1,
            sessions: {},
            workspaceToSession: {},
            submittedForms: {},
            dispatches: {},
        };
    }
    const obj = raw;
    const sessions = {};
    if (obj.sessions && typeof obj.sessions === 'object' && !Array.isArray(obj.sessions)) {
        for (const [sid, val] of Object.entries(obj.sessions)) {
            if (!val || typeof val !== 'object')
                continue;
            const rec = val;
            const mode = typeof rec.mode === 'string' && VALID_WISHER_MODES.has(rec.mode)
                ? rec.mode
                : defaultMode;
            const permissionMode = typeof rec.permissionMode === 'string' &&
                VALID_WISHER_PERMISSIONS.has(rec.permissionMode)
                ? rec.permissionMode
                : defaultPermissionMode;
            const promptStyle = typeof rec.promptStyle === 'string' &&
                VALID_WISHER_PROMPT_STYLES.has(rec.promptStyle)
                ? rec.promptStyle
                : defaultPromptStyle;
            sessions[sid] = {
                sessionId: typeof rec.sessionId === 'string' ? rec.sessionId : sid,
                workspaceId: typeof rec.workspaceId === 'string' ? rec.workspaceId : '',
                workspacePath: typeof rec.workspacePath === 'string' ? rec.workspacePath : '',
                mode,
                modeLocked: Boolean(rec.modeLocked),
                permissionMode,
                promptStyle,
                createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : new Date().toISOString(),
                updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : new Date().toISOString(),
            };
        }
    }
    const workspaceToSession = {};
    if (obj.workspaceToSession && typeof obj.workspaceToSession === 'object' && !Array.isArray(obj.workspaceToSession)) {
        for (const [wid, sid] of Object.entries(obj.workspaceToSession)) {
            if (typeof sid === 'string' && sid.length > 0) {
                workspaceToSession[wid] = sid;
            }
        }
    }
    const submittedForms = obj.submittedForms && typeof obj.submittedForms === 'object' && !Array.isArray(obj.submittedForms)
        ? { ...obj.submittedForms }
        : {};
    const dispatches = obj.dispatches && typeof obj.dispatches === 'object' && !Array.isArray(obj.dispatches)
        ? { ...obj.dispatches }
        : {};
    return {
        version: 1,
        sessions,
        workspaceToSession,
        submittedForms,
        dispatches,
    };
}
export class WisherStateStore {
    config;
    logger;
    state;
    pendingForms = new Map();
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
        this.state = this.load();
    }
    load() {
        const file = this.config.stateFilePath;
        if (!file || !existsSync(file)) {
            return sanitizePersisted(EMPTY_STATE, this.config.defaultMode, this.config.defaultPermissionMode, this.config.defaultPromptStyle);
        }
        try {
            const raw = JSON.parse(readFileSync(file, 'utf8'));
            return sanitizePersisted(raw, this.config.defaultMode, this.config.defaultPermissionMode, this.config.defaultPromptStyle);
        }
        catch (error) {
            this.logger?.warn?.('[dsh-wisher] Failed to read state file, starting fresh:', error);
            return sanitizePersisted(EMPTY_STATE, this.config.defaultMode, this.config.defaultPermissionMode, this.config.defaultPromptStyle);
        }
    }
    save() {
        const file = this.config.stateFilePath;
        if (!file)
            return;
        try {
            mkdirSync(dirname(file), { recursive: true });
            const tmpPath = `${file}.${process.pid}.tmp`;
            writeFileSync(tmpPath, `${JSON.stringify(this.state, null, 2)}\n`, 'utf8');
            renameSync(tmpPath, file);
        }
        catch (error) {
            this.logger?.warn?.('[dsh-wisher] Failed to persist state file:', error);
        }
    }
    isWisherSession(sessionId) {
        if (typeof sessionId !== 'string' || sessionId.length === 0)
            return false;
        return Object.hasOwn(this.state.sessions, sessionId);
    }
    getSession(sessionId) {
        if (typeof sessionId !== 'string' || sessionId.length === 0)
            return undefined;
        return this.state.sessions[sessionId];
    }
    getMode(sessionId) {
        const rec = this.getSession(sessionId);
        return rec?.mode ?? this.config.defaultMode;
    }
    getPermissionMode(sessionId) {
        const rec = this.getSession(sessionId);
        if (rec?.permissionMode && VALID_WISHER_PERMISSIONS.has(rec.permissionMode)) {
            return rec.permissionMode;
        }
        return this.config.defaultPermissionMode ?? 'read-only';
    }
    setPermissionMode(sessionId, permissionMode) {
        if (!VALID_WISHER_PERMISSIONS.has(permissionMode)) {
            throw new Error(`Invalid Wisher permission mode: "${String(permissionMode)}"`);
        }
        const now = new Date().toISOString();
        const existing = this.state.sessions[sessionId];
        const next = existing
            ? { ...existing, permissionMode, updatedAt: now }
            : {
                sessionId,
                workspaceId: '',
                workspacePath: '',
                mode: this.config.defaultMode,
                modeLocked: false,
                permissionMode,
                promptStyle: this.config.defaultPromptStyle ?? 'default',
                createdAt: now,
                updatedAt: now,
            };
        this.state.sessions[sessionId] = next;
        this.save();
        return next;
    }
    getPromptStyle(sessionId) {
        const rec = this.getSession(sessionId);
        if (rec?.promptStyle && VALID_WISHER_PROMPT_STYLES.has(rec.promptStyle)) {
            return rec.promptStyle;
        }
        return this.config.defaultPromptStyle ?? 'default';
    }
    setPromptStyle(sessionId, promptStyle) {
        if (!VALID_WISHER_PROMPT_STYLES.has(promptStyle)) {
            throw new Error(`Invalid Wisher prompt style: "${String(promptStyle)}"`);
        }
        const now = new Date().toISOString();
        const existing = this.state.sessions[sessionId];
        const next = existing
            ? { ...existing, promptStyle, updatedAt: now }
            : {
                sessionId,
                workspaceId: '',
                workspacePath: '',
                mode: this.config.defaultMode,
                modeLocked: false,
                permissionMode: this.config.defaultPermissionMode ?? 'read-only',
                promptStyle,
                createdAt: now,
                updatedAt: now,
            };
        this.state.sessions[sessionId] = next;
        this.save();
        return next;
    }
    getWorkspaceSessionIds(workspaceId) {
        if (typeof workspaceId !== 'string' || workspaceId.length === 0)
            return [];
        const ids = new Set();
        const mapped = this.state.workspaceToSession[workspaceId];
        if (mapped)
            ids.add(mapped);
        for (const [sid, rec] of Object.entries(this.state.sessions)) {
            if (rec.workspaceId === workspaceId) {
                ids.add(sid);
            }
        }
        return [...ids];
    }
    removeWorkspaceWisher(workspaceId, explicitSessionId) {
        const removed = new Set();
        if (workspaceId) {
            const mapped = this.state.workspaceToSession[workspaceId];
            if (mapped)
                removed.add(mapped);
            delete this.state.workspaceToSession[workspaceId];
            for (const [sid, rec] of Object.entries(this.state.sessions)) {
                if (rec.workspaceId === workspaceId) {
                    removed.add(sid);
                }
            }
        }
        if (explicitSessionId) {
            removed.add(explicitSessionId);
            for (const [wid, sid] of Object.entries(this.state.workspaceToSession)) {
                if (sid === explicitSessionId) {
                    delete this.state.workspaceToSession[wid];
                }
            }
        }
        for (const sid of removed) {
            delete this.state.sessions[sid];
            for (const [callId, form] of this.pendingForms.entries()) {
                if (form.sessionId === sid) {
                    this.pendingForms.delete(callId);
                }
            }
        }
        if (removed.size > 0 || workspaceId) {
            this.save();
        }
        return [...removed];
    }
    isModeLocked(sessionId) {
        const rec = this.getSession(sessionId);
        return Boolean(rec?.modeLocked);
    }
    lockMode(sessionId) {
        if (typeof sessionId !== 'string' || sessionId.length === 0)
            return undefined;
        const existing = this.state.sessions[sessionId];
        if (!existing)
            return undefined;
        if (existing.modeLocked)
            return existing;
        const next = {
            ...existing,
            modeLocked: true,
            updatedAt: new Date().toISOString(),
        };
        this.state.sessions[sessionId] = next;
        this.save();
        return next;
    }
    setMode(sessionId, mode) {
        if (!VALID_WISHER_MODES.has(mode)) {
            throw new Error(`Invalid Wisher mode: "${String(mode)}"`);
        }
        const now = new Date().toISOString();
        const existing = this.state.sessions[sessionId];
        const next = existing
            ? { ...existing, mode, modeLocked: Boolean(existing.modeLocked), updatedAt: now }
            : {
                sessionId,
                workspaceId: '',
                workspacePath: '',
                mode,
                modeLocked: false,
                permissionMode: this.config.defaultPermissionMode ?? 'read-only',
                promptStyle: this.config.defaultPromptStyle ?? 'default',
                createdAt: now,
                updatedAt: now,
            };
        this.state.sessions[sessionId] = next;
        this.save();
        return next;
    }
    registerWisherSession(input) {
        const now = new Date().toISOString();
        const existing = this.state.sessions[input.sessionId];
        const next = {
            sessionId: input.sessionId,
            workspaceId: input.workspaceId,
            workspacePath: input.workspacePath,
            mode: input.mode ?? existing?.mode ?? this.config.defaultMode,
            modeLocked: Boolean(existing?.modeLocked),
            permissionMode: input.permissionMode ?? existing?.permissionMode ?? this.config.defaultPermissionMode ?? 'read-only',
            promptStyle: input.promptStyle ?? existing?.promptStyle ?? this.config.defaultPromptStyle ?? 'default',
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
        };
        this.state.sessions[input.sessionId] = next;
        if (input.workspaceId) {
            this.state.workspaceToSession[input.workspaceId] = input.sessionId;
        }
        this.save();
        return next;
    }
    getWorkspaceSessionId(workspaceId) {
        if (typeof workspaceId !== 'string' || workspaceId.length === 0)
            return undefined;
        return this.state.workspaceToSession[workspaceId];
    }
    setPendingForm(summary) {
        this.pendingForms.set(summary.callId, summary);
    }
    deletePendingForm(callId) {
        this.pendingForms.delete(callId);
    }
    getPendingForm(callId) {
        return this.pendingForms.get(callId);
    }
    recordFormSubmission(callId, output) {
        this.pendingForms.delete(callId);
        this.state.submittedForms[callId] = output;
        this.save();
    }
    getFormSubmission(callId) {
        return this.state.submittedForms[callId];
    }
    recordDispatch(cardId, phaseId, record) {
        const key = `${cardId}:${phaseId}`;
        const list = this.state.dispatches[key] ? [...this.state.dispatches[key]] : [];
        list.push(record);
        this.state.dispatches[key] = list;
        this.save();
    }
    getDispatches(cardId, phaseId) {
        if (phaseId !== undefined) {
            return [...(this.state.dispatches[`${cardId}:${phaseId}`] ?? [])];
        }
        const prefix = `${cardId}:`;
        const all = [];
        for (const [k, list] of Object.entries(this.state.dispatches)) {
            if (k.startsWith(prefix))
                all.push(...list);
        }
        return all;
    }
    getSnapshot(siblingSessionsByWorkspace = {}) {
        const pendingObj = {};
        for (const [k, v] of this.pendingForms.entries()) {
            pendingObj[k] = v;
        }
        return {
            enabled: this.config.enabled,
            defaultMode: this.config.defaultMode,
            defaultPermissionMode: this.config.defaultPermissionMode ?? 'read-only',
            defaultPromptStyle: this.config.defaultPromptStyle ?? 'default',
            apiPrefix: this.config.apiPrefix,
            sessions: { ...this.state.sessions },
            workspaceToSession: { ...this.state.workspaceToSession },
            pendingForms: pendingObj,
            submittedForms: { ...this.state.submittedForms },
            dispatches: { ...this.state.dispatches },
            siblingSessionsByWorkspace,
        };
    }
}
export function createWisherStateStore(config, logger) {
    return new WisherStateStore(config, logger);
}
