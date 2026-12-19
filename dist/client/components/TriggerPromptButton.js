import * as React from 'react';
import { SendIcon } from '../icons.js';
import { isWisherSession, triggerGeneratePrompts, useWisherState } from '../store.js';
export function TriggerPromptButton(props) {
    const state = useWisherState();
    const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
    const [statusMsg, setStatusMsg] = React.useState(null);
    if (!isWisherSession(state, sessionId) || !sessionId)
        return null;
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
