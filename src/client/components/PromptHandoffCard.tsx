import * as React from 'react';
import type {
  DispatchRecord,
  EmitExecutionPromptsInput,
  EmitExecutionPromptsOutput,
  ExecutionPromptPhase,
  SiblingSessionSummary,
} from '../../shared/types.js';
import {
  CheckIcon,
  ChevronIcon,
  CopyIcon,
  EditIcon,
  ExternalLinkIcon,
  PlusSessionIcon,
  SendIcon,
  WisherSparkleIcon,
} from '../icons.js';
import {
  dispatchPromptPhase,
  ensureStatusSynced,
  extractToolBlockArgs,
  extractToolBlockOutput,
  getSiblingSessionsForWisher,
  navigateToSession,
  resolveActiveSessionId,
  useWisherState,
} from '../store.js';

function PhaseCard({
  wisherSessionId,
  cardId,
  phase,
  dispatches,
  isPending,
  siblingSessions,
}: {
  wisherSessionId: string;
  cardId: string;
  phase: ExecutionPromptPhase;
  dispatches: DispatchRecord[];
  isPending: boolean;
  siblingSessions: SiblingSessionSummary[];
}) {
  const [draft, setDraft] = React.useState(phase.prompt);
  const [copied, setCopied] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const dropdownRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setDraft(phase.prompt);
  }, [phase.prompt]);

  React.useEffect(() => {
    if (!menuOpen || typeof window === 'undefined') return undefined;
    const onDocClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const isModified = draft !== phase.prompt;

  const handleCopy = async () => {
    try {
      await navigator?.clipboard?.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDispatchNew = async () => {
    setErrorMsg(null);
    const res = await dispatchPromptPhase({
      wisherSessionId,
      cardId,
      phaseId: phase.id,
      phaseTitle: phase.title,
      mode: 'new-session',
      promptText: draft,
    });
    if (!res.ok) setErrorMsg(res.error);
  };

  const handleDispatchExisting = async (targetSessionId: string) => {
    setMenuOpen(false);
    setErrorMsg(null);
    const res = await dispatchPromptPhase({
      wisherSessionId,
      cardId,
      phaseId: phase.id,
      phaseTitle: phase.title,
      mode: 'existing-session',
      targetSessionId,
      promptText: draft,
    });
    if (!res.ok) setErrorMsg(res.error);
  };

  return (
    <div
      data-wisher-phase-card={phase.id}
      style={{
        padding: '12px',
        borderRadius: '10px',
        border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.22))',
        background: 'var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span className="wisher-badge wisher-badge-accent">{`Phase ${phase.phaseNumber}`}</span>
          <span style={{ fontWeight: 600, fontSize: '13.5px' }}>{phase.title}</span>
          {isModified ? <span className="wisher-badge wisher-badge-warn">已就地微调</span> : null}
        </div>
        {phase.verifyCommand ? (
          <code
            style={{
              fontSize: '11px',
              padding: '2px 6px',
              borderRadius: '5px',
              background: 'rgba(16, 185, 129, 0.10)',
              color: '#059669',
            }}
          >
            {`验收: ${phase.verifyCommand}`}
          </code>
        ) : null}
      </div>

      {phase.goal ? (
        <div style={{ fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #4b5563)' }}>
          {`目标：${phase.goal}`}
        </div>
      ) : null}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          <EditIcon size={12} />
          <span>发送前可就地微调提示词</span>
        </span>
        {isModified ? (
          <button
            type="button"
            className="wisher-btn"
            style={{ padding: '2px 7px', fontSize: '11px' }}
            onClick={() => setDraft(phase.prompt)}
          >
            恢复原文
          </button>
        ) : null}
      </div>

      <textarea
        className="wisher-textarea"
        data-wisher-prompt-editor={phase.id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={5}
      />

      {errorMsg ? (
        <div style={{ fontSize: '12px', color: '#dc2626' }}>{errorMsg}</div>
      ) : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            data-wisher-copy-prompt={phase.id}
            className="wisher-btn"
            onClick={() => void handleCopy()}
          >
            {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
            <span>{copied ? '已复制' : '复制到剪贴板'}</span>
          </button>

          <button
            type="button"
            data-wisher-dispatch-new={phase.id}
            disabled={isPending || !draft.trim()}
            className="wisher-btn wisher-btn-primary"
            onClick={() => void handleDispatchNew()}
          >
            <PlusSessionIcon size={13} />
            <span>{isPending ? '派发中...' : '新建会话并发送'}</span>
          </button>

          <div className="wisher-dropdown-wrap" ref={dropdownRef}>
            <button
              type="button"
              data-wisher-dispatch-existing-btn={phase.id}
              disabled={isPending || !draft.trim()}
              className="wisher-btn"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <SendIcon size={13} />
              <span>发送到已有会话</span>
              <ChevronIcon size={12} direction={menuOpen ? 'up' : 'down'} />
            </button>

            {menuOpen ? (
              <div className="wisher-dropdown-menu" role="menu" data-wisher-dropdown-menu={phase.id}>
                {siblingSessions.length === 0 ? (
                  <div style={{ padding: '8px 10px', fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                    当前项目暂无可派发的普通会话，请点击「新建会话并发送」。
                  </div>
                ) : (
                  siblingSessions.map((s) => (
                    <button
                      key={s.sessionId}
                      type="button"
                      role="menuitem"
                      data-wisher-target-session={s.sessionId}
                      className="wisher-dropdown-item"
                      onClick={() => void handleDispatchExisting(s.sessionId)}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {s.title}
                      </span>
                      <span className="wisher-badge wisher-badge-neutral">
                        {s.running ? '运行中' : (s.blank ? '空白' : '就绪')}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {dispatches.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '2px' }}>
          {dispatches.map((rec) => (
            <div
              key={rec.id}
              data-wisher-dispatch-status={phase.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 8px',
                borderRadius: '999px',
                fontSize: '11.5px',
                background: 'rgba(16, 185, 129, 0.11)',
                border: '1px solid rgba(16, 185, 129, 0.30)',
                color: '#059669',
              }}
            >
              <CheckIcon size={12} />
              <span>{`已发送至「${rec.targetSessionTitle}」`}</span>
              <button
                type="button"
                data-wisher-jump-session={rec.targetSessionId}
                onClick={() => navigateToSession(rec.targetSessionId)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  border: 'none',
                  background: 'transparent',
                  color: '#6d28d9',
                  fontWeight: 600,
                  fontSize: '11.5px',
                  cursor: 'pointer',
                  padding: 0,
                  fontFamily: 'inherit',
                }}
              >
                <span>跳转</span>
                <ExternalLinkIcon size={11} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function PromptHandoffCard(props: any) {
  const state = useWisherState();
  const nodeData = props?.node?.data ?? props?.data;
  const callId = String(nodeData?.callId ?? props?.callId ?? props?.block?.callId ?? 'prompts-preview');
  const wisherSessionId = resolveActiveSessionId(props, state);

  React.useEffect(() => {
    ensureStatusSynced(true);
  }, [callId]);

  const output =
    (nodeData?.output as EmitExecutionPromptsOutput | undefined) ??
    extractToolBlockOutput<EmitExecutionPromptsOutput>(props);
  const input = extractToolBlockArgs<EmitExecutionPromptsInput>(props);
  const payload = output ?? (input ? { cardId: callId, assumptions: [], ...input } : undefined);

  if (!payload || !Array.isArray(payload.phases) || payload.phases.length === 0) {
    return (
      <div className="wisher-card" data-wisher-handoff-card="preparing">
        <div className="wisher-card-header">
          <div className="wisher-card-title-row">
            <WisherSparkleIcon size={15} />
            <div className="wisher-card-title">正在生成分阶段执行提示词...</div>
          </div>
        </div>
      </div>
    );
  }

  const cardId = payload.cardId || callId;
  const siblingSessions = getSiblingSessionsForWisher(state, wisherSessionId);

  return (
    <div className="wisher-card" data-wisher-handoff-card="ready">
      <div className="wisher-card-header">
        <div className="wisher-card-title-row">
          <WisherSparkleIcon size={16} />
          <div style={{ minWidth: 0 }}>
            <div className="wisher-card-title">可执行分阶段开发提示词</div>
            <div className="wisher-card-subtitle">{payload.summary}</div>
          </div>
        </div>
        <span className="wisher-badge wisher-badge-accent">{`共 ${payload.phases.length} 个阶段`}</span>
      </div>

      <div className="wisher-card-body">
        {Array.isArray(payload.referencedDocs) && payload.referencedDocs.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
              引用蓝图文档：
            </span>
            {payload.referencedDocs.map((doc) => (
              <code
                key={doc}
                style={{
                  fontSize: '11.5px',
                  padding: '2px 6px',
                  borderRadius: '5px',
                  background: 'rgba(124, 58, 237, 0.10)',
                  color: '#6d28d9',
                }}
              >
                {doc}
              </code>
            ))}
          </div>
        ) : null}

        {Array.isArray(payload.assumptions) && payload.assumptions.length > 0 ? (
          <div
            style={{
              padding: '8px 10px',
              borderRadius: '8px',
              background: 'rgba(245, 158, 11, 0.10)',
              border: '1px solid rgba(245, 158, 11, 0.30)',
              fontSize: '12px',
              color: '#92400e',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: '4px' }}>已显式声明的假设条件：</div>
            <ul style={{ margin: 0, paddingLeft: '18px' }}>
              {payload.assumptions.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {payload.phases.map((phase) => {
          const key = `${cardId}:${phase.id}`;
          const dispatches = state.dispatches[key] ?? [];
          const isPending = Boolean(state.pendingDispatchKey[key]);
          return (
            <PhaseCard
              key={phase.id}
              wisherSessionId={wisherSessionId}
              cardId={cardId}
              phase={phase}
              dispatches={dispatches}
              isPending={isPending}
              siblingSessions={siblingSessions}
            />
          );
        })}
      </div>
    </div>
  );
}
