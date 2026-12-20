import * as React from 'react';
import { WISHER_PROMPT_STYLES } from '../../shared/types.js';
import { SendIcon } from '../icons.js';
import {
  getSessionRecord,
  isWisherSession,
  switchWisherPromptStyle,
  triggerGeneratePrompts,
  useWisherState,
} from '../store.js';

export function TriggerPromptButton(props: { sessionId?: string }) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  if (!isWisherSession(state, sessionId) || !sessionId) return null;

  const rec = getSessionRecord(state, sessionId);
  const currentStyle = rec?.promptStyle ?? state.defaultPromptStyle ?? 'default';
  const stylePending = Boolean(state.pendingPromptStyleSession[sessionId]);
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

      <div
        className="wisher-segmented wisher-style-segmented"
        role="group"
        aria-label="生成提示词风格"
        data-wisher-prompt-style-switcher="true"
        data-wisher-current-prompt-style={currentStyle}
        title="生成的执行提示词风格（可随时切换）"
      >
        {WISHER_PROMPT_STYLES.map((styleMeta) => {
          const active = styleMeta.id === currentStyle;
          return (
            <button
              key={styleMeta.id}
              type="button"
              data-wisher-prompt-style-btn={styleMeta.id}
              data-active={active ? 'true' : 'false'}
              aria-pressed={active}
              disabled={stylePending}
              title={`提示词风格「${styleMeta.label}」：${styleMeta.description}`}
              className={`wisher-seg-btn wisher-style-btn ${active ? 'wisher-style-btn-active' : ''}`}
              onClick={() => {
                if (!active && !stylePending) {
                  void switchWisherPromptStyle(sessionId, styleMeta.id);
                }
              }}
            >
              {styleMeta.label}
            </button>
          );
        })}
      </div>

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
