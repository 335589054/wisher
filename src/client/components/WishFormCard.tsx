import * as React from 'react';
import {
  WISHER_CUSTOM_OPTION_LABEL,
  WISHER_CUSTOM_OPTION_VALUE,
  type PresentWishFormInput,
  type PresentWishFormOutput,
  type RawWishFormAnswer,
  type WishFormQuestion,
} from '../../shared/types.js';
import { CheckIcon, ChevronIcon, LockIcon, WisherSparkleIcon } from '../icons.js';
import {
  ensureStatusSynced,
  extractToolBlockArgs,
  extractToolBlockOutput,
  resolveActiveSessionId,
  submitWishForm,
  useWisherState,
} from '../store.js';

function LockedFormSummary({ output }: { output: PresentWishFormOutput }) {
  return (
    <div className="wisher-card" data-wisher-form-card="submitted">
      <div className="wisher-card-header">
        <div className="wisher-card-title-row">
          <WisherSparkleIcon size={15} />
          <div>
            <div className="wisher-card-title">{output.formTitle || '需求澄清表单'}</div>
            <div className="wisher-card-subtitle">已提交决策摘要（精简回传模型）</div>
          </div>
        </div>
        <span className="wisher-badge wisher-badge-success">
          <LockIcon size={11} />
          <span>已提交 · 只读</span>
        </span>
      </div>
      <div className="wisher-card-body">
        {output.answers.length === 0 ? (
          <div style={{ color: 'var(--dsw-alias-label-secondary, #6b7280)', fontSize: '12px' }}>
            无填写项。
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {output.answers.map((item, idx) => (
              <div
                key={`${item.section}-${idx}`}
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16))',
                  background: 'var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))',
                }}
              >
                <div style={{ fontSize: '11px', color: '#7c3aed', fontWeight: 600 }}>
                  {item.section}
                </div>
                <div style={{ fontWeight: 500, marginTop: '2px' }}>{item.question}</div>
                <div
                  style={{
                    marginTop: '4px',
                    fontSize: '12.5px',
                    color: 'var(--dsw-alias-label-primary, #111827)',
                    fontWeight: 600,
                  }}
                >
                  {Array.isArray(item.userAnswer) ? item.userAnswer.join('、') : item.userAnswer}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function QuestionBlock({
  question,
  answer,
  onChange,
}: {
  question: WishFormQuestion;
  answer: RawWishFormAnswer | undefined;
  onChange: (next: RawWishFormAnswer) => void;
}) {
  const isRequired = question.required !== false;
  const selected = answer?.selectedValues ?? [];
  const customText = answer?.customText ?? '';
  const textVal = answer?.text ?? '';

  if (question.type === 'text') {
    return (
      <div className="wisher-question-block" data-wisher-question={question.id}>
        <div style={{ fontWeight: 600 }}>
          {question.prompt}
          {isRequired ? <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span> : null}
        </div>
        {question.multiline ? (
          <textarea
            className="wisher-textarea"
            value={textVal}
            placeholder={question.placeholder ?? '请输入你的想法或补充约束...'}
            onChange={(e) => onChange({ ...answer, text: e.target.value })}
          />
        ) : (
          <input
            type="text"
            className="wisher-input"
            value={textVal}
            placeholder={question.placeholder ?? '请输入你的想法...'}
            onChange={(e) => onChange({ ...answer, text: e.target.value })}
          />
        )}
      </div>
    );
  }

  const isMulti = question.type === 'multi';
  const presetOptions = question.options ?? [];
  const customSelected = selected.includes(WISHER_CUSTOM_OPTION_VALUE);

  const toggleSingle = (value: string) => {
    onChange({
      ...answer,
      selectedValues: [value],
    });
  };

  const toggleMulti = (value: string) => {
    const exists = selected.includes(value);
    const nextValues = exists ? selected.filter((v) => v !== value) : [...selected, value];
    onChange({
      ...answer,
      selectedValues: nextValues,
    });
  };

  return (
    <div className="wisher-question-block" data-wisher-question={question.id}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
        <div style={{ fontWeight: 600 }}>
          {question.prompt}
          {isRequired ? <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span> : null}
        </div>
        <span className="wisher-badge wisher-badge-neutral">{isMulti ? '多选' : '单选'}</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {presetOptions.map((opt, idx) => {
          const optValue = opt.value || opt.label || `opt-${idx + 1}`;
          const optLabel = opt.label || optValue;
          const isChecked = selected.includes(optValue);
          return (
            <label
              key={`${optValue}-${idx}`}
              className="wisher-option-row"
              data-selected={isChecked ? 'true' : 'false'}
              data-wisher-option={optValue}
            >
              <input
                type={isMulti ? 'checkbox' : 'radio'}
                name={`wisher-q-${question.id}`}
                checked={isChecked}
                onChange={() => (isMulti ? toggleMulti(optValue) : toggleSingle(optValue))}
                style={{ marginTop: '3px', accentColor: '#7c3aed', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 500 }}>{optLabel}</div>
                {opt.hint ? (
                  <div style={{ fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)', marginTop: '2px' }}>
                    {opt.hint}
                  </div>
                ) : null}
              </div>
            </label>
          );
        })}

        {/* Mandatory built-in custom ("其他") option on every single/multi question */}
        <label
          className="wisher-option-row"
          data-selected={customSelected ? 'true' : 'false'}
          data-wisher-option={WISHER_CUSTOM_OPTION_VALUE}
        >
          <input
            type={isMulti ? 'checkbox' : 'radio'}
            name={`wisher-q-${question.id}`}
            checked={customSelected}
            onChange={() =>
              isMulti ? toggleMulti(WISHER_CUSTOM_OPTION_VALUE) : toggleSingle(WISHER_CUSTOM_OPTION_VALUE)
            }
            style={{ marginTop: '3px', accentColor: '#7c3aed', flexShrink: 0 }}
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 500 }}>{WISHER_CUSTOM_OPTION_LABEL}</div>
            <div style={{ fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)', marginTop: '2px' }}>
              预设选项不符合你的设想？直接填写自己的方案
            </div>
            {customSelected ? (
              <input
                type="text"
                className="wisher-input"
                data-wisher-custom-input={question.id}
                value={customText}
                placeholder="请输入你的自定义方案..."
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onChange({ ...answer, customText: e.target.value })}
                style={{ marginTop: '6px' }}
              />
            ) : null}
          </div>
        </label>
      </div>
    </div>
  );
}

export function WishFormCard(props: any) {
  const state = useWisherState();
  const nodeData = props?.node?.data ?? props?.data;
  const callId = String(nodeData?.callId ?? props?.callId ?? props?.block?.callId ?? 'form-preview');
  const sessionId =
    resolveActiveSessionId(props, state) || state.pendingForms[callId]?.sessionId || '';

  const settledOutput =
    extractToolBlockOutput<PresentWishFormOutput>(props) ?? state.submittedForms[callId];

  const input =
    (nodeData?.input as PresentWishFormInput | undefined) ??
    extractToolBlockArgs<PresentWishFormInput>(props) ??
    state.pendingForms[callId]?.input;

  React.useEffect(() => {
    if (!settledOutput) {
      ensureStatusSynced(true);
    }
  }, [settledOutput]);

  const [answers, setAnswers] = React.useState<Record<string, RawWishFormAnswer>>({});
  const [stepMode, setStepMode] = React.useState<'stepped' | 'accordion'>('stepped');
  const [activeStep, setActiveStep] = React.useState(0);
  const [collapsedSections, setCollapsedSections] = React.useState<Record<number, boolean>>({});
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  if (settledOutput) {
    return <LockedFormSummary output={settledOutput} />;
  }

  if (!input || !Array.isArray(input.sections) || input.sections.length === 0) {
    return (
      <div className="wisher-card" data-wisher-form-card="preparing">
        <div className="wisher-card-header">
          <div className="wisher-card-title-row">
            <WisherSparkleIcon size={15} />
            <div className="wisher-card-title">正在准备交互式需求澄清表单...</div>
          </div>
        </div>
      </div>
    );
  }

  const sections = input.sections;
  const hasMultipleSections = sections.length > 1;
  const isSubmitting = Boolean(state.pendingFormsSubmit[callId]);

  const validateAll = (): string | null => {
    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sec = sections[sIdx];
      for (const q of sec.questions ?? []) {
        if (q.required === false) continue;
        const raw = answers[q.id];
        if (q.type === 'text') {
          if (!raw?.text?.trim()) {
            setActiveStep(sIdx);
            return `请填写「${sec.title}」中的必填问题：${q.prompt}`;
          }
        } else {
          const vals = raw?.selectedValues ?? [];
          if (vals.length === 0) {
            setActiveStep(sIdx);
            return `请选择「${sec.title}」中的问题：${q.prompt}`;
          }
          if (vals.includes(WISHER_CUSTOM_OPTION_VALUE) && !raw?.customText?.trim()) {
            setActiveStep(sIdx);
            return `请为「${q.prompt}」填写自定义内容。`;
          }
        }
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const localErr = validateAll();
    if (localErr) {
      setErrorMsg(localErr);
      return;
    }
    const res = await submitWishForm(sessionId, callId, answers);
    if (!res.ok) {
      setErrorMsg(res.error);
    }
  };

  return (
    <form className="wisher-card" data-wisher-form-card="active" onSubmit={handleSubmit}>
      <div className="wisher-card-header">
        <div className="wisher-card-title-row">
          <WisherSparkleIcon size={15} />
          <div style={{ minWidth: 0 }}>
            <div className="wisher-card-title">{input.title}</div>
            {input.description ? <div className="wisher-card-subtitle">{input.description}</div> : null}
          </div>
        </div>

        <div className="wisher-card-actions">
          <span className="wisher-badge wisher-badge-accent">请逐题自主作答（无默认预选）</span>
          {hasMultipleSections ? (
            <button
              type="button"
              className="wisher-btn"
              onClick={() => setStepMode((m) => (m === 'stepped' ? 'accordion' : 'stepped'))}
            >
              {stepMode === 'stepped' ? '切换分组折叠视图' : '切换分步页签'}
            </button>
          ) : null}
        </div>
      </div>

      <div className="wisher-card-body">
        {hasMultipleSections && stepMode === 'stepped' ? (
          <div className="wisher-step-tabs" role="tablist">
            {sections.map((sec, idx) => (
              <button
                key={sec.id ?? `${sec.title}-${idx}`}
                type="button"
                role="tab"
                aria-selected={activeStep === idx}
                data-active={activeStep === idx ? 'true' : 'false'}
                className="wisher-step-tab"
                onClick={() => setActiveStep(idx)}
              >
                {`Step ${idx + 1} · ${sec.title}`}
              </button>
            ))}
          </div>
        ) : null}

        {sections.map((sec, sIdx) => {
          if (hasMultipleSections && stepMode === 'stepped' && sIdx !== activeStep) {
            return null;
          }
          const isCollapsed = stepMode === 'accordion' && Boolean(collapsedSections[sIdx]);
          return (
            <div key={sec.id ?? `${sec.title}-${sIdx}`} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  cursor: stepMode === 'accordion' ? 'pointer' : 'default',
                }}
                onClick={() => {
                  if (stepMode === 'accordion') {
                    setCollapsedSections((prev) => ({ ...prev, [sIdx]: !prev[sIdx] }));
                  }
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '13.5px', color: '#6d28d9' }}>
                    {sec.title}
                  </div>
                  {sec.description ? (
                    <div style={{ fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                      {sec.description}
                    </div>
                  ) : null}
                </div>
                {stepMode === 'accordion' ? (
                  <ChevronIcon size={14} direction={isCollapsed ? 'right' : 'down'} />
                ) : null}
              </div>

              {!isCollapsed
                ? (sec.questions ?? []).map((q) => (
                    <QuestionBlock
                      key={q.id}
                      question={q}
                      answer={answers[q.id]}
                      onChange={(next) => setAnswers((prev) => ({ ...prev, [q.id]: next }))}
                    />
                  ))
                : null}
            </div>
          );
        })}

        {errorMsg ? (
          <div
            role="alert"
            style={{
              padding: '7px 10px',
              borderRadius: '7px',
              fontSize: '12px',
              background: 'rgba(220, 38, 38, 0.08)',
              border: '1px solid rgba(220, 38, 38, 0.3)',
              color: '#dc2626',
            }}
          >
            {errorMsg}
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            paddingTop: '4px',
          }}
        >
          <div style={{ display: 'flex', gap: '6px' }}>
            {hasMultipleSections && stepMode === 'stepped' && activeStep > 0 ? (
              <button
                type="button"
                className="wisher-btn"
                onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
              >
                上一步
              </button>
            ) : null}
            {hasMultipleSections && stepMode === 'stepped' && activeStep < sections.length - 1 ? (
              <button
                type="button"
                className="wisher-btn"
                onClick={() => setActiveStep((s) => Math.min(sections.length - 1, s + 1))}
              >
                下一步
              </button>
            ) : null}
          </div>

          <button
            type="submit"
            data-wisher-form-submit="true"
            disabled={isSubmitting}
            className="wisher-btn wisher-btn-primary"
          >
            <CheckIcon size={13} />
            <span>{isSubmitting ? '提交中...' : '提交我的决策'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
