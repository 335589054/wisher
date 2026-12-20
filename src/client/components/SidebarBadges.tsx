import * as React from 'react';
import { WISHER_MODES } from '../../shared/types.js';
import { WisherSparkleIcon } from '../icons.js';
import { getSessionRecord, isWisherSession, useWisherState } from '../store.js';

export function WisherSidebarLeading(props: { sessionId?: string }) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
  if (!isWisherSession(state, sessionId)) return null;

  return (
    <span
      data-wisher-sidebar-icon="true"
      title="Wisher 专属规划会话（只写 .md 文档）"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#7c3aed',
      }}
    >
      <WisherSparkleIcon size={14} />
    </span>
  );
}

export function WisherSidebarTrailing(props: { sessionId?: string }) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
  if (!isWisherSession(state, sessionId)) return null;

  const rec = getSessionRecord(state, sessionId);
  const perm = rec?.permissionMode ?? state.defaultPermissionMode ?? 'read-only';
  const permText = perm === 'workspace-write' ? '工作区内修改' : '仅读取';

  return (
    <span
      data-wisher-sidebar-badge="true"
      title={`Wisher 规划会话 · 当前权限：${permText}`}
      className={`wisher-badge ${perm === 'workspace-write' ? 'wisher-badge-warn' : 'wisher-badge-accent'}`}
      style={{ padding: '1px 5px', fontSize: '10px', lineHeight: '13px' }}
    >
      {perm === 'workspace-write' ? '可修改' : '仅规划'}
    </span>
  );
}

export function WisherSidebarHover(props: { sessionId?: string }) {
  const state = useWisherState();
  const sessionId = typeof props?.sessionId === 'string' ? props.sessionId : undefined;
  if (!isWisherSession(state, sessionId)) return null;

  const rec = getSessionRecord(state, sessionId);
  const modeMeta = WISHER_MODES.find((m) => m.id === (rec?.mode ?? state.defaultMode)) ?? WISHER_MODES[0];
  const perm = rec?.permissionMode ?? state.defaultPermissionMode ?? 'read-only';
  const permText = perm === 'workspace-write' ? '工作区内修改' : '仅读取';

  return (
    <div
      data-wisher-sidebar-hover="true"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '5px',
        fontSize: '11.5px',
        lineHeight: '16px',
        color: '#7c3aed',
        marginTop: '2px',
      }}
    >
      <WisherSparkleIcon size={12} />
      <span>{`Wisher · ${modeMeta.label} · ${permText}`}</span>
    </div>
  );
}
