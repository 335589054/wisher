window.__ModuleLoader__.load({
  id: 'dsh-wisher',
  factory: (require) => {
    'use strict';
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.tsx
var index_exports = {};
__export(index_exports, {
  CloseWisherConfirmDialog: () => CloseWisherConfirmDialog,
  MarkdownDocCard: () => MarkdownDocCard,
  PromptHandoffCard: () => PromptHandoffCard,
  TriggerPromptButton: () => TriggerPromptButton,
  WishFormCard: () => WishFormCard,
  WisherModeSwitcher: () => WisherModeSwitcher,
  WisherSidebarHover: () => WisherSidebarHover,
  WisherSidebarLeading: () => WisherSidebarLeading,
  WisherSidebarTrailing: () => WisherSidebarTrailing,
  WisherWelcomeCard: () => WisherWelcomeCard,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/shared/events.ts
var DOC_CARD_EVENT_TYPE = "plugin:wisher/doc-card";
var WELCOME_EVENT_TYPE = "plugin:wisher/welcome";
var FORM_CARD_EVENT_TYPE = "plugin:wisher/form-card";
var HANDOFF_CARD_EVENT_TYPE = "plugin:wisher/handoff-card";

// src/client/components/CloseWisherConfirmDialog.tsx
var React2 = __toESM(require("react"), 1);

// src/client/store.ts
var React = __toESM(require("react"), 1);
var DEFAULT_API_PREFIX = "/api/wisher";
function makeStore(initial) {
  let value = initial;
  const listeners = /* @__PURE__ */ new Set();
  return {
    get: () => value,
    update: (updater) => {
      const next = updater(value);
      if (Object.is(value, next)) return;
      value = next;
      for (const fn of listeners) fn();
    },
    subscribe: (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    }
  };
}
var initialState = {
  loaded: false,
  enabled: true,
  defaultMode: "chat",
  defaultPermissionMode: "read-only",
  defaultPromptStyle: "default",
  apiPrefix: DEFAULT_API_PREFIX,
  sessions: {},
  workspaceToSession: {},
  pendingForms: {},
  submittedForms: {},
  dispatches: {},
  siblingSessionsByWorkspace: {},
  modeError: null,
  permissionError: null,
  promptStyleError: null,
  pendingModeSession: {},
  pendingPermissionSession: {},
  pendingPromptStyleSession: {},
  pendingWorkspaceToggle: {},
  pendingCloseConfirm: null,
  closeConfirmBusy: false,
  closeConfirmError: null,
  pendingFormsSubmit: {},
  pendingTriggerSession: {},
  pendingDispatchKey: {}
};
var wisherStore = makeStore(initialState);
var uiWorkspaceRef;
function setUiWorkspaceRef(ref) {
  uiWorkspaceRef = ref;
}
function navigateToSession(sessionId) {
  if (!sessionId) return false;
  if (uiWorkspaceRef && typeof uiWorkspaceRef.openSession === "function") {
    uiWorkspaceRef.openSession(sessionId);
    return true;
  }
  return false;
}
function useWisherState() {
  return React.useSyncExternalStore(wisherStore.subscribe, wisherStore.get, wisherStore.get);
}
function applyServerSnapshot(data) {
  if (!data || typeof data !== "object") return;
  wisherStore.update((prev) => ({
    ...prev,
    loaded: true,
    enabled: typeof data.enabled === "boolean" ? data.enabled : prev.enabled,
    defaultMode: typeof data.defaultMode === "string" ? data.defaultMode : prev.defaultMode,
    defaultPermissionMode: data.defaultPermissionMode === "workspace-write" || data.defaultPermissionMode === "read-only" ? data.defaultPermissionMode : prev.defaultPermissionMode,
    defaultPromptStyle: data.defaultPromptStyle === "concise" || data.defaultPromptStyle === "default" ? data.defaultPromptStyle : prev.defaultPromptStyle,
    apiPrefix: typeof data.apiPrefix === "string" && data.apiPrefix.startsWith("/") ? data.apiPrefix : prev.apiPrefix,
    sessions: data.sessions ? { ...data.sessions } : prev.sessions,
    workspaceToSession: data.workspaceToSession ? { ...data.workspaceToSession } : prev.workspaceToSession,
    pendingForms: data.pendingForms ? { ...data.pendingForms } : prev.pendingForms,
    submittedForms: data.submittedForms ? { ...data.submittedForms } : prev.submittedForms,
    dispatches: data.dispatches ? { ...data.dispatches } : prev.dispatches,
    siblingSessionsByWorkspace: data.siblingSessionsByWorkspace ? { ...data.siblingSessionsByWorkspace } : prev.siblingSessionsByWorkspace
  }));
}
function isWisherSession(state, sessionId) {
  if (!state.enabled || typeof sessionId !== "string" || sessionId.length === 0) return false;
  return Object.hasOwn(state.sessions, sessionId);
}
function getSessionRecord(state, sessionId) {
  if (!sessionId) return void 0;
  return state.sessions[sessionId];
}
function getSiblingSessionsForWisher(state, wisherSessionId) {
  const rec = getSessionRecord(state, wisherSessionId);
  if (rec?.workspaceId && Array.isArray(state.siblingSessionsByWorkspace[rec.workspaceId])) {
    return state.siblingSessionsByWorkspace[rec.workspaceId];
  }
  const all = [];
  for (const list of Object.values(state.siblingSessionsByWorkspace)) {
    if (Array.isArray(list)) all.push(...list);
  }
  return all;
}
var lastRefreshAt = 0;
var inflightRefresh = null;
async function refreshWisherStatus() {
  if (typeof fetch !== "function") return;
  if (inflightRefresh) return inflightRefresh;
  const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
  lastRefreshAt = Date.now();
  inflightRefresh = (async () => {
    try {
      const res = await fetch(`${prefix}/status`, { cache: "no-store", credentials: "same-origin" });
      if (!res.ok) return;
      const data = await res.json();
      applyServerSnapshot(data);
    } catch {
    } finally {
      inflightRefresh = null;
    }
  })();
  return inflightRefresh;
}
function ensureStatusSynced(force = false) {
  const now = Date.now();
  if (!force && now - lastRefreshAt < 1500) return;
  void refreshWisherStatus();
}
function markKnownWisherSession(sessionId, fallbackMode) {
  if (typeof sessionId !== "string" || sessionId.length === 0) return;
  const state = wisherStore.get();
  if (!Object.hasOwn(state.sessions, sessionId)) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    wisherStore.update((s) => ({
      ...s,
      sessions: Object.hasOwn(s.sessions, sessionId) ? s.sessions : {
        ...s.sessions,
        [sessionId]: {
          sessionId,
          workspaceId: "",
          workspacePath: "",
          mode: fallbackMode ?? s.defaultMode,
          createdAt: now,
          updatedAt: now
        }
      }
    }));
    ensureStatusSynced(true);
  }
}
function useIsSessionModeLocked(props, state, sessionId) {
  const rec = getSessionRecord(state, sessionId);
  const serverLocked = Boolean(rec?.modeLocked);
  const clientStarted = typeof props?.useSession === "function" ? props.useSession((s) => {
    if (!s) return false;
    if (s.running || s.promptAttempted || s.firstPromptPendingTurn || Array.isArray(s.pendingSubmissions) && s.pendingSubmissions.length > 0 || Array.isArray(s.acceptedSubmissions) && s.acceptedSubmissions.length > 0) {
      return true;
    }
    if (Array.isArray(s.events)) {
      return s.events.some(
        (ev) => ev?.type === "user/message" || ev?.type === "assistant/message"
      );
    }
    return false;
  }) : false;
  return serverLocked || Boolean(clientStarted);
}
async function switchWisherMode(sessionId, mode) {
  if (!sessionId) return false;
  const prev = wisherStore.get().sessions[sessionId];
  if (prev?.modeLocked) {
    wisherStore.update((s) => ({
      ...s,
      modeError: "\u5F53\u524D\u4F1A\u8BDD\u5DF2\u53D1\u9001\u5BF9\u8BDD\uFF0CWisher \u6A21\u5F0F\u5DF2\u9501\u5B9A\uFF0C\u65E0\u6CD5\u4FEE\u6539\u3002"
    }));
    return false;
  }
  wisherStore.update((s) => ({
    ...s,
    modeError: null,
    sessions: {
      ...s.sessions,
      [sessionId]: {
        ...prev ?? {
          sessionId,
          workspaceId: "",
          workspacePath: "",
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        mode,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    },
    pendingModeSession: { ...s.pendingModeSession, [sessionId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/mode`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId, mode })
    });
    let body = {};
    try {
      body = await res.json();
    } catch {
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
          [sessionId]: body.record
        }
      }));
    }
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    return true;
  } catch (error) {
    const reason = error?.message ?? "\u6A21\u5F0F\u5207\u6362\u5931\u8D25";
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[dsh-wisher] switchWisherMode failed:", reason);
    }
    wisherStore.update((s) => {
      const restored = { ...s.sessions };
      if (prev) restored[sessionId] = prev;
      else delete restored[sessionId];
      if (s.sessions[sessionId]?.modeLocked && restored[sessionId]) {
        restored[sessionId] = { ...restored[sessionId], modeLocked: true };
      }
      return { ...s, sessions: restored, modeError: reason };
    });
    return false;
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingModeSession };
      delete next[sessionId];
      return { ...s, pendingModeSession: next };
    });
  }
}
async function switchWisherPermission(sessionId, permissionMode) {
  if (!sessionId) return false;
  const prev = wisherStore.get().sessions[sessionId];
  wisherStore.update((s) => ({
    ...s,
    permissionError: null,
    sessions: {
      ...s.sessions,
      [sessionId]: {
        ...prev ?? {
          sessionId,
          workspaceId: "",
          workspacePath: "",
          mode: s.defaultMode,
          promptStyle: s.defaultPromptStyle,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        permissionMode,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    },
    pendingPermissionSession: { ...s.pendingPermissionSession, [sessionId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/permission`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId, permissionMode })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) {
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    else if (body.record) {
      wisherStore.update((s) => ({
        ...s,
        sessions: { ...s.sessions, [sessionId]: body.record }
      }));
    }
    return true;
  } catch (error) {
    const reason = error?.message ?? "\u6743\u9650\u5207\u6362\u5931\u8D25";
    wisherStore.update((s) => {
      const restored = { ...s.sessions };
      if (prev) restored[sessionId] = prev;
      else delete restored[sessionId];
      return { ...s, sessions: restored, permissionError: reason };
    });
    return false;
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingPermissionSession };
      delete next[sessionId];
      return { ...s, pendingPermissionSession: next };
    });
  }
}
async function switchWisherPromptStyle(sessionId, promptStyle) {
  if (!sessionId) return false;
  const prev = wisherStore.get().sessions[sessionId];
  wisherStore.update((s) => ({
    ...s,
    promptStyleError: null,
    sessions: {
      ...s.sessions,
      [sessionId]: {
        ...prev ?? {
          sessionId,
          workspaceId: "",
          workspacePath: "",
          mode: s.defaultMode,
          permissionMode: s.defaultPermissionMode,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        promptStyle,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      }
    },
    pendingPromptStyleSession: { ...s.pendingPromptStyleSession, [sessionId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/prompt-style`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId, promptStyle })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) {
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    else if (body.record) {
      wisherStore.update((s) => ({
        ...s,
        sessions: { ...s.sessions, [sessionId]: body.record }
      }));
    }
    return true;
  } catch (error) {
    const reason = error?.message ?? "\u63D0\u793A\u8BCD\u98CE\u683C\u5207\u6362\u5931\u8D25";
    wisherStore.update((s) => {
      const restored = { ...s.sessions };
      if (prev) restored[sessionId] = prev;
      else delete restored[sessionId];
      return { ...s, sessions: restored, promptStyleError: reason };
    });
    return false;
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingPromptStyleSession };
      delete next[sessionId];
      return { ...s, pendingPromptStyleSession: next };
    });
  }
}
function getActiveWisherSessionForWorkspace(state, workspaceId) {
  if (!workspaceId) return void 0;
  const mapped = state.workspaceToSession[workspaceId];
  if (mapped && Object.hasOwn(state.sessions, mapped)) return mapped;
  for (const [sid, rec] of Object.entries(state.sessions)) {
    if (rec.workspaceId === workspaceId) return sid;
  }
  return void 0;
}
async function enableWorkspaceWisher(workspaceId) {
  if (!workspaceId) return void 0;
  wisherStore.update((s) => ({
    ...s,
    pendingWorkspaceToggle: { ...s.pendingWorkspaceToggle, [workspaceId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/ensure`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) {
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    if (body.sessionId) {
      navigateToSession(body.sessionId);
    }
    return body.sessionId;
  } catch (error) {
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[dsh-wisher] enableWorkspaceWisher failed:", error?.message ?? error);
    }
    return void 0;
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingWorkspaceToggle };
      delete next[workspaceId];
      return { ...s, pendingWorkspaceToggle: next };
    });
  }
}
function requestCloseWisherConfirm(workspaceId, sessionId) {
  if (!workspaceId) return;
  wisherStore.update((s) => ({
    ...s,
    pendingCloseConfirm: { workspaceId, sessionId },
    closeConfirmBusy: false,
    closeConfirmError: null
  }));
}
function cancelCloseWisherConfirm() {
  wisherStore.update((s) => {
    if (s.closeConfirmBusy) return s;
    return {
      ...s,
      pendingCloseConfirm: null,
      closeConfirmError: null
    };
  });
}
async function confirmCloseWorkspaceWisher() {
  const state = wisherStore.get();
  const pending = state.pendingCloseConfirm;
  if (!pending || state.closeConfirmBusy) return false;
  const currentDomSessionId = typeof document !== "undefined" ? document.querySelector("[data-conversation-session]")?.getAttribute("data-conversation-session") ?? "" : "";
  const siblings = state.siblingSessionsByWorkspace[pending.workspaceId] ?? [];
  wisherStore.update((s) => ({
    ...s,
    closeConfirmBusy: true,
    closeConfirmError: null,
    pendingWorkspaceToggle: { ...s.pendingWorkspaceToggle, [pending.workspaceId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/disable`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId: pending.workspaceId })
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.ok === false) {
      throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    wisherStore.update((s) => ({
      ...s,
      pendingCloseConfirm: null,
      closeConfirmBusy: false,
      closeConfirmError: null
    }));
    const deletedSet = new Set(body.deletedSessionIds ?? [pending.sessionId]);
    if (currentDomSessionId && deletedSet.has(currentDomSessionId)) {
      const nextSibling = siblings.find((item) => !deletedSet.has(item.sessionId));
      if (nextSibling) {
        navigateToSession(nextSibling.sessionId);
      }
    }
    return true;
  } catch (error) {
    wisherStore.update((s) => ({
      ...s,
      closeConfirmBusy: false,
      closeConfirmError: error?.message ?? "\u5173\u95ED Wisher \u5931\u8D25"
    }));
    return false;
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingWorkspaceToggle };
      delete next[pending.workspaceId];
      return { ...s, pendingWorkspaceToggle: next };
    });
  }
}
async function submitWishForm(sessionId, callId, answers) {
  wisherStore.update((s) => ({
    ...s,
    pendingFormsSubmit: { ...s.pendingFormsSubmit, [callId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/form/submit`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId, callId, answers })
    });
    const body = await res.json();
    if (!res.ok || !body.ok || !body.result) {
      return { ok: false, error: body.error ?? `\u63D0\u4EA4\u5931\u8D25 (HTTP ${res.status})` };
    }
    wisherStore.update((s) => ({
      ...s,
      submittedForms: { ...s.submittedForms, [callId]: body.result }
    }));
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    return { ok: true, result: body.result };
  } catch (error) {
    return { ok: false, error: error?.message ?? "\u7F51\u7EDC\u5F02\u5E38\uFF0C\u8868\u5355\u63D0\u4EA4\u5931\u8D25" };
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingFormsSubmit };
      delete next[callId];
      return { ...s, pendingFormsSubmit: next };
    });
  }
}
async function dispatchPromptPhase(payload) {
  const key = `${payload.cardId}:${payload.phaseId}`;
  wisherStore.update((s) => ({
    ...s,
    pendingDispatchKey: { ...s.pendingDispatchKey, [key]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/dispatch`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload)
    });
    const body = await res.json();
    if (!res.ok || !body.ok || !body.dispatchRecord) {
      return { ok: false, error: body.error ?? `\u6D3E\u53D1\u5931\u8D25 (HTTP ${res.status})` };
    }
    wisherStore.update((s) => {
      const existing = s.dispatches[key] ?? [];
      return {
        ...s,
        dispatches: {
          ...s.dispatches,
          [key]: [...existing, body.dispatchRecord]
        }
      };
    });
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    return { ok: true, dispatchRecord: body.dispatchRecord };
  } catch (error) {
    return { ok: false, error: error?.message ?? "\u6D3E\u53D1\u8BF7\u6C42\u5931\u8D25" };
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingDispatchKey };
      delete next[key];
      return { ...s, pendingDispatchKey: next };
    });
  }
}
async function triggerGeneratePrompts(sessionId) {
  if (!sessionId) return { ok: false, error: "\u65E0\u6548\u4F1A\u8BDD" };
  wisherStore.update((s) => ({
    ...s,
    pendingTriggerSession: { ...s.pendingTriggerSession, [sessionId]: true }
  }));
  try {
    const prefix = wisherStore.get().apiPrefix || DEFAULT_API_PREFIX;
    const res = await fetch(`${prefix}/trigger-prompts`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId })
    });
    const body = await res.json();
    if (!res.ok || !body.ok) {
      return { ok: false, error: body.error ?? `\u89E6\u53D1\u5931\u8D25 (HTTP ${res.status})` };
    }
    if (body.snapshot) applyServerSnapshot(body.snapshot);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message ?? "\u89E6\u53D1\u5931\u8D25" };
  } finally {
    wisherStore.update((s) => {
      const next = { ...s.pendingTriggerSession };
      delete next[sessionId];
      return { ...s, pendingTriggerSession: next };
    });
  }
}
function safeJsonParse(raw) {
  if (raw && typeof raw === "object") return raw;
  if (typeof raw !== "string" || raw.trim().length === 0) return void 0;
  try {
    return JSON.parse(raw);
  } catch {
    return void 0;
  }
}
function extractToolBlockArgs(props) {
  const block = props?.block;
  const direct = safeJsonParse(props?.input) ?? safeJsonParse(props?.arguments) ?? safeJsonParse(props?.args) ?? safeJsonParse(block?.call?.args) ?? safeJsonParse(block?.call?.arguments) ?? safeJsonParse(block?.args) ?? safeJsonParse(block?.arguments) ?? safeJsonParse(block?.call?.argsRaw) ?? safeJsonParse(block?.argsRaw) ?? safeJsonParse(props?.argsRaw);
  return direct;
}
function resolveActiveSessionId(props, state) {
  const nodeData = props?.node?.data ?? props?.data;
  const direct = typeof nodeData?.sessionId === "string" && nodeData.sessionId || typeof props?.sessionId === "string" && props.sessionId || "";
  if (direct) return direct;
  if (typeof document !== "undefined") {
    const el = document.querySelector("[data-conversation-session]");
    const domSid = el?.getAttribute("data-conversation-session");
    if (domSid) return domSid;
  }
  const cwd = typeof props?.cwd === "string" ? props.cwd.replace(/\//g, "\\").toLowerCase() : "";
  if (cwd) {
    const match = Object.values(state.sessions).find(
      (s) => (s.workspacePath || "").replace(/\//g, "\\").toLowerCase() === cwd
    );
    if (match) return match.sessionId;
  }
  return "";
}
function extractToolBlockOutput(props) {
  if (props?.result && typeof props.result === "object") {
    return props.result;
  }
  const block = props?.block;
  if (!block || !Array.isArray(block.content)) return void 0;
  for (const item of block.content) {
    if (item?.type === "text" && typeof item.text === "string") {
      const parsed = safeJsonParse(item.text);
      if (parsed !== void 0) return parsed;
    }
  }
  return void 0;
}

// src/client/components/CloseWisherConfirmDialog.tsx
function CloseWisherConfirmDialog() {
  const state = useWisherState();
  const pending = state.pendingCloseConfirm;
  React2.useEffect(() => {
    if (!pending) return;
    const onKeyDown = (ev) => {
      if (ev.key === "Escape" && !state.closeConfirmBusy) {
        cancelCloseWisherConfirm();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [pending, state.closeConfirmBusy]);
  if (!pending) return null;
  return /* @__PURE__ */ React2.createElement(
    "div",
    {
      className: "wisher-modal-backdrop",
      "data-wisher-close-confirm-backdrop": "true",
      onClick: (ev) => {
        if (ev.target === ev.currentTarget && !state.closeConfirmBusy) {
          cancelCloseWisherConfirm();
        }
      }
    },
    /* @__PURE__ */ React2.createElement(
      "div",
      {
        className: "wisher-modal-card",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": "wisher-close-confirm-title",
        "data-wisher-close-confirm-dialog": "true"
      },
      /* @__PURE__ */ React2.createElement("div", { className: "wisher-modal-header" }, /* @__PURE__ */ React2.createElement(
        "svg",
        {
          width: "18",
          height: "18",
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "#dc2626",
          strokeWidth: "2",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": "true"
        },
        /* @__PURE__ */ React2.createElement("path", { d: "M12 9v4" }),
        /* @__PURE__ */ React2.createElement("path", { d: "M12 17h.01" }),
        /* @__PURE__ */ React2.createElement("path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" })
      ), /* @__PURE__ */ React2.createElement("span", { id: "wisher-close-confirm-title", className: "wisher-modal-title" }, "\u5173\u95ED Wisher \u5E76\u5220\u9664\u5BF9\u8BDD\u8BB0\u5F55\uFF1F")),
      /* @__PURE__ */ React2.createElement("div", { className: "wisher-modal-body" }, /* @__PURE__ */ React2.createElement("p", { style: { margin: 0 } }, "\u5173\u95ED\u5F53\u524D\u5DE5\u4F5C\u533A\u7684 ", /* @__PURE__ */ React2.createElement("strong", null, "Wisher"), " \u540E\uFF0C\u5C06", /* @__PURE__ */ React2.createElement("strong", null, "\u6C38\u4E45\u5220\u9664"), "\u8BE5\u5DE5\u4F5C\u533A\u4E0B Wisher \u7684\u5386\u53F2\u5BF9\u8BDD\u8BB0\u5F55\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D\u3002"), /* @__PURE__ */ React2.createElement("p", { style: { margin: "8px 0 0", fontSize: "12px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, "\u63D0\u793A\uFF1A\u5DF2\u5199\u5165\u9879\u76EE\u76EE\u5F55\u4E2D\u7684 Markdown \u6587\u6863\uFF08\u5982 ", /* @__PURE__ */ React2.createElement("code", null, ".wisher/*.md"), "\uFF09\u4E0D\u4F1A\u88AB\u5220\u9664\u3002"), state.closeConfirmError ? /* @__PURE__ */ React2.createElement("div", { className: "wisher-modal-error", "data-wisher-close-confirm-error": "true" }, state.closeConfirmError) : null),
      /* @__PURE__ */ React2.createElement("div", { className: "wisher-modal-footer" }, /* @__PURE__ */ React2.createElement(
        "button",
        {
          type: "button",
          className: "wisher-btn",
          "data-wisher-close-cancel": "true",
          disabled: state.closeConfirmBusy,
          onClick: () => cancelCloseWisherConfirm()
        },
        "\u53D6\u6D88"
      ), /* @__PURE__ */ React2.createElement(
        "button",
        {
          type: "button",
          className: "wisher-btn wisher-btn-danger",
          "data-wisher-close-confirm": "true",
          disabled: state.closeConfirmBusy,
          onClick: () => {
            void confirmCloseWorkspaceWisher();
          }
        },
        state.closeConfirmBusy ? "\u6B63\u5728\u5220\u9664..." : "\u786E\u8BA4\u5173\u95ED\u5E76\u5220\u9664"
      ))
    )
  );
}

// src/client/components/MarkdownDocCard.tsx
var React5 = __toESM(require("react"), 1);

// src/shared/types.ts
var WISHER_PERMISSION_MODES = [
  {
    id: "read-only",
    label: "\u4EC5\u8BFB\u53D6",
    description: "\u5141\u8BB8\u53EA\u8BFB\u63A2\u67E5\u4E0E\u5DE5\u4F5C\u533A\u5185 .md \u6587\u6863\u5199/\u6539\uFF0C\u62E6\u622A\u4EE3\u7801\u4FEE\u6539\u4E0E\u547D\u4EE4\u6267\u884C"
  },
  {
    id: "workspace-write",
    label: "\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539",
    description: "\u5141\u8BB8\u5728\u5F53\u524D\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539\u6587\u4EF6\u4E0E\u8FD0\u884C\u547D\u4EE4\uFF08\u65B9\u4FBF\u6D4B\u8BD5\u6570\u636E\u4E0E\u9A8C\u8BC1\uFF09"
  }
];
var VALID_WISHER_PERMISSIONS = new Set(
  WISHER_PERMISSION_MODES.map((p) => p.id)
);
var WISHER_PROMPT_STYLES = [
  {
    id: "default",
    label: "\u9ED8\u8BA4",
    description: "\u4E0D\u6CE8\u5165\u989D\u5916\u7684\u63D0\u793A\u8BCD\u98CE\u683C\u7EA6\u675F"
  },
  {
    id: "concise",
    label: "\u7CBE\u7B80",
    description: "\u63D0\u793A\u6A21\u578B\u53EA\u8F93\u51FA\u5173\u952E\u963B\u65AD\u9879\u3001\u6A21\u578B\u53EF\u80FD\u72B9\u8C6B\u7684\u7EC6\u8282\u3001\u9879\u76EE\u6846\u67B6\u548C\u5B9E\u73B0\u76EE\u6807"
  }
];
var VALID_WISHER_PROMPT_STYLES = new Set(
  WISHER_PROMPT_STYLES.map((s) => s.id)
);
var WISHER_MODES = [
  {
    id: "chat",
    label: "\u804A\u5929\u6A21\u5F0F",
    shortLabel: "\u804A\u5929",
    autonomy: "\u4F4E\u8282\u594F\u5F15\u5BFC",
    description: "\u6162\u8282\u594F\u82CF\u683C\u62C9\u5E95\u5F0F\u5BF9\u8BDD\uFF0C\u6BCF\u6B21 1~2 \u4E2A\u95EE\u9898\uFF0C\u4E0D\u4E3B\u52A8\u7529\u5927\u8868\u5355"
  },
  {
    id: "beginner",
    label: "\u5165\u95E8\u6A21\u5F0F",
    shortLabel: "\u5165\u95E8",
    autonomy: "\u9AD8\u6280\u672F\u81EA\u4E3B\u6027",
    description: "\u7981\u7528\u6666\u6DA9\u672F\u8BED\uFF0C\u7528\u751F\u6D3B\u573A\u666F\u4E0E\u9884\u671F\u4F53\u9A8C\u5BF9\u9F50\uFF0C\u7531\u6A21\u578B\u627F\u62C5\u6280\u672F\u6808\u5951\u7EA6"
  },
  {
    id: "copilot",
    label: "\u526F\u9A7E\u6A21\u5F0F",
    shortLabel: "\u526F\u9A7E",
    autonomy: "\u4E2D\u7B49\u81EA\u4E3B\u6027",
    description: "\u5171\u521B\u5F0F\u5BF9\u9F50\u529F\u80FD\u8FB9\u754C\u3001\u6280\u672F\u9009\u578B\u4E0E\u6570\u636E\u7ED3\u6784\uFF0C\u8868\u5355\u9644\u7B80\u660E\u5229\u5F0A\u8BF4\u660E"
  },
  {
    id: "architect",
    label: "\u67B6\u6784\u5E08\u6A21\u5F0F",
    shortLabel: "\u67B6\u6784\u5E08",
    autonomy: "\u6781\u4F4E\u81EA\u4E3B\u6027",
    description: "\u9AD8\u5BC6\u5EA6\u5DE5\u7A0B\u5BF9\u9F50\u76EE\u5F55/\u63A5\u53E3 Schema/\u5E76\u53D1\u8FB9\u754C\u4E0E\u9A8C\u6536\u6807\u51C6\uFF0C\u4E25\u7981\u8D8A\u6743\u62CD\u677F"
  }
];
var VALID_WISHER_MODES = new Set(WISHER_MODES.map((m) => m.id));
var WISHER_CUSTOM_OPTION_VALUE = "__wisher_custom__";
var WISHER_CUSTOM_OPTION_LABEL = "\u81EA\u5B9A\u4E49\u586B\u5199\uFF08\u5176\u4ED6\uFF09";

// src/client/icons.tsx
var React3 = __toESM(require("react"), 1);
var baseSvgProps = (size, className) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.85,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
  className
});
function WisherSparkleIcon({ size = 15, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" }), /* @__PURE__ */ React3.createElement("path", { d: "M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" }));
}
function DocIcon({ size = 15, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5z" }), /* @__PURE__ */ React3.createElement("path", { d: "M14 3v5h5" }), /* @__PURE__ */ React3.createElement("path", { d: "M9 13h6" }), /* @__PURE__ */ React3.createElement("path", { d: "M9 17h4" }));
}
function CopyIcon({ size = 14, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("rect", { x: "9", y: "9", width: "11", height: "11", rx: "2" }), /* @__PURE__ */ React3.createElement("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" }));
}
function CheckIcon({ size = 14, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M20 6L9 17l-5-5" }));
}
function SendIcon({ size = 14, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M22 2L11 13" }), /* @__PURE__ */ React3.createElement("path", { d: "M22 2l-7 20-4-9-9-4 20-7z" }));
}
function PlusSessionIcon({ size = 14, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M21 12v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7" }), /* @__PURE__ */ React3.createElement("path", { d: "M16 5h6" }), /* @__PURE__ */ React3.createElement("path", { d: "M19 2v6" }));
}
function ChevronIcon({
  size = 14,
  direction = "down",
  className
}) {
  const rotate = direction === "up" ? "rotate(180deg)" : direction === "right" ? "rotate(-90deg)" : "none";
  return /* @__PURE__ */ React3.createElement(
    "svg",
    {
      ...baseSvgProps(size, className),
      style: { transform: rotate, transition: "transform 150ms ease" }
    },
    /* @__PURE__ */ React3.createElement("path", { d: "M6 9l6 6 6-6" })
  );
}
function CodeIcon({ size = 14, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M16 18l6-6-6-6" }), /* @__PURE__ */ React3.createElement("path", { d: "M8 6l-6 6 6 6" }));
}
function EyeIcon({ size = 14, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" }), /* @__PURE__ */ React3.createElement("circle", { cx: "12", cy: "12", r: "3" }));
}
function LockIcon({ size = 13, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("rect", { x: "4", y: "11", width: "16", height: "10", rx: "2" }), /* @__PURE__ */ React3.createElement("path", { d: "M8 11V7a4 4 0 0 1 8 0v4" }));
}
function EditIcon({ size = 13, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M12 20h9" }), /* @__PURE__ */ React3.createElement("path", { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" }));
}
function ExternalLinkIcon({ size = 13, className }) {
  return /* @__PURE__ */ React3.createElement("svg", { ...baseSvgProps(size, className) }, /* @__PURE__ */ React3.createElement("path", { d: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" }), /* @__PURE__ */ React3.createElement("path", { d: "M15 3h6v6" }), /* @__PURE__ */ React3.createElement("path", { d: "M10 14L21 3" }));
}

// src/client/markdown.tsx
var React4 = __toESM(require("react"), 1);
function renderInline(text, keyPrefix) {
  const nodes = [];
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let lastIdx = 0;
  let match;
  let idx = 0;
  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;
    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(React4.createElement("code", { key }, token.slice(1, -1)));
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(React4.createElement("strong", { key }, renderInline(token.slice(2, -2), `${key}-b`)));
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(React4.createElement("em", { key }, renderInline(token.slice(1, -1), `${key}-i`)));
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      nodes.push(React4.createElement("del", { key }, renderInline(token.slice(2, -2), `${key}-d`)));
    } else if (match[2] !== void 0 && match[3] !== void 0) {
      const href = match[3];
      const safeHref = /^(https?:|mailto:|#|\.|\/)/i.test(href) ? href : "#";
      nodes.push(
        React4.createElement(
          "a",
          {
            key,
            href: safeHref,
            target: safeHref.startsWith("http") ? "_blank" : void 0,
            rel: safeHref.startsWith("http") ? "noopener noreferrer" : void 0,
            style: { color: "#7c3aed", textDecoration: "underline" }
          },
          match[2]
        )
      );
    } else {
      nodes.push(token);
    }
    lastIdx = match.index + token.length;
  }
  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes;
}
function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}
function isTableSeparator(line) {
  const trimmed = line.trim();
  return /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed);
}
function MarkdownPreview({ content }) {
  const lines = String(content ?? "").replace(/\r\n/g, "\n").split("\n");
  const elements = [];
  let i = 0;
  let blockKey = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const fenceMatch = /^```([^\s`]*)\s*$/.exec(line.trim());
    if (fenceMatch) {
      const lang = fenceMatch[1] || "";
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      elements.push(
        /* @__PURE__ */ React4.createElement("pre", { key: `code-${blockKey++}`, "data-lang": lang || void 0 }, /* @__PURE__ */ React4.createElement("code", null, codeLines.join("\n")))
      );
      continue;
    }
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(line);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const tag = `h${level}`;
      elements.push(
        React4.createElement(tag, { key: `h-${blockKey++}` }, renderInline(headingMatch[2], `h-${blockKey}`))
      );
      i += 1;
      continue;
    }
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      elements.push(/* @__PURE__ */ React4.createElement("hr", { key: `hr-${blockKey++}`, style: { border: "none", borderTop: "1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))", margin: "10px 0" } }));
      i += 1;
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      const key2 = `tbl-${blockKey++}`;
      elements.push(
        /* @__PURE__ */ React4.createElement("div", { key: key2, className: "wisher-md-table-wrap" }, /* @__PURE__ */ React4.createElement("table", null, /* @__PURE__ */ React4.createElement("thead", null, /* @__PURE__ */ React4.createElement("tr", null, headers.map((h, ci) => /* @__PURE__ */ React4.createElement("th", { key: `${key2}-th-${ci}` }, renderInline(h, `${key2}-th-${ci}`))))), /* @__PURE__ */ React4.createElement("tbody", null, rows.map((row, ri) => /* @__PURE__ */ React4.createElement("tr", { key: `${key2}-tr-${ri}` }, headers.map((_, ci) => /* @__PURE__ */ React4.createElement("td", { key: `${key2}-td-${ri}-${ci}` }, renderInline(row[ci] ?? "", `${key2}-td-${ri}-${ci}`))))))))
      );
      continue;
    }
    if (line.trimStart().startsWith(">")) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trimStart().startsWith(">")) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      const key2 = `bq-${blockKey++}`;
      elements.push(
        /* @__PURE__ */ React4.createElement("blockquote", { key: key2 }, quoteLines.map((ql, qi) => /* @__PURE__ */ React4.createElement("p", { key: `${key2}-${qi}` }, renderInline(ql, `${key2}-${qi}`))))
      );
      continue;
    }
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i += 1;
      }
      const key2 = `ul-${blockKey++}`;
      elements.push(
        /* @__PURE__ */ React4.createElement("ul", { key: key2 }, items.map((item, idx) => {
          const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(item);
          if (taskMatch) {
            const checked = taskMatch[1].toLowerCase() === "x";
            return /* @__PURE__ */ React4.createElement("li", { key: `${key2}-${idx}`, style: { listStyle: "none", marginLeft: "-16px" } }, /* @__PURE__ */ React4.createElement("span", { style: { marginRight: "6px" } }, checked ? "\u2611" : "\u2610"), renderInline(taskMatch[2], `${key2}-${idx}`));
          }
          return /* @__PURE__ */ React4.createElement("li", { key: `${key2}-${idx}` }, renderInline(item, `${key2}-${idx}`));
        }))
      );
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i += 1;
      }
      const key2 = `ol-${blockKey++}`;
      elements.push(
        /* @__PURE__ */ React4.createElement("ol", { key: key2 }, items.map((item, idx) => /* @__PURE__ */ React4.createElement("li", { key: `${key2}-${idx}` }, renderInline(item, `${key2}-${idx}`))))
      );
      continue;
    }
    const paraLines = [];
    while (i < lines.length && lines[i].trim() !== "" && !/^```/.test(lines[i].trim()) && !/^(#{1,6})\s+/.test(lines[i]) && !lines[i].trimStart().startsWith(">") && !/^\s*[-*+]\s+/.test(lines[i]) && !/^\s*\d+\.\s+/.test(lines[i]) && !/^\s*([-*_])\1{2,}\s*$/.test(lines[i])) {
      paraLines.push(lines[i]);
      i += 1;
    }
    const key = `p-${blockKey++}`;
    elements.push(/* @__PURE__ */ React4.createElement("p", { key }, renderInline(paraLines.join(" "), key)));
  }
  return /* @__PURE__ */ React4.createElement("div", { className: "wisher-md-preview" }, elements);
}

// src/client/components/MarkdownDocCard.tsx
function MarkdownDocCard(props) {
  const data = props?.node?.data;
  const [expanded, setExpanded] = React5.useState(true);
  const [viewMode, setViewMode] = React5.useState("preview");
  const [copied, setCopied] = React5.useState(false);
  if (!data || typeof data.content !== "string") return null;
  const displayPath = data.relativePath || data.filePath;
  const isCreate = data.operation === "create";
  const handleCopy = async () => {
    try {
      await navigator?.clipboard?.writeText(data.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  };
  return /* @__PURE__ */ React5.createElement("div", { className: "wisher-card", "data-wisher-doc-card": "true", "data-wisher-doc-path": displayPath }, /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React5.createElement(DocIcon, { size: 15 }), /* @__PURE__ */ React5.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React5.createElement("div", { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } }, /* @__PURE__ */ React5.createElement(
    "code",
    {
      style: {
        fontSize: "12.5px",
        fontWeight: 600,
        padding: "1px 6px",
        borderRadius: "5px",
        background: "rgba(124, 58, 237, 0.10)",
        color: "#6d28d9"
      }
    },
    displayPath
  ), /* @__PURE__ */ React5.createElement("span", { className: `wisher-badge ${isCreate ? "wisher-badge-success" : "wisher-badge-accent"}` }, isCreate ? "\u65B0\u5EFA\u6587\u6863" : "\u5DF2\u66F4\u65B0"), /* @__PURE__ */ React5.createElement("span", { className: "wisher-badge wisher-badge-neutral" }, `${data.lineCount} \u884C \xB7 ${data.charCount} \u5B57\u7B26`)))), /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-actions" }, /* @__PURE__ */ React5.createElement(
    "button",
    {
      type: "button",
      "data-wisher-doc-toggle-view": "true",
      className: "wisher-btn",
      onClick: () => setViewMode((m) => m === "preview" ? "source" : "preview")
    },
    viewMode === "preview" ? /* @__PURE__ */ React5.createElement(CodeIcon, { size: 13 }) : /* @__PURE__ */ React5.createElement(EyeIcon, { size: 13 }),
    /* @__PURE__ */ React5.createElement("span", null, viewMode === "preview" ? "\u6E90\u7801" : "\u9884\u89C8")
  ), /* @__PURE__ */ React5.createElement(
    "button",
    {
      type: "button",
      "data-wisher-doc-copy": "true",
      className: "wisher-btn",
      onClick: () => {
        void handleCopy();
      }
    },
    copied ? /* @__PURE__ */ React5.createElement(CheckIcon, { size: 13 }) : /* @__PURE__ */ React5.createElement(CopyIcon, { size: 13 }),
    /* @__PURE__ */ React5.createElement("span", null, copied ? "\u5DF2\u590D\u5236" : "\u590D\u5236")
  ), /* @__PURE__ */ React5.createElement(
    "button",
    {
      type: "button",
      "data-wisher-doc-collapse": "true",
      className: "wisher-btn",
      onClick: () => setExpanded((v) => !v)
    },
    /* @__PURE__ */ React5.createElement(ChevronIcon, { size: 13, direction: expanded ? "up" : "down" }),
    /* @__PURE__ */ React5.createElement("span", null, expanded ? "\u6298\u53E0" : "\u5C55\u5F00")
  ))), expanded ? /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-body" }, viewMode === "preview" ? /* @__PURE__ */ React5.createElement(MarkdownPreview, { content: data.content }) : /* @__PURE__ */ React5.createElement(
    "pre",
    {
      "data-wisher-doc-source": "true",
      style: {
        margin: 0,
        padding: "10px 12px",
        borderRadius: "8px",
        overflowX: "auto",
        background: "var(--dsw-alias-bg-subtle, rgba(15, 23, 42, 0.05))",
        border: "1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16))",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        fontSize: "12px",
        lineHeight: 1.55,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word"
      }
    },
    data.content
  )) : null);
}
function WisherWelcomeCard(props) {
  const data = props?.node?.data;
  const state = useWisherState();
  const isLocked = useIsSessionModeLocked(props, state, data?.sessionId);
  React5.useEffect(() => {
    if (data?.sessionId) {
      markKnownWisherSession(data.sessionId, data.defaultMode);
      ensureStatusSynced();
    }
  }, [data?.sessionId, data?.defaultMode]);
  if (!data) return null;
  const rec = getSessionRecord(state, data.sessionId);
  const currentMode = rec?.mode ?? data.defaultMode ?? state.defaultMode;
  const isPending = Boolean(state.pendingModeSession[data.sessionId]);
  const permMode = rec?.permissionMode ?? state.defaultPermissionMode ?? "read-only";
  const permBadgeLabel = permMode === "workspace-write" ? "\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539" : "\u4EC5\u8BFB\u53D6";
  const permSubtitle = permMode === "workspace-write" ? "\u5F00\u5DE5\u524D\u5148\u60F3\u6E05\u695A \xB7 \u5F53\u524D\u5DF2\u5F00\u542F\u300C\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539\u300D\uFF0C\u53EF\u5728\u5DE5\u4F5C\u533A\u5185\u6D4B\u8BD5\u6570\u636E\u6216\u8FD0\u884C\u547D\u4EE4" : "\u5F00\u5DE5\u524D\u5148\u60F3\u6E05\u695A \xB7 \u5F53\u524D\u4E3A\u300C\u4EC5\u8BFB\u53D6\u300D\uFF0C\u4EC5\u653E\u884C\u53EA\u8BFB\u63A2\u67E5\u4E0E .md \u6587\u6863\u5199\u5165\uFF08\u53EF\u968F\u65F6\u5728\u9876\u90E8\u5207\u6362\u6743\u9650\uFF09";
  return /* @__PURE__ */ React5.createElement(
    "div",
    {
      className: "wisher-card",
      "data-wisher-welcome-card": "true",
      "data-wisher-welcome-locked": isLocked ? "true" : "false"
    },
    /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React5.createElement(WisherSparkleIcon, { size: 16 }), /* @__PURE__ */ React5.createElement("div", null, /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-title" }, "Wisher \u9879\u76EE\u89C4\u5212\u7A7A\u95F4\u5DF2\u5C31\u7EEA"), /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-subtitle" }, permSubtitle))), /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-actions" }, isLocked ? /* @__PURE__ */ React5.createElement("span", { className: "wisher-badge wisher-badge-neutral", "data-wisher-welcome-lock-badge": "true" }, /* @__PURE__ */ React5.createElement(LockIcon, { size: 11 }), /* @__PURE__ */ React5.createElement("span", null, "\u6A21\u5F0F\u5DF2\u9501\u5B9A")) : null, /* @__PURE__ */ React5.createElement(
      "span",
      {
        className: `wisher-badge ${permMode === "workspace-write" ? "wisher-badge-warn" : "wisher-badge-accent"}`
      },
      permBadgeLabel
    ))),
    /* @__PURE__ */ React5.createElement("div", { className: "wisher-card-body" }, /* @__PURE__ */ React5.createElement("div", { style: { fontSize: "12.5px", color: "var(--dsw-alias-label-secondary, #4b5563)" } }, isLocked ? "\u5BF9\u8BDD\u5DF2\u5F00\u59CB\uFF0C\u5F53\u524D\u6A21\u5F0F\u5DF2\u9501\u5B9A\u4E0D\u53EF\u4FEE\u6539\uFF1A" : "\u53D1\u9001\u9996\u6761\u5BF9\u8BDD\u524D\u53EF\u9009\u62E9\u6C9F\u901A\u6A21\u5F0F\uFF0C\u53D1\u9001\u540E\u6A21\u5F0F\u5C06\u9501\u5B9A\u4E0D\u53EF\u4FEE\u6539\uFF1A"), /* @__PURE__ */ React5.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "8px" } }, WISHER_MODES.map((m) => {
      const active = m.id === currentMode;
      const disabled = isLocked || isPending;
      return /* @__PURE__ */ React5.createElement(
        "button",
        {
          key: m.id,
          type: "button",
          "data-wisher-welcome-mode-btn": m.id,
          "data-active": active ? "true" : "false",
          disabled,
          onClick: () => {
            if (!disabled && !active) {
              void switchWisherMode(data.sessionId, m.id);
            }
          },
          style: {
            textAlign: "left",
            padding: "9px 11px",
            borderRadius: "9px",
            cursor: isLocked ? "not-allowed" : isPending ? "wait" : "pointer",
            opacity: isLocked && !active ? 0.52 : 1,
            fontFamily: "inherit",
            WebkitAppRegion: "no-drag",
            pointerEvents: "auto",
            border: active ? "1.5px solid #7c3aed" : "1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))",
            background: active ? "rgba(124, 58, 237, 0.08)" : "var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))",
            color: "var(--dsw-alias-label-primary, #111827)"
          }
        },
        /* @__PURE__ */ React5.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" } }, /* @__PURE__ */ React5.createElement("span", { style: { fontWeight: 600, fontSize: "12.5px" } }, active ? `${m.label}\uFF08\u5F53\u524D\uFF09` : m.label), /* @__PURE__ */ React5.createElement("span", { className: `wisher-badge ${active ? "wisher-badge-accent" : "wisher-badge-neutral"}` }, m.autonomy)),
        /* @__PURE__ */ React5.createElement("div", { style: { marginTop: "4px", fontSize: "11.5px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, m.description)
      );
    })), state.modeError ? /* @__PURE__ */ React5.createElement("div", { style: { fontSize: "12px", color: "#dc2626" } }, `\u6A21\u5F0F\u5207\u6362\u5931\u8D25\uFF1A${state.modeError}`) : null)
  );
}

