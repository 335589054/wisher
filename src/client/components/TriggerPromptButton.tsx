import * as React from 'react';
import { SendIcon } from '../icons.js';
import { isWisherSession, triggerGeneratePrompts, useWisherState } from '../store.js';

export function TriggerPromptButton(props: { sessionId?: string }) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  if (!isWisherSession(state, sessionId) || !sessionId) return null;

  const pending = Boolean(state.pendingTriggerSession[sessionId]);

  const handleClick = async () => {
    setStatusMsg(null);
    const res = await triggerGeneratePrompts(sessionId);
    if (!res.ok) {
      setStatusMsg(res.error);
    } else {
      setStatusMsg('已发起审校');
      setTimeout(() => setStatusMsg(null), 2200);
    }
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
      {statusMsg ? (
        <span style={{ fontSize: '11px', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          {statusMsg}
        </span>
      ) : null}
      <button
        type="button"
        data-wisher-trigger-prompts="true"
        disabled={pending}
        onClick={() => {
          void handleClick();
        }}
        title="显式请求 Wisher 审校需求完备性并生成分阶段执行提示词"
        className="wisher-btn wisher-btn-primary"
        style={{
          height: '28px',
          padding: '0 10px',
          borderRadius: '999px',
          fontSize: '12px',
        }}
      >
        <SendIcon size={12} />
        <span>{pending ? '发起中...' : '生成执行提示词'}</span>
      </button>
    </div>
  );
}
