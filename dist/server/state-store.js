import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { VALID_WISHER_MODES, } from '../shared/types.js';
const EMPTY_STATE = {
    version: 1,
    sessions: {},
    workspaceToSession: {},
    submittedForms: {},
    dispatches: {},
};
function sanitizePersisted(raw, defaultMode) {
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
            sessions[sid] = {
                sessionId: typeof rec.sessionId === 'string' ? rec.sessionId : sid,
                workspaceId: typeof rec.workspaceId === 'string' ? rec.workspaceId : '',
                workspacePath: typeof rec.workspacePath === 'string' ? rec.workspacePath : '',
                mode,
                modeLocked: Boolean(rec.modeLocked),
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
            return sanitizePersisted(EMPTY_STATE, this.config.defaultMode);
        }
        try {
            const raw = JSON.parse(readFileSync(file, 'utf8'));
            return sanitizePersisted(raw, this.config.defaultMode);
        }
        catch (error) {
            this.logger?.warn?.('[dsh-wisher] Failed to read state file, starting fresh:', error);
            return sanitizePersisted(EMPTY_STATE, this.config.defaultMode);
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