// src/client/components/ModeSwitcher.tsx
var React6 = __toESM(require("react"), 1);
function WisherModeSwitcher(props) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === "string" ? props.sessionId : void 0;
  const isWisher = isWisherSession(state, sessionId);
  const isLocked = useIsSessionModeLocked(props, state, sessionId);
  React6.useEffect(() => {
    if (sessionId && !isWisher) {
      ensureStatusSynced();
    }
  }, [sessionId, isWisher]);
  if (!isWisher || !sessionId) return null;
  const rec = getSessionRecord(state, sessionId);
  const currentMode = rec?.mode ?? state.defaultMode;
  const modeMeta = WISHER_MODES.find((m) => m.id === currentMode) ?? WISHER_MODES[0];
  const currentPerm = rec?.permissionMode ?? state.defaultPermissionMode ?? "read-only";
  const permPending = Boolean(state.pendingPermissionSession[sessionId]);
  return /* @__PURE__ */ React6.createElement(
    "div",
    {
      className: "wisher-mode-switcher",
      "data-wisher-mode-switcher": "true",
      "data-wisher-current-mode": currentMode,
      "data-wisher-current-permission": currentPerm,
      "data-wisher-mode-locked": isLocked ? "true" : "false",
      "data-wisher-mode-display": "true"
    },
    /* @__PURE__ */ React6.createElement(
      "div",
      {
        className: "wisher-segmented wisher-perm-segmented",
        role: "group",
        "aria-label": "Wisher \u6743\u9650\u5207\u6362",
        "data-wisher-permission-switcher": "true"
      },
      WISHER_PERMISSION_MODES.map((perm) => {
        const active = perm.id === currentPerm;
        return /* @__PURE__ */ React6.createElement(
          "button",
          {
            key: perm.id,
            type: "button",
            "data-wisher-permission-btn": perm.id,
            "data-active": active ? "true" : "false",
            "aria-pressed": active,
            disabled: permPending,
            title: perm.description,
            className: `wisher-seg-btn wisher-perm-btn ${active ? `wisher-perm-active-${perm.id}` : ""}`,
            onClick: () => {
              if (!active && !permPending) {
                void switchWisherPermission(sessionId, perm.id);
              }
            }
          },
          perm.label
        );
      })
    ),
    /* @__PURE__ */ React6.createElement(
      "span",
      {
        "data-wisher-current-mode-pill": currentMode,
        title: isLocked ? `\u5F53\u524D Wisher \u6A21\u5F0F\uFF1A${modeMeta.label}\uFF08${modeMeta.autonomy}\uFF09\xB7 \u5BF9\u8BDD\u5DF2\u5F00\u59CB\uFF0C\u6A21\u5F0F\u5DF2\u9501\u5B9A\u4E0D\u53EF\u4FEE\u6539` : `\u5F53\u524D Wisher \u6A21\u5F0F\uFF1A${modeMeta.label}\uFF08${modeMeta.autonomy}\uFF09\xB7 \u53D1\u9001\u9996\u6761\u5BF9\u8BDD\u524D\u53EF\u5728\u6B22\u8FCE\u5361\u4E2D\u9009\u62E9`,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "5px",
          height: "24px",
          padding: "0 10px",
          borderRadius: "999px",
          fontSize: "12px",
          fontWeight: 600,
          lineHeight: "16px",
          whiteSpace: "nowrap",
          color: "#6d28d9",
          background: "rgba(124, 58, 237, 0.12)",
          border: "1px solid rgba(124, 58, 237, 0.34)"
        }
      },
      /* @__PURE__ */ React6.createElement(WisherSparkleIcon, { size: 12 }),
      /* @__PURE__ */ React6.createElement("span", null, modeMeta.label),
      isLocked ? /* @__PURE__ */ React6.createElement(LockIcon, { size: 11 }) : null
    )
  );
}

