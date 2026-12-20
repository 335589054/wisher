import * as React from 'react';
import { WISHER_MODES } from '../../shared/types.js';
import { WisherSparkleIcon } from '../icons.js';
import { getSessionRecord, isWisherSession, useWisherState } from '../store.js';
export function WisherSidebarLeading(props) {
    const state = useWisherState();
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
    if (!isWisherSession(state, sessionId))
        return null;
    return (React.createElement("span", { "data-wisher-sidebar-icon": "true", title: "Wisher \u4E13\u5C5E\u89C4\u5212\u4F1A\u8BDD\uFF08\u53EA\u5199 .md \u6587\u6863\uFF09", style: {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#7c3aed',
        } },
        React.createElement(WisherSparkleIcon, { size: 14 })));
}
export function WisherSidebarTrailing(props) {
    const state = useWisherState();
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
    if (!isWisherSession(state, sessionId))
        return null;
    const rec = getSessionRecord(state, sessionId);
    const perm = rec?.permissionMode ?? state.defaultPermissionMode ?? 'read-only';
    const permText = perm === 'workspace-write' ? '工作区内修改' : '仅读取';
    return (React.createElement("span", { "data-wisher-sidebar-badge": "true", title: `Wisher 规划会话 · 当前权限：${permText}`, className: `wisher-badge ${perm === 'workspace-write' ? 'wisher-badge-warn' : 'wisher-badge-accent'}`, style: { padding: '1px 5px', fontSize: '10px', lineHeight: '13px' } }, perm === 'workspace-write' ? '可修改' : '仅规划'));
}
export function WisherSidebarHover(props) {
    const state = useWisherState();
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
    if (!isWisherSession(state, sessionId))
        return null;
    const rec = getSessionRecord(state, sessionId);
    const modeMeta = WISHER_MODES.find((m) => m.id === (rec?.mode ?? state.defaultMode)) ?? WISHER_MODES[0];
    const perm = rec?.permissionMode ?? state.defaultPermissionMode ?? 'read-only';
    const permText = perm === 'workspace-write' ? '工作区内修改' : '仅读取';
    return (React.createElement("div", { "data-wisher-sidebar-hover": "true", style: {
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '11.5px',
            lineHeight: '16px',
            color: '#7c3aed',
            marginTop: '2px',
        } },
        React.createElement(WisherSparkleIcon, { size: 12 }),
        React.createElement("span", null, `Wisher · ${modeMeta.label} · ${permText}`)));
}
