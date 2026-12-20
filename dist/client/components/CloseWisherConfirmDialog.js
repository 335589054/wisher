import * as React from 'react';
import { cancelCloseWisherConfirm, confirmCloseWorkspaceWisher, useWisherState, } from '../store.js';
export function CloseWisherConfirmDialog() {
    const state = useWisherState();
    const pending = state.pendingCloseConfirm;
    React.useEffect(() => {
        if (!pending)
            return;
        const onKeyDown = (ev) => {
            if (ev.key === 'Escape' && !state.closeConfirmBusy) {
                cancelCloseWisherConfirm();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [pending, state.closeConfirmBusy]);
    if (!pending)
        return null;
    return (React.createElement("div", { className: "wisher-modal-backdrop", "data-wisher-close-confirm-backdrop": "true", onClick: (ev) => {
            if (ev.target === ev.currentTarget && !state.closeConfirmBusy) {
                cancelCloseWisherConfirm();
            }
        } },
        React.createElement("div", { className: "wisher-modal-card", role: "dialog", "aria-modal": "true", "aria-labelledby": "wisher-close-confirm-title", "data-wisher-close-confirm-dialog": "true" },
            React.createElement("div", { className: "wisher-modal-header" },
                React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "#dc2626", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                    React.createElement("path", { d: "M12 9v4" }),
                    React.createElement("path", { d: "M12 17h.01" }),
                    React.createElement("path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" })),
                React.createElement("span", { id: "wisher-close-confirm-title", className: "wisher-modal-title" }, "\u5173\u95ED Wisher \u5E76\u5220\u9664\u5BF9\u8BDD\u8BB0\u5F55\uFF1F")),
            React.createElement("div", { className: "wisher-modal-body" },
                React.createElement("p", { style: { margin: 0 } },
                    "\u5173\u95ED\u5F53\u524D\u5DE5\u4F5C\u533A\u7684 ",
                    React.createElement("strong", null, "Wisher"),
                    " \u540E\uFF0C\u5C06",
                    React.createElement("strong", null, "\u6C38\u4E45\u5220\u9664"),
                    "\u8BE5\u5DE5\u4F5C\u533A\u4E0B Wisher \u7684\u5386\u53F2\u5BF9\u8BDD\u8BB0\u5F55\uFF0C\u4E14\u65E0\u6CD5\u6062\u590D\u3002"),
                React.createElement("p", { style: { margin: '8px 0 0', fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } },
                    "\u63D0\u793A\uFF1A\u5DF2\u5199\u5165\u9879\u76EE\u76EE\u5F55\u4E2D\u7684 Markdown \u6587\u6863\uFF08\u5982 ",
                    React.createElement("code", null, ".wisher/*.md"),
                    "\uFF09\u4E0D\u4F1A\u88AB\u5220\u9664\u3002"),
                state.closeConfirmError ? (React.createElement("div", { className: "wisher-modal-error", "data-wisher-close-confirm-error": "true" }, state.closeConfirmError)) : null),
            React.createElement("div", { className: "wisher-modal-footer" },
                React.createElement("button", { type: "button", className: "wisher-btn", "data-wisher-close-cancel": "true", disabled: state.closeConfirmBusy, onClick: () => cancelCloseWisherConfirm() }, "\u53D6\u6D88"),
                React.createElement("button", { type: "button", className: "wisher-btn wisher-btn-danger", "data-wisher-close-confirm": "true", disabled: state.closeConfirmBusy, onClick: () => {
                        void confirmCloseWorkspaceWisher();
                    } }, state.closeConfirmBusy ? '正在删除...' : '确认关闭并删除')))));
}