// src/client/components/PromptHandoffCard.tsx
var React7 = __toESM(require("react"), 1);
function PhaseCard({
  wisherSessionId,
  cardId,
  phase,
  dispatches,
  isPending,
  siblingSessions
}) {
  const [draft, setDraft] = React7.useState(phase.prompt);
  const [copied, setCopied] = React7.useState(false);
  const [menuOpen, setMenuOpen] = React7.useState(false);
  const [errorMsg, setErrorMsg] = React7.useState(null);
  const dropdownRef = React7.useRef(null);
  React7.useEffect(() => {
    setDraft(phase.prompt);
  }, [phase.prompt]);
  React7.useEffect(() => {
    if (!menuOpen || typeof window === "undefined") return void 0;
    const onDocClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);
  const isModified = draft !== phase.prompt;
  const handleCopy = async () => {
    try {
      await navigator?.clipboard?.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
    }
  };
  const handleDispatchNew = async () => {
    setErrorMsg(null);
    const res = await dispatchPromptPhase({
      wisherSessionId,
      cardId,
      phaseId: phase.id,
      phaseTitle: phase.title,
      mode: "new-session",
      promptText: draft
    });
    if (!res.ok) setErrorMsg(res.error);
  };
  const handleDispatchExisting = async (targetSessionId) => {
    setMenuOpen(false);
    setErrorMsg(null);
    const res = await dispatchPromptPhase({
      wisherSessionId,
      cardId,
      phaseId: phase.id,
      phaseTitle: phase.title,
      mode: "existing-session",
      targetSessionId,
      promptText: draft
    });
    if (!res.ok) setErrorMsg(res.error);
  };
  return /* @__PURE__ */ React7.createElement(
    "div",
    {
      "data-wisher-phase-card": phase.id,
      style: {
        padding: "12px",
        borderRadius: "10px",
        border: "1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22))",
        background: "var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))",
        display: "flex",
        flexDirection: "column",
        gap: "8px"
      }
    },
    /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" } }, /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" } }, /* @__PURE__ */ React7.createElement("span", { className: "wisher-badge wisher-badge-accent" }, `Phase ${phase.phaseNumber}`), /* @__PURE__ */ React7.createElement("span", { style: { fontWeight: 600, fontSize: "13.5px" } }, phase.title), isModified ? /* @__PURE__ */ React7.createElement("span", { className: "wisher-badge wisher-badge-warn" }, "\u5DF2\u5C31\u5730\u5FAE\u8C03") : null), phase.verifyCommand ? /* @__PURE__ */ React7.createElement(
      "code",
      {
        style: {
          fontSize: "11px",
          padding: "2px 6px",
          borderRadius: "5px",
          background: "rgba(16, 185, 129, 0.10)",
          color: "#059669"
        }
      },
      `\u9A8C\u6536: ${phase.verifyCommand}`
    ) : null),
    phase.goal ? /* @__PURE__ */ React7.createElement("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-secondary, #4b5563)" } }, `\u76EE\u6807\uFF1A${phase.goal}`) : null,
    /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } }, /* @__PURE__ */ React7.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11.5px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, /* @__PURE__ */ React7.createElement(EditIcon, { size: 12 }), /* @__PURE__ */ React7.createElement("span", null, "\u53D1\u9001\u524D\u53EF\u5C31\u5730\u5FAE\u8C03\u63D0\u793A\u8BCD")), isModified ? /* @__PURE__ */ React7.createElement(
      "button",
      {
        type: "button",
        className: "wisher-btn",
        style: { padding: "2px 7px", fontSize: "11px" },
        onClick: () => setDraft(phase.prompt)
      },
      "\u6062\u590D\u539F\u6587"
    ) : null),
    /* @__PURE__ */ React7.createElement(
      "textarea",
      {
        className: "wisher-textarea",
        "data-wisher-prompt-editor": phase.id,
        value: draft,
        onChange: (e) => setDraft(e.target.value),
        rows: 5
      }
    ),
    errorMsg ? /* @__PURE__ */ React7.createElement("div", { style: { fontSize: "12px", color: "#dc2626" } }, errorMsg) : null,
    /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" } }, /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" } }, /* @__PURE__ */ React7.createElement(
      "button",
      {
        type: "button",
        "data-wisher-copy-prompt": phase.id,
        className: "wisher-btn",
        onClick: () => void handleCopy()
      },
      copied ? /* @__PURE__ */ React7.createElement(CheckIcon, { size: 13 }) : /* @__PURE__ */ React7.createElement(CopyIcon, { size: 13 }),
      /* @__PURE__ */ React7.createElement("span", null, copied ? "\u5DF2\u590D\u5236" : "\u590D\u5236\u5230\u526A\u8D34\u677F")
    ), /* @__PURE__ */ React7.createElement(
      "button",
      {
        type: "button",
        "data-wisher-dispatch-new": phase.id,
        disabled: isPending || !draft.trim(),
        className: "wisher-btn wisher-btn-primary",
        onClick: () => void handleDispatchNew()
      },
      /* @__PURE__ */ React7.createElement(PlusSessionIcon, { size: 13 }),
      /* @__PURE__ */ React7.createElement("span", null, isPending ? "\u6D3E\u53D1\u4E2D..." : "\u65B0\u5EFA\u4F1A\u8BDD\u5E76\u53D1\u9001")
    ), /* @__PURE__ */ React7.createElement("div", { className: "wisher-dropdown-wrap", ref: dropdownRef }, /* @__PURE__ */ React7.createElement(
      "button",
      {
        type: "button",
        "data-wisher-dispatch-existing-btn": phase.id,
        disabled: isPending || !draft.trim(),
        className: "wisher-btn",
        onClick: () => setMenuOpen((o) => !o)
      },
      /* @__PURE__ */ React7.createElement(SendIcon, { size: 13 }),
      /* @__PURE__ */ React7.createElement("span", null, "\u53D1\u9001\u5230\u5DF2\u6709\u4F1A\u8BDD"),
      /* @__PURE__ */ React7.createElement(ChevronIcon, { size: 12, direction: menuOpen ? "up" : "down" })
    ), menuOpen ? /* @__PURE__ */ React7.createElement("div", { className: "wisher-dropdown-menu", role: "menu", "data-wisher-dropdown-menu": phase.id }, siblingSessions.length === 0 ? /* @__PURE__ */ React7.createElement("div", { style: { padding: "8px 10px", fontSize: "12px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, "\u5F53\u524D\u9879\u76EE\u6682\u65E0\u53EF\u6D3E\u53D1\u7684\u666E\u901A\u4F1A\u8BDD\uFF0C\u8BF7\u70B9\u51FB\u300C\u65B0\u5EFA\u4F1A\u8BDD\u5E76\u53D1\u9001\u300D\u3002") : siblingSessions.map((s) => /* @__PURE__ */ React7.createElement(
      "button",
      {
        key: s.sessionId,
        type: "button",
        role: "menuitem",
        "data-wisher-target-session": s.sessionId,
        className: "wisher-dropdown-item",
        onClick: () => void handleDispatchExisting(s.sessionId)
      },
      /* @__PURE__ */ React7.createElement("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, s.title),
      /* @__PURE__ */ React7.createElement("span", { className: "wisher-badge wisher-badge-neutral" }, s.running ? "\u8FD0\u884C\u4E2D" : s.blank ? "\u7A7A\u767D" : "\u5C31\u7EEA")
    ))) : null))),
    dispatches.length > 0 ? /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: "6px", paddingTop: "2px" } }, dispatches.map((rec) => /* @__PURE__ */ React7.createElement(
      "div",
      {
        key: rec.id,
        "data-wisher-dispatch-status": phase.id,
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "3px 8px",
          borderRadius: "999px",
          fontSize: "11.5px",
          background: "rgba(16, 185, 129, 0.11)",
          border: "1px solid rgba(16, 185, 129, 0.30)",
          color: "#059669"
        }
      },
      /* @__PURE__ */ React7.createElement(CheckIcon, { size: 12 }),
      /* @__PURE__ */ React7.createElement("span", null, `\u5DF2\u53D1\u9001\u81F3\u300C${rec.targetSessionTitle}\u300D`),
      /* @__PURE__ */ React7.createElement(
        "button",
        {
          type: "button",
          "data-wisher-jump-session": rec.targetSessionId,
          onClick: () => navigateToSession(rec.targetSessionId),
          style: {
            display: "inline-flex",
            alignItems: "center",
            gap: "3px",
            border: "none",
            background: "transparent",
            color: "#6d28d9",
            fontWeight: 600,
            fontSize: "11.5px",
            cursor: "pointer",
            padding: 0,
            fontFamily: "inherit"
          }
        },
        /* @__PURE__ */ React7.createElement("span", null, "\u8DF3\u8F6C"),
        /* @__PURE__ */ React7.createElement(ExternalLinkIcon, { size: 11 })
      )
    ))) : null
  );
}
function PromptHandoffCard(props) {
  const state = useWisherState();
  const nodeData = props?.node?.data ?? props?.data;
  const callId = String(nodeData?.callId ?? props?.callId ?? props?.block?.callId ?? "prompts-preview");
  const wisherSessionId = resolveActiveSessionId(props, state);
  React7.useEffect(() => {
    ensureStatusSynced(true);
  }, [callId]);
  const output = nodeData?.output ?? extractToolBlockOutput(props);
  const input = extractToolBlockArgs(props);
  const payload = output ?? (input ? { cardId: callId, assumptions: [], ...input } : void 0);
  if (!payload || !Array.isArray(payload.phases) || payload.phases.length === 0) {
    return /* @__PURE__ */ React7.createElement("div", { className: "wisher-card", "data-wisher-handoff-card": "preparing" }, /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React7.createElement(WisherSparkleIcon, { size: 15 }), /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-title" }, "\u6B63\u5728\u751F\u6210\u5206\u9636\u6BB5\u6267\u884C\u63D0\u793A\u8BCD..."))));
  }
  const cardId = payload.cardId || callId;
  const siblingSessions = getSiblingSessionsForWisher(state, wisherSessionId);
  return /* @__PURE__ */ React7.createElement("div", { className: "wisher-card", "data-wisher-handoff-card": "ready" }, /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React7.createElement(WisherSparkleIcon, { size: 16 }), /* @__PURE__ */ React7.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-title" }, "\u53EF\u6267\u884C\u5206\u9636\u6BB5\u5F00\u53D1\u63D0\u793A\u8BCD"), /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-subtitle" }, payload.summary))), /* @__PURE__ */ React7.createElement("span", { className: "wisher-badge wisher-badge-accent" }, `\u5171 ${payload.phases.length} \u4E2A\u9636\u6BB5`)), /* @__PURE__ */ React7.createElement("div", { className: "wisher-card-body" }, Array.isArray(payload.referencedDocs) && payload.referencedDocs.length > 0 ? /* @__PURE__ */ React7.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" } }, /* @__PURE__ */ React7.createElement("span", { style: { fontSize: "12px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, "\u5F15\u7528\u84DD\u56FE\u6587\u6863\uFF1A"), payload.referencedDocs.map((doc) => /* @__PURE__ */ React7.createElement(
    "code",
    {
      key: doc,
      style: {
        fontSize: "11.5px",
        padding: "2px 6px",
        borderRadius: "5px",
        background: "rgba(124, 58, 237, 0.10)",
        color: "#6d28d9"
      }
    },
    doc
  ))) : null, Array.isArray(payload.assumptions) && payload.assumptions.length > 0 ? /* @__PURE__ */ React7.createElement(
    "div",
    {
      style: {
        padding: "8px 10px",
        borderRadius: "8px",
        background: "rgba(245, 158, 11, 0.10)",
        border: "1px solid rgba(245, 158, 11, 0.30)",
        fontSize: "12px",
        color: "#92400e"
      }
    },
    /* @__PURE__ */ React7.createElement("div", { style: { fontWeight: 600, marginBottom: "4px" } }, "\u5DF2\u663E\u5F0F\u58F0\u660E\u7684\u5047\u8BBE\u6761\u4EF6\uFF1A"),
    /* @__PURE__ */ React7.createElement("ul", { style: { margin: 0, paddingLeft: "18px" } }, payload.assumptions.map((a, idx) => /* @__PURE__ */ React7.createElement("li", { key: idx }, a)))
  ) : null, payload.phases.map((phase) => {
    const key = `${cardId}:${phase.id}`;
    const dispatches = state.dispatches[key] ?? [];
    const isPending = Boolean(state.pendingDispatchKey[key]);
    return /* @__PURE__ */ React7.createElement(
      PhaseCard,
      {
        key: phase.id,
        wisherSessionId,
        cardId,
        phase,
        dispatches,
        isPending,
        siblingSessions
      }
    );
  })));
}

