import * as React from 'react';
import { CheckIcon, ChevronIcon, CopyIcon, EditIcon, ExternalLinkIcon, PlusSessionIcon, SendIcon, WisherSparkleIcon, } from '../icons.js';
import { dispatchPromptPhase, ensureStatusSynced, extractToolBlockArgs, extractToolBlockOutput, getSiblingSessionsForWisher, navigateToSession, resolveActiveSessionId, useWisherState, } from '../store.js';
function PhaseCard({ wisherSessionId, cardId, phase, dispatches, isPending, siblingSessions, }) {
    const [draft, setDraft] = React.useState(phase.prompt);
    const [copied, setCopied] = React.useState(false);
    const [menuOpen, setMenuOpen] = React.useState(false);
    const [errorMsg, setErrorMsg] = React.useState(null);
    const dropdownRef = React.useRef(null);
    React.useEffect(() => {
        setDraft(phase.prompt);
    }, [phase.prompt]);
    React.useEffect(() => {
        if (!menuOpen || typeof window === 'undefined')
            return undefined;
        const onDocClick = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setMenuOpen(false);
            }
        };
        const onKeyDown = (event) => {
            if (event.key === 'Escape')
                setMenuOpen(false);
        };
        document.addEventListener('mousedown', onDocClick);
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onDocClick);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [menuOpen]);
    const isModified = draft !== phase.prompt;
    const handleCopy = async () => {
        try {
            await navigator?.clipboard?.writeText(draft);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        }
        catch {
            // ignore clipboard errors
        }
    };
    const handleDispatchNew = async () => {
        setErrorMsg(null);
        const res = await dispatchPromptPhase({
            wisherSessionId,
            cardId,
            phaseId: phase.id,
            phaseTitle: phase.title,
            mode: 'new-session',
            promptText: draft,
        });
        if (!res.ok)
            setErrorMsg(res.error);
    };
    const handleDispatchExisting = async (targetSessionId) => {
        setMenuOpen(false);
        setErrorMsg(null);
        const res = await dispatchPromptPhase({
            wisherSessionId,
            cardId,
            phaseId: phase.id,
            phaseTitle: phase.title,
            mode: 'existing-session',
            targetSessionId,
            promptText: draft,
        });
        if (!res.ok)
            setErrorMsg(res.error);
    };
    return (React.createElement("div", { "data-wisher-phase-card": phase.id, style: {
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22))',
            background: 'var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
        } },
        React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
            React.createElement("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                React.createElement("span", { className: "wisher-badge wisher-badge-accent" }, `Phase ${phase.phaseNumber}`),
                React.createElement("span", { style: { fontWeight: 600, fontSize: '13.5px' } }, phase.title),
                isModified ? React.createElement("span", { className: "wisher-badge wisher-badge-warn" }, "\u5DF2\u5C31\u5730\u5FAE\u8C03") : null),
            phase.verifyCommand ? (React.createElement("code", { style: {
                    fontSize: '11px',
                    padding: '2px 6px',
                    borderRadius: '5px',
                    background: 'rgba(16, 185, 129, 0.10)',
                    color: '#059669',
                } }, `验收: ${phase.verifyCommand}`)) : null),
        phase.goal ? (React.createElement("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #4b5563)' } }, `目标：${phase.goal}`)) : null,
        React.createElement("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
            React.createElement("span", { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } },
                React.createElement(EditIcon, { size: 12 }),
                React.createElement("span", null, "\u53D1\u9001\u524D\u53EF\u5C31\u5730\u5FAE\u8C03\u63D0\u793A\u8BCD")),
            isModified ? (React.createElement("button", { type: "button", className: "wisher-btn", style: { padding: '2px 7px', fontSize: '11px' }, onClick: () => setDraft(phase.prompt) }, "\u6062\u590D\u539F\u6587")) : null),
        React.createElement("textarea", { className: "wisher-textarea", "data-wisher-prompt-editor": phase.id, value: draft, onChange: (e) => setDraft(e.target.value), rows: 5 }),
        errorMsg ? (React.createElement("div", { style: { fontSize: '12px', color: '#dc2626' } }, errorMsg)) : null,
        React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
            React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' } },
                React.createElement("button", { type: "button", "data-wisher-copy-prompt": phase.id, className: "wisher-btn", onClick: () => void handleCopy() },
                    copied ? React.createElement(CheckIcon, { size: 13 }) : React.createElement(CopyIcon, { size: 13 }),
                    React.createElement("span", null, copied ? '已复制' : '复制到剪贴板')),
                React.createElement("button", { type: "button", "data-wisher-dispatch-new": phase.id, disabled: isPending || !draft.trim(), className: "wisher-btn wisher-btn-primary", onClick: () => void handleDispatchNew() },
                    React.createElement(PlusSessionIcon, { size: 13 }),
                    React.createElement("span", null, isPending ? '派发中...' : '新建会话并发送')),
                React.createElement("div", { className: "wisher-dropdown-wrap", ref: dropdownRef },
                    React.createElement("button", { type: "button", "data-wisher-dispatch-existing-btn": phase.id, disabled: isPending || !draft.trim(), className: "wisher-btn", onClick: () => setMenuOpen((o) => !o) },
                        React.createElement(SendIcon, { size: 13 }),
                        React.createElement("span", null, "\u53D1\u9001\u5230\u5DF2\u6709\u4F1A\u8BDD"),
                        React.createElement(ChevronIcon, { size: 12, direction: menuOpen ? 'up' : 'down' })),
                    menuOpen ? (React.createElement("div", { className: "wisher-dropdown-menu", role: "menu", "data-wisher-dropdown-menu": phase.id }, siblingSessions.length === 0 ? (React.createElement("div", { style: { padding: '8px 10px', fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, "\u5F53\u524D\u9879\u76EE\u6682\u65E0\u53EF\u6D3E\u53D1\u7684\u666E\u901A\u4F1A\u8BDD\uFF0C\u8BF7\u70B9\u51FB\u300C\u65B0\u5EFA\u4F1A\u8BDD\u5E76\u53D1\u9001\u300D\u3002")) : (siblingSessions.map((s) => (React.createElement("button", { key: s.sessionId, type: "button", role: "menuitem", "data-wisher-target-session": s.sessionId, className: "wisher-dropdown-item", onClick: () => void handleDispatchExisting(s.sessionId) },
                        React.createElement("span", { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, s.title),
                        React.createElement("span", { className: "wisher-badge wisher-badge-neutral" }, s.running ? '运行中' : (s.blank ? '空白' : '就绪')))))))) : null))),
        dispatches.length > 0 ? (React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '2px' } }, dispatches.map((rec) => (React.createElement("div", { key: rec.id, "data-wisher-dispatch-status": phase.id, style: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 8px',
                borderRadius: '999px',
                fontSize: '11.5px',
                background: 'rgba(16, 185, 129, 0.11)',
                border: '1px solid rgba(16, 185, 129, 0.30)',
                color: '#059669',
            } },
            React.createElement(CheckIcon, { size: 12 }),
            React.createElement("span", null, `已发送至「${rec.targetSessionTitle}」`),
            React.createElement("button", { type: "button", "data-wisher-jump-session": rec.targetSessionId, onClick: () => navigateToSession(rec.targetSessionId), style: {
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    border: 'none',
                    background: 'transparent',
                    color: '#6d28d9',
                    fontWeight: 600,
                    fontSize: '11.5px',
                    cursor: 'pointer',
                    padding: 0,
                    fontFamily: 'inherit',
                } },
                React.createElement("span", null, "\u8DF3\u8F6C"),
                React.createElement(ExternalLinkIcon, { size: 11 }))))))) : null));
}
export function PromptHandoffCard(props) {
    const state = useWisherState();
    const nodeData = props?.node?.data ?? props?.data;
    const callId = String(nodeData?.callId ?? props?.callId ?? props?.block?.callId ?? 'prompts-preview');
    const wisherSessionId = resolveActiveSessionId(props, state);
    React.useEffect(() => {
        ensureStatusSynced(true);
    }, [callId]);
    const output = nodeData?.output ??
        extractToolBlockOutput(props);
    const input = extractToolBlockArgs(props);
    const payload = output ?? (input ? { cardId: callId, assumptions: [], ...input } : undefined);
    if (!payload || !Array.isArray(payload.phases) || payload.phases.length === 0) {
        return (React.createElement("div", { className: "wisher-card", "data-wisher-handoff-card": "preparing" },
            React.createElement("div", { className: "wisher-card-header" },
                React.createElement("div", { className: "wisher-card-title-row" },
                    React.createElement(WisherSparkleIcon, { size: 15 }),
                    React.createElement("div", { className: "wisher-card-title" }, "\u6B63\u5728\u751F\u6210\u5206\u9636\u6BB5\u6267\u884C\u63D0\u793A\u8BCD...")))));
    }
    const cardId = payload.cardId || callId;
    const siblingSessions = getSiblingSessionsForWisher(state, wisherSessionId);
    return (React.createElement("div", { className: "wisher-card", "data-wisher-handoff-card": "ready" },
        React.createElement("div", { className: "wisher-card-header" },
            React.createElement("div", { className: "wisher-card-title-row" },
                React.createElement(WisherSparkleIcon, { size: 16 }),
                React.createElement("div", { style: { minWidth: 0 } },
                    React.createElement("div", { className: "wisher-card-title" }, "\u53EF\u6267\u884C\u5206\u9636\u6BB5\u5F00\u53D1\u63D0\u793A\u8BCD"),
                    React.createElement("div", { className: "wisher-card-subtitle" }, payload.summary))),
            React.createElement("span", { className: "wisher-badge wisher-badge-accent" }, `共 ${payload.phases.length} 个阶段`)),
        React.createElement("div", { className: "wisher-card-body" },
            Array.isArray(payload.referencedDocs) && payload.referencedDocs.length > 0 ? (React.createElement("div", { style: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' } },
                React.createElement("span", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, "\u5F15\u7528\u84DD\u56FE\u6587\u6863\uFF1A"),
                payload.referencedDocs.map((doc) => (React.createElement("code", { key: doc, style: {
                        fontSize: '11.5px',
                        padding: '2px 6px',
                        borderRadius: '5px',
                        background: 'rgba(124, 58, 237, 0.10)',
                        color: '#6d28d9',
                    } }, doc))))) : null,
            Array.isArray(payload.assumptions) && payload.assumptions.length > 0 ? (React.createElement("div", { style: {
                    padding: '8px 10px',
                    borderRadius: '8px',
                    background: 'rgba(245, 158, 11, 0.10)',
                    border: '1px solid rgba(245, 158, 11, 0.30)',
                    fontSize: '12px',
                    color: '#92400e',
                } },
                React.createElement("div", { style: { fontWeight: 600, marginBottom: '4px' } }, "\u5DF2\u663E\u5F0F\u58F0\u660E\u7684\u5047\u8BBE\u6761\u4EF6\uFF1A"),
                React.createElement("ul", { style: { margin: 0, paddingLeft: '18px' } }, payload.assumptions.map((a, idx) => (React.createElement("li", { key: idx }, a)))))) : null,
            payload.phases.map((phase) => {
                const key = `${cardId}:${phase.id}`;
                const dispatches = state.dispatches[key] ?? [];
                const isPending = Boolean(state.pendingDispatchKey[key]);
                return (React.createElement(PhaseCard, { key: phase.id, wisherSessionId: wisherSessionId, cardId: cardId, phase: phase, dispatches: dispatches, isPending: isPending, siblingSessions: siblingSessions }));
            }))));
}
