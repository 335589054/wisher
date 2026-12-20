import * as React from 'react';
import { WISHER_MODES, WISHER_PERMISSION_MODES } from '../../shared/types.js';
import { LockIcon, WisherSparkleIcon } from '../icons.js';
import {
  ensureStatusSynced,
  getSessionRecord,
  isWisherSession,
  switchWisherPermission,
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
  const currentPerm = rec?.permissionMode ?? state.defaultPermissionMode ?? 'read-only';
  const permPending = Boolean(state.pendingPermissionSession[sessionId]);

  return (
    <div
      className="wisher-mode-switcher"
      data-wisher-mode-switcher="true"
      data-wisher-current-mode={currentMode}
      data-wisher-current-permission={currentPerm}
      data-wisher-mode-locked={isLocked ? 'true' : 'false'}
      data-wisher-mode-display="true"
    >
      <div
        className="wisher-segmented wisher-perm-segmented"
        role="group"
        aria-label="Wisher 权限切换"
        data-wisher-permission-switcher="true"
      >
        {WISHER_PERMISSION_MODES.map((perm) => {
          const active = perm.id === currentPerm;
          return (
            <button
              key={perm.id}
              type="button"
              data-wisher-permission-btn={perm.id}
              data-active={active ? 'true' : 'false'}
              aria-pressed={active}
              disabled={permPending}
              title={perm.description}
              className={`wisher-seg-btn wisher-perm-btn ${active ? `wisher-perm-active-${perm.id}` : ''}`}
              onClick={() => {
                if (!active && !permPending) {
                  void switchWisherPermission(sessionId, perm.id);
                }
              }}
            >
              {perm.label}
            </button>
          );
        })}
      </div>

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
        <WisherSparkleIcon size={12} />
        <span>{modeMeta.label}</span>
        {isLocked ? <LockIcon size={11} /> : null}
      </span>
    </div>
  );
}