// src/client/components/SidebarBadges.tsx
var React8 = __toESM(require("react"), 1);
function WisherSidebarLeading(props) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === "string" ? props.sessionId : void 0;
  if (!isWisherSession(state, sessionId)) return null;
  return /* @__PURE__ */ React8.createElement(
    "span",
    {
      "data-wisher-sidebar-icon": "true",
      title: "Wisher \u4E13\u5C5E\u89C4\u5212\u4F1A\u8BDD\uFF08\u53EA\u5199 .md \u6587\u6863\uFF09",
      style: {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#7c3aed"
      }
    },
    /* @__PURE__ */ React8.createElement(WisherSparkleIcon, { size: 14 })
  );
}
function WisherSidebarTrailing(props) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === "string" ? props.sessionId : void 0;
  if (!isWisherSession(state, sessionId)) return null;
  const rec = getSessionRecord(state, sessionId);
  const perm = rec?.permissionMode ?? state.defaultPermissionMode ?? "read-only";
  const permText = perm === "workspace-write" ? "\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539" : "\u4EC5\u8BFB\u53D6";
  return /* @__PURE__ */ React8.createElement(
    "span",
    {
      "data-wisher-sidebar-badge": "true",
      title: `Wisher \u89C4\u5212\u4F1A\u8BDD \xB7 \u5F53\u524D\u6743\u9650\uFF1A${permText}`,
      className: `wisher-badge ${perm === "workspace-write" ? "wisher-badge-warn" : "wisher-badge-accent"}`,
      style: { padding: "1px 5px", fontSize: "10px", lineHeight: "13px" }
    },
    perm === "workspace-write" ? "\u53EF\u4FEE\u6539" : "\u4EC5\u89C4\u5212"
  );
}
function WisherSidebarHover(props) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === "string" ? props.sessionId : void 0;
  if (!isWisherSession(state, sessionId)) return null;
  const rec = getSessionRecord(state, sessionId);
  const modeMeta = WISHER_MODES.find((m) => m.id === (rec?.mode ?? state.defaultMode)) ?? WISHER_MODES[0];
  const perm = rec?.permissionMode ?? state.defaultPermissionMode ?? "read-only";
  const permText = perm === "workspace-write" ? "\u5DE5\u4F5C\u533A\u5185\u4FEE\u6539" : "\u4EC5\u8BFB\u53D6";
  return /* @__PURE__ */ React8.createElement(
    "div",
    {
      "data-wisher-sidebar-hover": "true",
      style: {
        display: "flex",
        alignItems: "center",
        gap: "5px",
        fontSize: "11.5px",
        lineHeight: "16px",
        color: "#7c3aed",
        marginTop: "2px"
      }
    },
    /* @__PURE__ */ React8.createElement(WisherSparkleIcon, { size: 12 }),
    /* @__PURE__ */ React8.createElement("span", null, `Wisher \xB7 ${modeMeta.label} \xB7 ${permText}`)
  );
}

