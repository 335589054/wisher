import * as React from 'react';
import { WISHER_MODES } from '../../shared/types.js';
import { LockIcon, WisherSparkleIcon } from '../icons.js';
import { ensureStatusSynced, getSessionRecord, isWisherSession, useIsSessionModeLocked, useWisherState, } from '../store.js';
export function WisherModeSwitcher(props) {
    const state = useWisherState();
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
    const isWisher = isWisherSession(state, sessionId);
    const isLocked = useIsSessionModeLocked(props, state, sessionId);
    React.useEffect(() => {
        if (sessionId && !isWisher) {
            ensureStatusSynced();
        }
    }, [sessionId, isWisher]);
    if (!isWisher || !sessionId)
        return null;
    const rec = getSessionRecord(state, sessionId);
    const currentMode = rec?.mode ?? state.defaultMode;
    const modeMeta = WISHER_MODES.find((m) => m.id === currentMode) ?? WISHER_MODES[0];
    return (React.createElement("div", { className: "wisher-mode-switcher", "data-wisher-mode-switcher": "true", "data-wisher-current-mode": currentMode, "data-wisher-mode-locked": isLocked ? 'true' : 'false', "data-wisher-mode-display": "true" },
        React.createElement("span", { className: "wisher-badge wisher-badge-accent", title: "Wisher \u89C4\u5212\u4F1A\u8BDD\uFF1A\u5DE5\u5177\u5C42\u5DF2\u786C\u9501\u5B9A\u53EA\u8BFB + .md \u5199\u5165" },
            React.createElement(WisherSparkleIcon, { size: 12 }),
            React.createElement("span", null, "\u4EC5\u89C4\u5212")),
        React.createElement("span", { "data-wisher-current-mode-pill": currentMode, title: isLocked
                ? `当前 Wisher 模式：${modeMeta.label}（${modeMeta.autonomy}）· 对话已开始，模式已锁定不可修改`
                : `当前 Wisher 模式：${modeMeta.label}（${modeMeta.autonomy}）· 发送首条对话前可在欢迎卡中选择`, style: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                height: '24px',
                padding: '0 10px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                lineHeight: '16px',
                whiteSpace: 'nowrap',
                color: '#6d28d9',
                background: 'rgba(124, 58, 237, 0.12)',
                border: '1px solid rgba(124, 58, 237, 0.34)',
            } },
            React.createElement("span", null, modeMeta.label),
            isLocked ? React.createElement(LockIcon, { size: 11 }) : null)));
}
