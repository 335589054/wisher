import * as React from 'react';
import {
  cancelCloseWisherConfirm,
  confirmCloseWorkspaceWisher,
  useWisherState,
} from '../store.js';

export function CloseWisherConfirmDialog() {
  const state = useWisherState();
  const pending = state.pendingCloseConfirm;

  React.useEffect(() => {
    if (!pending) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !state.closeConfirmBusy) {
        cancelCloseWisherConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pending, state.closeConfirmBusy]);

  if (!pending) return null;

  return (
    <div
      className="wisher-modal-backdrop"
      data-wisher-close-confirm-backdrop="true"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget && !state.closeConfirmBusy) {
          cancelCloseWisherConfirm();
        }
      }}
    >
      <div
        className="wisher-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="wisher-close-confirm-title"
        data-wisher-close-confirm-dialog="true"
      >
        <div className="wisher-modal-header">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 9v4" />
            <path d="M12 17h.01" />
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
          </svg>
          <span id="wisher-close-confirm-title" className="wisher-modal-title">
            关闭 Wisher 并删除对话记录？
          </span>
        </div>

        <div className="wisher-modal-body">
          <p style={{ margin: 0 }}>
            关闭当前工作区的 <strong>Wisher</strong> 后，将<strong>永久删除</strong>该工作区下 Wisher 的历史对话记录，且无法恢复。
          </p>
          <p style={{ margin: '8px 0 0', fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
            提示：已写入项目目录中的 Markdown 文档（如 <code>.wisher/*.md</code>）不会被删除。
          </p>
          {state.closeConfirmError ? (
            <div className="wisher-modal-error" data-wisher-close-confirm-error="true">
              {state.closeConfirmError}
            </div>
          ) : null}
        </div>

        <div className="wisher-modal-footer">
          <button
            type="button"
            className="wisher-btn"
            data-wisher-close-cancel="true"
            disabled={state.closeConfirmBusy}
            onClick={() => cancelCloseWisherConfirm()}
          >
            取消
          </button>
          <button
            type="button"
            className="wisher-btn wisher-btn-danger"
            data-wisher-close-confirm="true"
            disabled={state.closeConfirmBusy}
            onClick={() => {
              void confirmCloseWorkspaceWisher();
            }}
          >
            {state.closeConfirmBusy ? '正在删除...' : '确认关闭并删除'}
          </button>
        </div>
      </div>
    </div>
  );
}