// src/client/components/TriggerPromptButton.tsx
var React9 = __toESM(require("react"), 1);
function TriggerPromptButton(props) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === "string" ? props.sessionId : void 0;
  const [statusMsg, setStatusMsg] = React9.useState(null);
  if (!isWisherSession(state, sessionId) || !sessionId) return null;
  const rec = getSessionRecord(state, sessionId);
  const currentStyle = rec?.promptStyle ?? state.defaultPromptStyle ?? "default";
  const stylePending = Boolean(state.pendingPromptStyleSession[sessionId]);
  const pending = Boolean(state.pendingTriggerSession[sessionId]);
  const handleClick = async () => {
    setStatusMsg(null);
    const res = await triggerGeneratePrompts(sessionId);
    if (!res.ok) {
      setStatusMsg(res.error);
    } else {
      setStatusMsg("\u5DF2\u53D1\u8D77\u5BA1\u6821");
      setTimeout(() => setStatusMsg(null), 2200);
    }
  };
  return /* @__PURE__ */ React9.createElement("div", { style: { display: "inline-flex", alignItems: "center", gap: "6px" } }, statusMsg ? /* @__PURE__ */ React9.createElement("span", { style: { fontSize: "11px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, statusMsg) : null, /* @__PURE__ */ React9.createElement(
    "div",
    {
      className: "wisher-segmented wisher-style-segmented",
      role: "group",
      "aria-label": "\u751F\u6210\u63D0\u793A\u8BCD\u98CE\u683C",
      "data-wisher-prompt-style-switcher": "true",
      "data-wisher-current-prompt-style": currentStyle,
      title: "\u751F\u6210\u7684\u6267\u884C\u63D0\u793A\u8BCD\u98CE\u683C\uFF08\u53EF\u968F\u65F6\u5207\u6362\uFF09"
    },
    WISHER_PROMPT_STYLES.map((styleMeta) => {
      const active = styleMeta.id === currentStyle;
      return /* @__PURE__ */ React9.createElement(
        "button",
        {
          key: styleMeta.id,
          type: "button",
          "data-wisher-prompt-style-btn": styleMeta.id,
          "data-active": active ? "true" : "false",
          "aria-pressed": active,
          disabled: stylePending,
          title: `\u63D0\u793A\u8BCD\u98CE\u683C\u300C${styleMeta.label}\u300D\uFF1A${styleMeta.description}`,
          className: `wisher-seg-btn wisher-style-btn ${active ? "wisher-style-btn-active" : ""}`,
          onClick: () => {
            if (!active && !stylePending) {
              void switchWisherPromptStyle(sessionId, styleMeta.id);
            }
          }
        },
        styleMeta.label
      );
    })
  ), /* @__PURE__ */ React9.createElement(
    "button",
    {
      type: "button",
      "data-wisher-trigger-prompts": "true",
      disabled: pending,
      onClick: () => {
        void handleClick();
      },
      title: "\u663E\u5F0F\u8BF7\u6C42 Wisher \u5BA1\u6821\u9700\u6C42\u5B8C\u5907\u6027\u5E76\u751F\u6210\u5206\u9636\u6BB5\u6267\u884C\u63D0\u793A\u8BCD",
      className: "wisher-btn wisher-btn-primary",
      style: {
        height: "28px",
        padding: "0 10px",
        borderRadius: "999px",
        fontSize: "12px"
      }
    },
    /* @__PURE__ */ React9.createElement(SendIcon, { size: 12 }),
    /* @__PURE__ */ React9.createElement("span", null, pending ? "\u53D1\u8D77\u4E2D..." : "\u751F\u6210\u6267\u884C\u63D0\u793A\u8BCD")
  ));
}

// src/client/components/WishFormCard.tsx
var React10 = __toESM(require("react"), 1);
function LockedFormSummary({ output }) {
  return /* @__PURE__ */ React10.createElement("div", { className: "wisher-card", "data-wisher-form-card": "submitted" }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React10.createElement(WisherSparkleIcon, { size: 15 }), /* @__PURE__ */ React10.createElement("div", null, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-title" }, output.formTitle || "\u9700\u6C42\u6F84\u6E05\u8868\u5355"), /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-subtitle" }, "\u5DF2\u63D0\u4EA4\u51B3\u7B56\u6458\u8981\uFF08\u7CBE\u7B80\u56DE\u4F20\u6A21\u578B\uFF09"))), /* @__PURE__ */ React10.createElement("span", { className: "wisher-badge wisher-badge-success" }, /* @__PURE__ */ React10.createElement(LockIcon, { size: 11 }), /* @__PURE__ */ React10.createElement("span", null, "\u5DF2\u63D0\u4EA4 \xB7 \u53EA\u8BFB"))), /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-body" }, output.answers.length === 0 ? /* @__PURE__ */ React10.createElement("div", { style: { color: "var(--dsw-alias-label-secondary, #6b7280)", fontSize: "12px" } }, "\u65E0\u586B\u5199\u9879\u3002") : /* @__PURE__ */ React10.createElement("div", { style: { display: "flex", flexDirection: "column", gap: "8px" } }, output.answers.map((item, idx) => /* @__PURE__ */ React10.createElement(
    "div",
    {
      key: `${item.section}-${idx}`,
      style: {
        padding: "8px 10px",
        borderRadius: "8px",
        border: "1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16))",
        background: "var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))"
      }
    },
    /* @__PURE__ */ React10.createElement("div", { style: { fontSize: "11px", color: "#7c3aed", fontWeight: 600 } }, item.section),
    /* @__PURE__ */ React10.createElement("div", { style: { fontWeight: 500, marginTop: "2px" } }, item.question),
    /* @__PURE__ */ React10.createElement(
      "div",
      {
        style: {
          marginTop: "4px",
          fontSize: "12.5px",
          color: "var(--dsw-alias-label-primary, #111827)",
          fontWeight: 600
        }
      },
      Array.isArray(item.userAnswer) ? item.userAnswer.join("\u3001") : item.userAnswer
    )
  )))));
}
function QuestionBlock({
  question,
  answer,
  onChange
}) {
  const isRequired = question.required !== false;
  const selected = answer?.selectedValues ?? [];
  const customText = answer?.customText ?? "";
  const textVal = answer?.text ?? "";
  if (question.type === "text") {
    return /* @__PURE__ */ React10.createElement("div", { className: "wisher-question-block", "data-wisher-question": question.id }, /* @__PURE__ */ React10.createElement("div", { style: { fontWeight: 600 } }, question.prompt, isRequired ? /* @__PURE__ */ React10.createElement("span", { style: { color: "#dc2626", marginLeft: "4px" } }, "*") : null), question.multiline ? /* @__PURE__ */ React10.createElement(
      "textarea",
      {
        className: "wisher-textarea",
        value: textVal,
        placeholder: question.placeholder ?? "\u8BF7\u8F93\u5165\u4F60\u7684\u60F3\u6CD5\u6216\u8865\u5145\u7EA6\u675F...",
        onChange: (e) => onChange({ ...answer, text: e.target.value })
      }
    ) : /* @__PURE__ */ React10.createElement(
      "input",
      {
        type: "text",
        className: "wisher-input",
        value: textVal,
        placeholder: question.placeholder ?? "\u8BF7\u8F93\u5165\u4F60\u7684\u60F3\u6CD5...",
        onChange: (e) => onChange({ ...answer, text: e.target.value })
      }
    ));
  }
  const isMulti = question.type === "multi";
  const presetOptions = question.options ?? [];
  const customSelected = selected.includes(WISHER_CUSTOM_OPTION_VALUE);
  const toggleSingle = (value) => {
    onChange({
      ...answer,
      selectedValues: [value]
    });
  };
  const toggleMulti = (value) => {
    const exists = selected.includes(value);
    const nextValues = exists ? selected.filter((v) => v !== value) : [...selected, value];
    onChange({
      ...answer,
      selectedValues: nextValues
    });
  };
  return /* @__PURE__ */ React10.createElement("div", { className: "wisher-question-block", "data-wisher-question": question.id }, /* @__PURE__ */ React10.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" } }, /* @__PURE__ */ React10.createElement("div", { style: { fontWeight: 600 } }, question.prompt, isRequired ? /* @__PURE__ */ React10.createElement("span", { style: { color: "#dc2626", marginLeft: "4px" } }, "*") : null), /* @__PURE__ */ React10.createElement("span", { className: "wisher-badge wisher-badge-neutral" }, isMulti ? "\u591A\u9009" : "\u5355\u9009")), /* @__PURE__ */ React10.createElement("div", { style: { display: "flex", flexDirection: "column", gap: "6px" } }, presetOptions.map((opt, idx) => {
    const optValue = opt.value || opt.label || `opt-${idx + 1}`;
    const optLabel = opt.label || optValue;
    const isChecked = selected.includes(optValue);
    return /* @__PURE__ */ React10.createElement(
      "label",
      {
        key: `${optValue}-${idx}`,
        className: "wisher-option-row",
        "data-selected": isChecked ? "true" : "false",
        "data-wisher-option": optValue
      },
      /* @__PURE__ */ React10.createElement(
        "input",
        {
          type: isMulti ? "checkbox" : "radio",
          name: `wisher-q-${question.id}`,
          checked: isChecked,
          onChange: () => isMulti ? toggleMulti(optValue) : toggleSingle(optValue),
          style: { marginTop: "3px", accentColor: "#7c3aed", flexShrink: 0 }
        }
      ),
      /* @__PURE__ */ React10.createElement("div", { style: { minWidth: 0, flex: 1 } }, /* @__PURE__ */ React10.createElement("div", { style: { fontWeight: 500 } }, optLabel), opt.hint ? /* @__PURE__ */ React10.createElement("div", { style: { fontSize: "11.5px", color: "var(--dsw-alias-label-secondary, #6b7280)", marginTop: "2px" } }, opt.hint) : null)
    );
  }), /* @__PURE__ */ React10.createElement(
    "label",
    {
      className: "wisher-option-row",
      "data-selected": customSelected ? "true" : "false",
      "data-wisher-option": WISHER_CUSTOM_OPTION_VALUE
    },
    /* @__PURE__ */ React10.createElement(
      "input",
      {
        type: isMulti ? "checkbox" : "radio",
        name: `wisher-q-${question.id}`,
        checked: customSelected,
        onChange: () => isMulti ? toggleMulti(WISHER_CUSTOM_OPTION_VALUE) : toggleSingle(WISHER_CUSTOM_OPTION_VALUE),
        style: { marginTop: "3px", accentColor: "#7c3aed", flexShrink: 0 }
      }
    ),
    /* @__PURE__ */ React10.createElement("div", { style: { minWidth: 0, flex: 1 } }, /* @__PURE__ */ React10.createElement("div", { style: { fontWeight: 500 } }, WISHER_CUSTOM_OPTION_LABEL), /* @__PURE__ */ React10.createElement("div", { style: { fontSize: "11.5px", color: "var(--dsw-alias-label-secondary, #6b7280)", marginTop: "2px" } }, "\u9884\u8BBE\u9009\u9879\u4E0D\u7B26\u5408\u4F60\u7684\u8BBE\u60F3\uFF1F\u76F4\u63A5\u586B\u5199\u81EA\u5DF1\u7684\u65B9\u6848"), customSelected ? /* @__PURE__ */ React10.createElement(
      "input",
      {
        type: "text",
        className: "wisher-input",
        "data-wisher-custom-input": question.id,
        value: customText,
        placeholder: "\u8BF7\u8F93\u5165\u4F60\u7684\u81EA\u5B9A\u4E49\u65B9\u6848...",
        onClick: (e) => e.stopPropagation(),
        onChange: (e) => onChange({ ...answer, customText: e.target.value }),
        style: { marginTop: "6px" }
      }
    ) : null)
  )));
}
function WishFormCard(props) {
  const state = useWisherState();
  const nodeData = props?.node?.data ?? props?.data;
  const callId = String(nodeData?.callId ?? props?.callId ?? props?.block?.callId ?? "form-preview");
  const sessionId = resolveActiveSessionId(props, state) || state.pendingForms[callId]?.sessionId || "";
  const settledOutput = extractToolBlockOutput(props) ?? state.submittedForms[callId];
  const input = nodeData?.input ?? extractToolBlockArgs(props) ?? state.pendingForms[callId]?.input;
  React10.useEffect(() => {
    if (!settledOutput) {
      ensureStatusSynced(true);
    }
  }, [settledOutput]);
  const [answers, setAnswers] = React10.useState({});
  const [stepMode, setStepMode] = React10.useState("stepped");
  const [activeStep, setActiveStep] = React10.useState(0);
  const [collapsedSections, setCollapsedSections] = React10.useState({});
  const [errorMsg, setErrorMsg] = React10.useState(null);
  if (settledOutput) {
    return /* @__PURE__ */ React10.createElement(LockedFormSummary, { output: settledOutput });
  }
  if (!input || !Array.isArray(input.sections) || input.sections.length === 0) {
    return /* @__PURE__ */ React10.createElement("div", { className: "wisher-card", "data-wisher-form-card": "preparing" }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React10.createElement(WisherSparkleIcon, { size: 15 }), /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-title" }, "\u6B63\u5728\u51C6\u5907\u4EA4\u4E92\u5F0F\u9700\u6C42\u6F84\u6E05\u8868\u5355..."))));
  }
  const sections = input.sections;
  const hasMultipleSections = sections.length > 1;
  const isSubmitting = Boolean(state.pendingFormsSubmit[callId]);
  const validateAll = () => {
    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sec = sections[sIdx];
      for (const q of sec.questions ?? []) {
        if (q.required === false) continue;
        const raw = answers[q.id];
        if (q.type === "text") {
          if (!raw?.text?.trim()) {
            setActiveStep(sIdx);
            return `\u8BF7\u586B\u5199\u300C${sec.title}\u300D\u4E2D\u7684\u5FC5\u586B\u95EE\u9898\uFF1A${q.prompt}`;
          }
        } else {
          const vals = raw?.selectedValues ?? [];
          if (vals.length === 0) {
            setActiveStep(sIdx);
            return `\u8BF7\u9009\u62E9\u300C${sec.title}\u300D\u4E2D\u7684\u95EE\u9898\uFF1A${q.prompt}`;
          }
          if (vals.includes(WISHER_CUSTOM_OPTION_VALUE) && !raw?.customText?.trim()) {
            setActiveStep(sIdx);
            return `\u8BF7\u4E3A\u300C${q.prompt}\u300D\u586B\u5199\u81EA\u5B9A\u4E49\u5185\u5BB9\u3002`;
          }
        }
      }
    }
    return null;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);
    const localErr = validateAll();
    if (localErr) {
      setErrorMsg(localErr);
      return;
    }
    const res = await submitWishForm(sessionId, callId, answers);
    if (!res.ok) {
      setErrorMsg(res.error);
    }
  };
  return /* @__PURE__ */ React10.createElement("form", { className: "wisher-card", "data-wisher-form-card": "active", onSubmit: handleSubmit }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-header" }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-title-row" }, /* @__PURE__ */ React10.createElement(WisherSparkleIcon, { size: 15 }), /* @__PURE__ */ React10.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-title" }, input.title), input.description ? /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-subtitle" }, input.description) : null)), /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-actions" }, /* @__PURE__ */ React10.createElement("span", { className: "wisher-badge wisher-badge-accent" }, "\u8BF7\u9010\u9898\u81EA\u4E3B\u4F5C\u7B54\uFF08\u65E0\u9ED8\u8BA4\u9884\u9009\uFF09"), hasMultipleSections ? /* @__PURE__ */ React10.createElement(
    "button",
    {
      type: "button",
      className: "wisher-btn",
      onClick: () => setStepMode((m) => m === "stepped" ? "accordion" : "stepped")
    },
    stepMode === "stepped" ? "\u5207\u6362\u5206\u7EC4\u6298\u53E0\u89C6\u56FE" : "\u5207\u6362\u5206\u6B65\u9875\u7B7E"
  ) : null)), /* @__PURE__ */ React10.createElement("div", { className: "wisher-card-body" }, hasMultipleSections && stepMode === "stepped" ? /* @__PURE__ */ React10.createElement("div", { className: "wisher-step-tabs", role: "tablist" }, sections.map((sec, idx) => /* @__PURE__ */ React10.createElement(
    "button",
    {
      key: sec.id ?? `${sec.title}-${idx}`,
      type: "button",
      role: "tab",
      "aria-selected": activeStep === idx,
      "data-active": activeStep === idx ? "true" : "false",
      className: "wisher-step-tab",
      onClick: () => setActiveStep(idx)
    },
    `Step ${idx + 1} \xB7 ${sec.title}`
  ))) : null, sections.map((sec, sIdx) => {
    if (hasMultipleSections && stepMode === "stepped" && sIdx !== activeStep) {
      return null;
    }
    const isCollapsed = stepMode === "accordion" && Boolean(collapsedSections[sIdx]);
    return /* @__PURE__ */ React10.createElement("div", { key: sec.id ?? `${sec.title}-${sIdx}`, style: { display: "flex", flexDirection: "column", gap: "8px" } }, /* @__PURE__ */ React10.createElement(
      "div",
      {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          cursor: stepMode === "accordion" ? "pointer" : "default"
        },
        onClick: () => {
          if (stepMode === "accordion") {
            setCollapsedSections((prev) => ({ ...prev, [sIdx]: !prev[sIdx] }));
          }
        }
      },
      /* @__PURE__ */ React10.createElement("div", null, /* @__PURE__ */ React10.createElement("div", { style: { fontWeight: 600, fontSize: "13.5px", color: "#6d28d9" } }, sec.title), sec.description ? /* @__PURE__ */ React10.createElement("div", { style: { fontSize: "12px", color: "var(--dsw-alias-label-secondary, #6b7280)" } }, sec.description) : null),
      stepMode === "accordion" ? /* @__PURE__ */ React10.createElement(ChevronIcon, { size: 14, direction: isCollapsed ? "right" : "down" }) : null
    ), !isCollapsed ? (sec.questions ?? []).map((q) => /* @__PURE__ */ React10.createElement(
      QuestionBlock,
      {
        key: q.id,
        question: q,
        answer: answers[q.id],
        onChange: (next) => setAnswers((prev) => ({ ...prev, [q.id]: next }))
      }
    )) : null);
  }), errorMsg ? /* @__PURE__ */ React10.createElement(
    "div",
    {
      role: "alert",
      style: {
        padding: "7px 10px",
        borderRadius: "7px",
        fontSize: "12px",
        background: "rgba(220, 38, 38, 0.08)",
        border: "1px solid rgba(220, 38, 38, 0.3)",
        color: "#dc2626"
      }
    },
    errorMsg
  ) : null, /* @__PURE__ */ React10.createElement(
    "div",
    {
      style: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "8px",
        paddingTop: "4px"
      }
    },
    /* @__PURE__ */ React10.createElement("div", { style: { display: "flex", gap: "6px" } }, hasMultipleSections && stepMode === "stepped" && activeStep > 0 ? /* @__PURE__ */ React10.createElement(
      "button",
      {
        type: "button",
        className: "wisher-btn",
        onClick: () => setActiveStep((s) => Math.max(0, s - 1))
      },
      "\u4E0A\u4E00\u6B65"
    ) : null, hasMultipleSections && stepMode === "stepped" && activeStep < sections.length - 1 ? /* @__PURE__ */ React10.createElement(
      "button",
      {
        type: "button",
        className: "wisher-btn",
        onClick: () => setActiveStep((s) => Math.min(sections.length - 1, s + 1))
      },
      "\u4E0B\u4E00\u6B65"
    ) : null),
    /* @__PURE__ */ React10.createElement(
      "button",
      {
        type: "submit",
        "data-wisher-form-submit": "true",
        disabled: isSubmitting,
        className: "wisher-btn wisher-btn-primary"
      },
      /* @__PURE__ */ React10.createElement(CheckIcon, { size: 13 }),
      /* @__PURE__ */ React10.createElement("span", null, isSubmitting ? "\u63D0\u4EA4\u4E2D..." : "\u63D0\u4EA4\u6211\u7684\u51B3\u7B56")
    )
  )));
}

