import * as React from 'react';
import { WISHER_MODES, } from '../../shared/types.js';
import { CheckIcon, ChevronIcon, CodeIcon, CopyIcon, DocIcon, EyeIcon, LockIcon, WisherSparkleIcon, } from '../icons.js';
import { MarkdownPreview } from '../markdown.js';
import { ensureStatusSynced, getSessionRecord, markKnownWisherSession, switchWisherMode, useIsSessionModeLocked, useWisherState, } from '../store.js';
export function MarkdownDocCard(props) {
    const data = props?.node?.data;
    const [expanded, setExpanded] = React.useState(true);
    const [viewMode, setViewMode] = React.useState('preview');
    const [copied, setCopied] = React.useState(false);
    if (!data || typeof data.content !== 'string')
        return null;
    const displayPath = data.relativePath || data.filePath;
    const isCreate = data.operation === 'create';
    const handleCopy = async () => {
        try {
            await navigator?.clipboard?.writeText(data.content);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        }
        catch {
            // ignore clipboard unavailability
        }
    };
    return (React.createElement("div", { className: "wisher-card", "data-wisher-doc-card": "true", "data-wisher-doc-path": displayPath },
        React.createElement("div", { className: "wisher-card-header" },
            React.createElement("div", { className: "wisher-card-title-row" },
                React.createElement(DocIcon, { size: 15 }),
                React.createElement("div", { style: { minWidth: 0 } },
                    React.createElement("div", { style: { display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' } },
                        React.createElement("code", { style: {
                                fontSize: '12.5px',
                                fontWeight: 600,
                                padding: '1px 6px',
                                borderRadius: '5px',
                                background: 'rgba(124, 58, 237, 0.10)',
                                color: '#6d28d9',
                            } }, displayPath),
                        React.createElement("span", { className: `wisher-badge ${isCreate ? 'wisher-badge-success' : 'wisher-badge-accent'}` }, isCreate ? '新建文档' : '已更新'),
                        React.createElement("span", { className: "wisher-badge wisher-badge-neutral" }, `${data.lineCount} 行 · ${data.charCount} 字符`)))),
            React.createElement("div", { className: "wisher-card-actions" },
                React.createElement("button", { type: "button", "data-wisher-doc-toggle-view": "true", className: "wisher-btn", onClick: () => setViewMode((m) => (m === 'preview' ? 'source' : 'preview')) },
                    viewMode === 'preview' ? React.createElement(CodeIcon, { size: 13 }) : React.createElement(EyeIcon, { size: 13 }),
                    React.createElement("span", null, viewMode === 'preview' ? '源码' : '预览')),
                React.createElement("button", { type: "button", "data-wisher-doc-copy": "true", className: "wisher-btn", onClick: () => {
                        void handleCopy();
                    } },
                    copied ? React.createElement(CheckIcon, { size: 13 }) : React.createElement(CopyIcon, { size: 13 }),
                    React.createElement("span", null, copied ? '已复制' : '复制')),
                React.createElement("button", { type: "button", "data-wisher-doc-collapse": "true", className: "wisher-btn", onClick: () => setExpanded((v) => !v) },
                    React.createElement(ChevronIcon, { size: 13, direction: expanded ? 'up' : 'down' }),
                    React.createElement("span", null, expanded ? '折叠' : '展开')))),
        expanded ? (React.createElement("div", { className: "wisher-card-body" }, viewMode === 'preview' ? (React.createElement(MarkdownPreview, { content: data.content })) : (React.createElement("pre", { "data-wisher-doc-source": "true", style: {
                margin: 0,
                padding: '10px 12px',
                borderRadius: '8px',
                overflowX: 'auto',
                background: 'var(--dsw-alias-bg-subtle, rgba(15, 23, 42, 0.05))',
                border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16))',
                fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                fontSize: '12px',
                lineHeight: 1.55,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
            } }, data.content)))) : null));
}
export function WisherWelcomeCard(props) {
    const data = props?.node?.data;
    const state = useWisherState();
    const isLocked = useIsSessionModeLocked(props, state, data?.sessionId);
    React.useEffect(() => {
        if (data?.sessionId) {
            markKnownWisherSession(data.sessionId, data.defaultMode);
            ensureStatusSynced();
        }
    }, [data?.sessionId, data?.defaultMode]);
    if (!data)
        return null;
    const rec = getSessionRecord(state, data.sessionId);
    const currentMode = rec?.mode ?? data.defaultMode ?? state.defaultMode;
    const isPending = Boolean(state.pendingModeSession[data.sessionId]);
    const permMode = rec?.permissionMode ?? state.defaultPermissionMode ?? 'read-only';
    const permBadgeLabel = permMode === 'workspace-write' ? '工作区内修改' : '仅读取';
    const permSubtitle = permMode === 'workspace-write'
        ? '开工前先想清楚 · 当前已开启「工作区内修改」，可在工作区内测试数据或运行命令'
        : '开工前先想清楚 · 当前为「仅读取」，仅放行只读探查与 .md 文档写入（可随时在顶部切换权限）';
    return (React.createElement("div", { className: "wisher-card", "data-wisher-welcome-card": "true", "data-wisher-welcome-locked": isLocked ? 'true' : 'false' },
        React.createElement("div", { className: "wisher-card-header" },
            React.createElement("div", { className: "wisher-card-title-row" },
                React.createElement(WisherSparkleIcon, { size: 16 }),
                React.createElement("div", null,
                    React.createElement("div", { className: "wisher-card-title" }, "Wisher \u9879\u76EE\u89C4\u5212\u7A7A\u95F4\u5DF2\u5C31\u7EEA"),
                    React.createElement("div", { className: "wisher-card-subtitle" }, permSubtitle))),
            React.createElement("div", { className: "wisher-card-actions" },
                isLocked ? (React.createElement("span", { className: "wisher-badge wisher-badge-neutral", "data-wisher-welcome-lock-badge": "true" },
                    React.createElement(LockIcon, { size: 11 }),
                    React.createElement("span", null, "\u6A21\u5F0F\u5DF2\u9501\u5B9A"))) : null,
                React.createElement("span", { className: `wisher-badge ${permMode === 'workspace-write' ? 'wisher-badge-warn' : 'wisher-badge-accent'}` }, permBadgeLabel))),
        React.createElement("div", { className: "wisher-card-body" },
            React.createElement("div", { style: { fontSize: '12.5px', color: 'var(--dsw-alias-label-secondary, #4b5563)' } }, isLocked
                ? '对话已开始，当前模式已锁定不可修改：'
                : '发送首条对话前可选择沟通模式，发送后模式将锁定不可修改：'),
            React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '8px' } }, WISHER_MODES.map((m) => {
                const active = m.id === currentMode;
                const disabled = isLocked || isPending;
                return (React.createElement("button", { key: m.id, type: "button", "data-wisher-welcome-mode-btn": m.id, "data-active": active ? 'true' : 'false', disabled: disabled, onClick: () => {
                        if (!disabled && !active) {
                            void switchWisherMode(data.sessionId, m.id);
                        }
                    }, style: {
                        textAlign: 'left',
                        padding: '9px 11px',
                        borderRadius: '9px',
                        cursor: isLocked ? 'not-allowed' : (isPending ? 'wait' : 'pointer'),
                        opacity: isLocked && !active ? 0.52 : 1,
                        fontFamily: 'inherit',
                        WebkitAppRegion: 'no-drag',
                        pointerEvents: 'auto',
                        border: active
                            ? '1.5px solid #7c3aed'
                            : '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
                        background: active
                            ? 'rgba(124, 58, 237, 0.08)'
                            : 'var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))',
                        color: 'var(--dsw-alias-label-primary, #111827)',
                    } },
                    React.createElement("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' } },
                        React.createElement("span", { style: { fontWeight: 600, fontSize: '12.5px' } }, active ? `${m.label}（当前）` : m.label),
                        React.createElement("span", { className: `wisher-badge ${active ? 'wisher-badge-accent' : 'wisher-badge-neutral'}` }, m.autonomy)),
                    React.createElement("div", { style: { marginTop: '4px', fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, m.description)));
            })),
            state.modeError ? (React.createElement("div", { style: { fontSize: '12px', color: '#dc2626' } }, `模式切换失败：${state.modeError}`)) : null)));
}
