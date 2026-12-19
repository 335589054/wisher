import * as React from 'react';
import { WISHER_MODES } from '../../shared/types.js';
import { LockIcon, WisherSparkleIcon } from '../icons.js';
import {
  ensureStatusSynced,
  getSessionRecord,
  isWisherSession,
  useIsSessionModeLocked,
  useWisherState,
} from '../store.js';

export function WisherModeSwitcher(props: { sessionId?: string; useSession?: any }) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
  const isWisher = isWisherSession(state, sessionId);
  const isLocked = useIsSessionModeLocked(props, state, sessionId);

  React.useEffect(() => {
    if (sessionId && !isWisher) {
      ensureStatusSynced();
    }
  }, [sessionId, isWisher]);

  if (!isWisher || !sessionId) return null;

  const rec = getSessionRecord(state, sessionId);
  const currentMode = rec?.mode ?? state.defaultMode;
  const modeMeta = WISHER_MODES.find((m) => m.id === currentMode) ?? WISHER_MODES[0];

  return (
    <div
      className="wisher-mode-switcher"
      data-wisher-mode-switcher="true"
      data-wisher-current-mode={currentMode}
      data-wisher-mode-locked={isLocked ? 'true' : 'false'}
      data-wisher-mode-display="true"
    >
      <span
        className="wisher-badge wisher-badge-accent"
        title="Wisher 规划会话：工具层已硬锁定只读 + .md 写入"
      >
        <WisherSparkleIcon size={12} />
        <span>仅规划</span>
      </span>

      <span
        data-wisher-current-mode-pill={currentMode}
        title={
          isLocked
            ? `当前 Wisher 模式：${modeMeta.label}（${modeMeta.autonomy}）· 对话已开始，模式已锁定不可修改`
            : `当前 Wisher 模式：${modeMeta.label}（${modeMeta.autonomy}）· 发送首条对话前可在欢迎卡中选择`
        }
        style={{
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
        }}
      >
        <span>{modeMeta.label}</span>
        {isLocked ? <LockIcon size={11} /> : null}
      </span>
    </div>
  );
}