// src/client/styles.ts
var STYLE_ATTR = "data-plugin";
var STYLE_VALUE = "dsh-wisher";
var WISHER_CSS = `
.wisher-card,
.wisher-card * {
  box-sizing: border-box;
}

.wisher-card {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  margin: 6px 0;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.55;
  overflow: visible;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.04));
  border-top-left-radius: 12px;
  border-top-right-radius: 12px;
}

.wisher-card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 220px;
}

.wisher-card-title {
  font-weight: 600;
  font-size: 14px;
  color: var(--dsw-alias-label-primary, #111827);
  overflow-wrap: anywhere;
}

.wisher-card-subtitle {
  margin-top: 2px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  overflow-wrap: anywhere;
}

.wisher-card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.wisher-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  line-height: 15px;
  white-space: nowrap;
  flex-shrink: 0;
}

.wisher-badge-accent {
  color: #6d28d9;
  background: rgba(124, 58, 237, 0.12);
  border: 1px solid rgba(124, 58, 237, 0.30);
}

.wisher-badge-success {
  color: #059669;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.32);
}

.wisher-badge-warn {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.32);
}

.wisher-badge-neutral {
  color: var(--dsw-alias-label-secondary, #6b7280);
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));
}

.wisher-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.26));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #1f2937);
  transition: background-color 140ms ease, border-color 140ms ease, opacity 140ms ease;
}

.wisher-btn:hover:not(:disabled) {
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.09));
}

.wisher-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.wisher-btn-primary {
  border-color: rgba(124, 58, 237, 0.55);
  background: #7c3aed;
  color: #ffffff;
}

.wisher-btn-primary:hover:not(:disabled) {
  background: #6d28d9;
}

.wisher-mode-switcher {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  position: relative;
  z-index: 20;
}

.wisher-segmented {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.06));
  max-width: 100%;
  overflow-x: auto;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-segmented-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11.5px;
  font-weight: 500;
  font-family: inherit;
  white-space: nowrap;
  cursor: pointer;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  transition: background-color 140ms ease, color 140ms ease;
}

.wisher-segmented-btn[data-active="true"] {
  background: #7c3aed;
  color: #ffffff;
  font-weight: 600;
}

.wisher-segmented-btn:hover:not([data-active="true"]):not(:disabled) {
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(128, 128, 128, 0.12);
}

.wisher-card-body {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.wisher-step-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
}

.wisher-step-tab {
  padding: 4px 10px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.2));
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
}

.wisher-step-tab[data-active="true"] {
  border-color: rgba(124, 58, 237, 0.45);
  background: rgba(124, 58, 237, 0.10);
  color: #6d28d9;
  font-weight: 600;
}

.wisher-question-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.03));
}

.wisher-option-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.wisher-option-row[data-selected="true"] {
  border-color: rgba(124, 58, 237, 0.52);
  background: rgba(124, 58, 237, 0.06);
}

.wisher-input,
.wisher-textarea {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  font-size: 12.5px;
  line-height: 1.5;
}

.wisher-textarea {
  resize: vertical;
  min-height: 84px;
}

.wisher-input:focus,
.wisher-textarea:focus {
  outline: none;
  border-color: #7c3aed;
}

.wisher-md-preview {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  font-size: 13px;
  line-height: 1.65;
}

.wisher-md-preview h1,
.wisher-md-preview h2,
.wisher-md-preview h3,
.wisher-md-preview h4 {
  margin: 12px 0 6px 0;
  font-weight: 600;
  line-height: 1.35;
}

.wisher-md-preview h1:first-child,
.wisher-md-preview h2:first-child,
.wisher-md-preview h3:first-child,
.wisher-md-preview p:first-child {
  margin-top: 0;
}

.wisher-md-preview h1 { font-size: 17px; }
.wisher-md-preview h2 { font-size: 15px; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16)); padding-bottom: 4px; }
.wisher-md-preview h3 { font-size: 13.5px; }

.wisher-md-preview p { margin: 6px 0; }
.wisher-md-preview ul,
.wisher-md-preview ol { margin: 6px 0; padding-left: 20px; }
.wisher-md-preview li { margin: 3px 0; }

.wisher-md-preview pre {
  margin: 8px 0;
  padding: 10px 12px;
  border-radius: 8px;
  overflow-x: auto;
  background: var(--dsw-alias-bg-subtle, rgba(15, 23, 42, 0.06));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}

.wisher-md-preview code {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.12));
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.wisher-md-preview pre code {
  padding: 0;
  background: transparent;
}

.wisher-md-preview blockquote {
  margin: 8px 0;
  padding: 4px 10px;
  border-left: 3px solid #7c3aed;
  color: var(--dsw-alias-label-secondary, #4b5563);
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.04));
}

.wisher-md-table-wrap {
  width: 100%;
  overflow-x: auto;
  margin: 8px 0;
}

.wisher-md-preview table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.wisher-md-preview th,
.wisher-md-preview td {
  padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));
  text-align: left;
}

.wisher-md-preview th {
  font-weight: 600;
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.07));
}

.wisher-dropdown-wrap {
  position: relative;
  display: inline-flex;
}

.wisher-dropdown-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 9999;
  min-width: 240px;
  max-width: 320px;
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wisher-dropdown-item {
  width: 100%;
  text-align: left;
  padding: 7px 9px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wisher-dropdown-item:hover:not(:disabled) {
  background: rgba(124, 58, 237, 0.10);
}

/* Segmented controls for permission mode & prompt style */
.wisher-perm-segmented,
.wisher-style-segmented {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.06));
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  padding: 0 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  cursor: pointer;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  transition: background-color 120ms ease, color 120ms ease;
}

.wisher-seg-btn:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(128, 128, 128, 0.12);
}

.wisher-seg-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.wisher-perm-active-read-only {
  background: rgba(124, 58, 237, 0.16);
  color: #6d28d9;
  font-weight: 600;
}

.wisher-perm-active-workspace-write {
  background: rgba(245, 158, 11, 0.20);
  color: #b45309;
  font-weight: 600;
}

.wisher-style-btn-active {
  background: var(--dsw-alias-bg-elevated, #ffffff);
  color: #6d28d9;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

/* Close Wisher two-step confirmation dialog */
.wisher-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 12000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-modal-card {
  width: 100%;
  max-width: 420px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.24);
  overflow: hidden;
  font-family: inherit;
}

.wisher-modal-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 18px 10px;
}

.wisher-modal-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #111827);
}

.wisher-modal-body {
  padding: 4px 18px 16px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--dsw-alias-label-primary, #1f2937);
}

.wisher-modal-error {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.10);
  border: 1px solid rgba(239, 68, 68, 0.30);
  color: #dc2626;
  font-size: 12px;
}

.wisher-modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.04));
}

.wisher-btn-danger {
  border-color: rgba(220, 38, 38, 0.55);
  background: #dc2626;
  color: #ffffff;
}

.wisher-btn-danger:hover:not(:disabled) {
  background: #b91c1c;
}

/* Hide archive button strictly on Wisher session rows in the sidebar */
[class*="sessionRow"]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="\u5F52\u6863"],
[class*="sessionRow"]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="Archive" i],
[class*="sessionRow"]:has([data-wisher-sidebar-icon="true"]) button[aria-label*="\u5F52\u6863"],
[class*="sessionRow"]:has([data-wisher-sidebar-icon="true"]) button[aria-label*="Archive" i],
[data-row-key]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="\u5F52\u6863"],
[data-row-key]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="Archive" i] {
  display: none !important;
}
`;
function installWisherStyles(ctx) {
  if (typeof document === "undefined" || !document.head) return;
  const existing = document.head.querySelector(`style[${STYLE_ATTR}="${STYLE_VALUE}"]`);
  if (existing) existing.remove();
  const styleEl = document.createElement("style");
  styleEl.setAttribute(STYLE_ATTR, STYLE_VALUE);
  styleEl.textContent = WISHER_CSS;
  document.head.appendChild(styleEl);
  ctx.effect?.(() => () => {
    styleEl.remove();
  });
}

