import * as React from 'react';
import { WISHER_PROMPT_STYLES } from '../../shared/types.js';
import { SendIcon } from '../icons.js';
import { getSessionRecord, isWisherSession, switchWisherPromptStyle, triggerGeneratePrompts, useWisherState, } from '../store.js';
export function TriggerPromptButton(props) {
    const state = useWisherState();
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
    const [statusMsg, setStatusMsg] = React.useState(null);
    if (!isWisherSession(state, sessionId) || !sessionId)
        return null;
    const rec = getSessionRecord(state, sessionId);
    const currentStyle = rec?.promptStyle ?? state.defaultPromptStyle ?? 'default';
    const stylePending = Boolean(state.pendingPromptStyleSession[sessionId]);
    const pending = Boolean(state.pendingTriggerSession[sessionId]);
    const handleClick = async () => {
        setStatusMsg(null);
        const res = await triggerGeneratePrompts(sessionId);
        if (!res.ok) {
            setStatusMsg(res.error);
        }
        else {
            setStatusMsg('已发起审校');
            setTimeout(() => setStatusMsg(null), 2200);
        }
    };
    return (React.createElement("div", { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
        statusMsg ? (React.createElement("span", { style: { fontSize: '11px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, statusMsg)) : null,
        React.createElement("div", { className: "wisher-segmented wisher-style-segmented", role: "group", "aria-label": "\u751F\u6210\u63D0\u793A\u8BCD\u98CE\u683C", "data-wisher-prompt-style-switcher": "true", "data-wisher-current-prompt-style": currentStyle, title: "\u751F\u6210\u7684\u6267\u884C\u63D0\u793A\u8BCD\u98CE\u683C\uFF08\u53EF\u968F\u65F6\u5207\u6362\uFF09" }, WISHER_PROMPT_STYLES.map((styleMeta) => {
            const active = styleMeta.id === currentStyle;
            return (React.createElement("button", { key: styleMeta.id, type: "button", "data-wisher-prompt-style-btn": styleMeta.id, "data-active": active ? 'true' : 'false', "aria-pressed": active, disabled: stylePending, title: `提示词风格「${styleMeta.label}」：${styleMeta.description}`, className: `wisher-seg-btn wisher-style-btn ${active ? 'wisher-style-btn-active' : ''}`, onClick: () => {
                    if (!active && !stylePending) {
                        void switchWisherPromptStyle(sessionId, styleMeta.id);
                    }
                } }, styleMeta.label));
        })),
        React.createElement("button", { type: "button", "data-wisher-trigger-prompts": "true", disabled: pending, onClick: () => {
                void handleClick();
            }, title: "\u663E\u5F0F\u8BF7\u6C42 Wisher \u5BA1\u6821\u9700\u6C42\u5B8C\u5907\u6027\u5E76\u751F\u6210\u5206\u9636\u6BB5\u6267\u884C\u63D0\u793A\u8BCD", className: "wisher-btn wisher-btn-primary", style: {
                height: '28px',
                padding: '0 10px',
                borderRadius: '999px',
                fontSize: '12px',
            } },
            React.createElement(SendIcon, { size: 12 }),
            React.createElement("span", null, pending ? '发起中...' : '生成执行提示词'))));
}