// src/client/index.tsx
var DOC_NODE_KIND = "wisher-doc-card";
var WELCOME_NODE_KIND = "wisher-welcome";
var FORM_NODE_KIND = "wisher-form-card";
var HANDOFF_NODE_KIND = "wisher-handoff-card";
function registerPluginChatEvent(uiConversation, eventType, kind, anchorOffset) {
  if (!uiConversation?.events || typeof uiConversation.events.register !== "function") {
    return () => {
    };
  }
  return uiConversation.events.register({
    kind,
    target: "chat",
    match: {
      [eventType]: (event) => {
        const seq = event?.data?.seq ?? event?.seq;
        return { id: `${kind}-${String(seq)}`, role: "start" };
      }
    },
    start: (_context, match) => {
      const ev = match.event;
      return {
        seq: typeof ev?.seq === "number" ? ev.seq : 0,
        ...ev?.data ?? {}
      };
    },
    update: (context) => context.state,
    publication: () => "immediate",
    buildViewNode: (context) => {
      const s = context.state;
      if (!s) return null;
      const location = context.start?.location ?? context.matches?.[0]?.location ?? { kind: "unresolved" };
      return {
        key: context.key,
        kind,
        id: context.id,
        target: "chat",
        anchorSeq: (typeof s.seq === "number" ? s.seq : 0) + anchorOffset,
        location,
        visibility: "visible",
        groupTree: "turn",
        data: s
      };
    }
  });
}
function safeInjectSlot(slots, slotName, registerFn) {
  if (!slots || typeof slots.inject !== "function" || typeof slots.register !== "function") return;
  slots.inject(slotName, registerFn);
}
var inject = ["slots", "uiConversation"];
function apply(ctx) {
  const slots = ctx.get ? ctx.get("slots") : ctx.slots;
  const uiConversation = ctx.get ? ctx.get("uiConversation") : ctx.uiConversation;
  const syncUiWorkspace = () => {
    const ws = ctx.get ? ctx.get("uiWorkspace") : ctx.uiWorkspace;
    if (ws) setUiWorkspaceRef(ws);
  };
  syncUiWorkspace();
  installWisherStyles(ctx);
  const disposeDocEvent = registerPluginChatEvent(
    uiConversation,
    DOC_CARD_EVENT_TYPE,
    DOC_NODE_KIND,
    0.03
  );
  const disposeWelcomeEvent = registerPluginChatEvent(
    uiConversation,
    WELCOME_EVENT_TYPE,
    WELCOME_NODE_KIND,
    0.01
  );
  const disposeFormEvent = registerPluginChatEvent(
    uiConversation,
    FORM_CARD_EVENT_TYPE,
    FORM_NODE_KIND,
    0.04
  );
  const disposeHandoffEvent = registerPluginChatEvent(
    uiConversation,
    HANDOFF_CARD_EVENT_TYPE,
    HANDOFF_NODE_KIND,
    0.05
  );
  ctx.effect?.(() => () => {
    disposeDocEvent?.();
    disposeWelcomeEvent?.();
    disposeFormEvent?.();
    disposeHandoffEvent?.();
  });
  safeInjectSlot(
    slots,
    "conversation.chat.node",
    () => slots.register({ name: "conversation.chat.node", key: DOC_NODE_KIND }, MarkdownDocCard)
  );
  safeInjectSlot(
    slots,
    "conversation.chat.node",
    () => slots.register({ name: "conversation.chat.node", key: WELCOME_NODE_KIND }, WisherWelcomeCard)
  );
  safeInjectSlot(
    slots,
    "conversation.chat.node",
    () => slots.register({ name: "conversation.chat.node", key: FORM_NODE_KIND }, WishFormCard)
  );
  safeInjectSlot(
    slots,
    "conversation.chat.node",
    () => slots.register({ name: "conversation.chat.node", key: HANDOFF_NODE_KIND }, PromptHandoffCard)
  );
  safeInjectSlot(
    slots,
    "tool.call.toolview",
    () => slots.register({ name: "tool.call.toolview", key: "present_wish_form" }, WishFormCard)
  );
  safeInjectSlot(
    slots,
    "tool.call.toolview",
    () => slots.register({ name: "tool.call.toolview", key: "emit_execution_prompts" }, PromptHandoffCard)
  );
  safeInjectSlot(
    slots,
    "conversation.session.header.utilities",
    () => slots.register(
      { name: "conversation.session.header.utilities", id: "wisher-mode-switcher", order: 15 },
      WisherModeSwitcher
    )
  );
  safeInjectSlot(
    slots,
    "conversation.input.right",
    () => slots.register(
      { name: "conversation.input.right", id: "wisher-trigger-prompts", order: 20 },
      TriggerPromptButton
    )
  );
  safeInjectSlot(
    slots,
    "sidebar.session.row.leading",
    () => slots.register(
      { name: "sidebar.session.row.leading", id: "wisher-sidebar-leading", order: 5 },
      WisherSidebarLeading
    )
  );
  safeInjectSlot(
    slots,
    "sidebar.session.row.trailing",
    () => slots.register(
      { name: "sidebar.session.row.trailing", id: "wisher-sidebar-trailing", order: 5 },
      WisherSidebarTrailing
    )
  );
  safeInjectSlot(
    slots,
    "sidebar.session.row.hover",
    () => slots.register(
      { name: "sidebar.session.row.hover", id: "wisher-sidebar-hover", order: 5 },
      WisherSidebarHover
    )
  );
  safeInjectSlot(
    slots,
    "shell.overlay",
    () => slots.register(
      { name: "shell.overlay", id: "wisher-close-confirm" },
      CloseWisherConfirmDialog
    )
  );
  const registerWorkspaceMenu = (contextMenus) => {
    if (!contextMenus || typeof contextMenus.register !== "function") return () => {
    };
    return contextMenus.register({
      id: "wisher.workspace.toggle",
      target: "workspace",
      order: 260,
      resolve: ({ workspaceId }) => {
        if (!workspaceId) return [];
        const st = wisherStore.get();
        if (!st.enabled) return [];
        const activeSid = getActiveWisherSessionForWorkspace(st, workspaceId);
        const busy = Boolean(st.pendingWorkspaceToggle[workspaceId]);
        if (activeSid) {
          return [
            {
              id: "wisher.disable",
              label: "\u5173\u95ED Wisher",
              disabled: busy,
              run: () => {
                requestCloseWisherConfirm(workspaceId, activeSid);
              }
            }
          ];
        }
        return [
          {
            id: "wisher.enable",
            label: "\u5F00\u542F Wisher",
            disabled: busy,
            run: () => {
              void enableWorkspaceWisher(workspaceId);
            }
          }
        ];
      }
    });
  };
  const immediateMenus = ctx.get ? ctx.get("contextMenus") : ctx.contextMenus;
  if (immediateMenus) {
    const disposeMenu = registerWorkspaceMenu(immediateMenus);
    ctx.effect?.(() => () => {
      disposeMenu?.();
    });
  } else if (typeof ctx.inject === "function") {
    try {
      ctx.inject(["contextMenus"], (menuCtx) => {
        const menus = menuCtx.get ? menuCtx.get("contextMenus") : menuCtx.contextMenus;
        const disposeMenu = registerWorkspaceMenu(menus);
        menuCtx.effect?.(() => () => {
          disposeMenu?.();
        });
      });
    } catch {
    }
  }
  const onFocus = () => {
    syncUiWorkspace();
    void refreshWisherStatus();
  };
  const onVisibilityChange = () => {
    if (typeof document !== "undefined" && document.visibilityState === "visible") {
      syncUiWorkspace();
      void refreshWisherStatus();
    }
  };
  const retryTimers = [];
  if (typeof window !== "undefined") {
    if (typeof window.addEventListener === "function") {
      window.addEventListener("focus", onFocus);
    }
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    for (const delay of [1e3, 3e3]) {
      retryTimers.push(
        setTimeout(() => {
          if (Object.keys(wisherStore.get().sessions).length === 0) {
            void refreshWisherStatus();
          }
        }, delay)
      );
    }
    ctx.effect?.(() => () => {
      if (typeof window.removeEventListener === "function") {
        window.removeEventListener("focus", onFocus);
      }
      if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      for (const timer of retryTimers) clearTimeout(timer);
    });
  }
  void refreshWisherStatus();
}


    return module.exports;
  },
});
