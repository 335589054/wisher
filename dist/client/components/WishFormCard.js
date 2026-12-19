import * as React from 'react';
import { WISHER_CUSTOM_OPTION_LABEL, WISHER_CUSTOM_OPTION_VALUE, } from '../../shared/types.js';
import { CheckIcon, ChevronIcon, LockIcon, WisherSparkleIcon } from '../icons.js';
import { ensureStatusSynced, extractToolBlockArgs, extractToolBlockOutput, resolveActiveSessionId, submitWishForm, useWisherState, } from '../store.js';
function LockedFormSummary({ output }) {
    return (React.createElement("div", { className: "wisher-card", "data-wisher-form-card": "submitted" },
        React.createElement("div", { className: "wisher-card-header" },
            React.createElement("div", { className: "wisher-card-title-row" },
                React.createElement(WisherSparkleIcon, { size: 15 }),
                React.createElement("div", null,
                    React.createElement("div", { className: "wisher-card-title" }, output.formTitle || '需求澄清表单'),
                    React.createElement("div", { className: "wisher-card-subtitle" }, "\u5DF2\u63D0\u4EA4\u51B3\u7B56\u6458\u8981\uFF08\u7CBE\u7B80\u56DE\u4F20\u6A21\u578B\uFF09"))),
            React.createElement("span", { className: "wisher-badge wisher-badge-success" },
                React.createElement(LockIcon, { size: 11 }),
                React.createElement("span", null, "\u5DF2\u63D0\u4EA4 \u00B7 \u53EA\u8BFB"))),
        React.createElement("div", { className: "wisher-card-body" }, output.answers.length === 0 ? (React.createElement("div", { style: { color: 'var(--dsw-alias-label-secondary, #6b7280)', fontSize: '12px' } }, "\u65E0\u586B\u5199\u9879\u3002")) : (React.createElement("div", { style: { display: 'flex', flexDirection: 'column', gap: '8px' } }, output.answers.map((item, idx) => (React.createElement("div", { key: `${item.section}-${idx}`, style: {
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16))',
                background: 'var(--dsw-alias-bg-subtle, rgba(128,128,128,0.03))',
            } },
            React.createElement("div", { style: { fontSize: '11px', color: '#7c3aed', fontWeight: 600 } }, item.section),
            React.createElement("div", { style: { fontWeight: 500, marginTop: '2px' } }, item.question),
            React.createElement("div", { style: {
                    marginTop: '4px',
                    fontSize: '12.5px',
                    color: 'var(--dsw-alias-label-primary, #111827)',
                    fontWeight: 600,
                } }, Array.isArray(item.userAnswer) ? item.userAnswer.join('、') : item.userAnswer)))))))));
}
function QuestionBlock({ question, answer, onChange, }) {
    const isRequired = question.required !== false;
    const selected = answer?.selectedValues ?? [];
    const customText = answer?.customText ?? '';
    const textVal = answer?.text ?? '';
    if (question.type === 'text') {
        return (React.createElement("div", { className: "wisher-question-block", "data-wisher-question": question.id },
            React.createElement("div", { style: { fontWeight: 600 } },
                question.prompt,
                isRequired ? React.createElement("span", { style: { color: '#dc2626', marginLeft: '4px' } }, "*") : null),
            question.multiline ? (React.createElement("textarea", { className: "wisher-textarea", value: textVal, placeholder: question.placeholder ?? '请输入你的想法或补充约束...', onChange: (e) => onChange({ ...answer, text: e.target.value }) })) : (React.createElement("input", { type: "text", className: "wisher-input", value: textVal, placeholder: question.placeholder ?? '请输入你的想法...', onChange: (e) => onChange({ ...answer, text: e.target.value }) }))));
    }
    const isMulti = question.type === 'multi';
    const presetOptions = question.options ?? [];
    const customSelected = selected.includes(WISHER_CUSTOM_OPTION_VALUE);
    const toggleSingle = (value) => {
        onChange({
            ...answer,
            selectedValues: [value],
        });
    };
    const toggleMulti = (value) => {
        const exists = selected.includes(value);
        const nextValues = exists ? selected.filter((v) => v !== value) : [...selected, value];
        onChange({
            ...answer,
            selectedValues: nextValues,
        });
    };
    return (React.createElement("div", { className: "wisher-question-block", "data-wisher-question": question.id },
        React.createElement("div", { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
            React.createElement("div", { style: { fontWeight: 600 } },
                question.prompt,
                isRequired ? React.createElement("span", { style: { color: '#dc2626', marginLeft: '4px' } }, "*") : null),
            React.createElement("span", { className: "wisher-badge wisher-badge-neutral" }, isMulti ? '多选' : '单选')),
        React.createElement("div", { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
            presetOptions.map((opt, idx) => {
                const optValue = opt.value || opt.label || `opt-${idx + 1}`;
                const optLabel = opt.label || optValue;
                const isChecked = selected.includes(optValue);
                return (React.createElement("label", { key: `${optValue}-${idx}`, className: "wisher-option-row", "data-selected": isChecked ? 'true' : 'false', "data-wisher-option": optValue },
                    React.createElement("input", { type: isMulti ? 'checkbox' : 'radio', name: `wisher-q-${question.id}`, checked: isChecked, onChange: () => (isMulti ? toggleMulti(optValue) : toggleSingle(optValue)), style: { marginTop: '3px', accentColor: '#7c3aed', flexShrink: 0 } }),
                    React.createElement("div", { style: { minWidth: 0, flex: 1 } },
                        React.createElement("div", { style: { fontWeight: 500 } }, optLabel),
                        opt.hint ? (React.createElement("div", { style: { fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)', marginTop: '2px' } }, opt.hint)) : null)));
            }),
            React.createElement("label", { className: "wisher-option-row", "data-selected": customSelected ? 'true' : 'false', "data-wisher-option": WISHER_CUSTOM_OPTION_VALUE },
                React.createElement("input", { type: isMulti ? 'checkbox' : 'radio', name: `wisher-q-${question.id}`, checked: customSelected, onChange: () => isMulti ? toggleMulti(WISHER_CUSTOM_OPTION_VALUE) : toggleSingle(WISHER_CUSTOM_OPTION_VALUE), style: { marginTop: '3px', accentColor: '#7c3aed', flexShrink: 0 } }),
                React.createElement("div", { style: { minWidth: 0, flex: 1 } },
                    React.createElement("div", { style: { fontWeight: 500 } }, WISHER_CUSTOM_OPTION_LABEL),
                    React.createElement("div", { style: { fontSize: '11.5px', color: 'var(--dsw-alias-label-secondary, #6b7280)', marginTop: '2px' } }, "\u9884\u8BBE\u9009\u9879\u4E0D\u7B26\u5408\u4F60\u7684\u8BBE\u60F3\uFF1F\u76F4\u63A5\u586B\u5199\u81EA\u5DF1\u7684\u65B9\u6848"),
                    customSelected ? (React.createElement("input", { type: "text", className: "wisher-input", "data-wisher-custom-input": question.id, value: customText, placeholder: "\u8BF7\u8F93\u5165\u4F60\u7684\u81EA\u5B9A\u4E49\u65B9\u6848...", onClick: (e) => e.stopPropagation(), onChange: (e) => onChange({ ...answer, customText: e.target.value }), style: { marginTop: '6px' } })) : null)))));
}
export function WishFormCard(props) {
    const state = useWisherState();
    const nodeData = props?.node?.data ?? props?.data;
    const callId = String(nodeData?.callId ?? props?.callId ?? props?.block?.callId ?? 'form-preview');
    const sessionId = resolveActiveSessionId(props, state) || state.pendingForms[callId]?.sessionId || '';
    const settledOutput = extractToolBlockOutput(props) ?? state.submittedForms[callId];
    const input = nodeData?.input ??
        extractToolBlockArgs(props) ??
        state.pendingForms[callId]?.input;
    React.useEffect(() => {
        if (!settledOutput) {
            ensureStatusSynced(true);
        }
    }, [settledOutput]);
    const [answers, setAnswers] = React.useState({});
    const [stepMode, setStepMode] = React.useState('stepped');
    const [activeStep, setActiveStep] = React.useState(0);
    const [collapsedSections, setCollapsedSections] = React.useState({});
    const [errorMsg, setErrorMsg] = React.useState(null);
    if (settledOutput) {
        return React.createElement(LockedFormSummary, { output: settledOutput });
    }
    if (!input || !Array.isArray(input.sections) || input.sections.length === 0) {
        return (React.createElement("div", { className: "wisher-card", "data-wisher-form-card": "preparing" },
            React.createElement("div", { className: "wisher-card-header" },
                React.createElement("div", { className: "wisher-card-title-row" },
                    React.createElement(WisherSparkleIcon, { size: 15 }),
                    React.createElement("div", { className: "wisher-card-title" }, "\u6B63\u5728\u51C6\u5907\u4EA4\u4E92\u5F0F\u9700\u6C42\u6F84\u6E05\u8868\u5355...")))));
    }
    const sections = input.sections;
    const hasMultipleSections = sections.length > 1;
    const isSubmitting = Boolean(state.pendingFormsSubmit[callId]);
    const validateAll = () => {
        for (let sIdx = 0; sIdx < sections.length; sIdx++) {
            const sec = sections[sIdx];
            for (const q of sec.questions ?? []) {
                if (q.required === false)
                    continue;
                const raw = answers[q.id];
                if (q.type === 'text') {
                    if (!raw?.text?.trim()) {
                        setActiveStep(sIdx);
                        return `请填写「${sec.title}」中的必填问题：${q.prompt}`;
                    }
                }
                else {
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
    const handleSubmit = async (e) => {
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
    return (React.createElement("form", { className: "wisher-card", "data-wisher-form-card": "active", onSubmit: handleSubmit },
        React.createElement("div", { className: "wisher-card-header" },
            React.createElement("div", { className: "wisher-card-title-row" },
                React.createElement(WisherSparkleIcon, { size: 15 }),
                React.createElement("div", { style: { minWidth: 0 } },
                    React.createElement("div", { className: "wisher-card-title" }, input.title),
                    input.description ? React.createElement("div", { className: "wisher-card-subtitle" }, input.description) : null)),
            React.createElement("div", { className: "wisher-card-actions" },
                React.createElement("span", { className: "wisher-badge wisher-badge-accent" }, "\u8BF7\u9010\u9898\u81EA\u4E3B\u4F5C\u7B54\uFF08\u65E0\u9ED8\u8BA4\u9884\u9009\uFF09"),
                hasMultipleSections ? (React.createElement("button", { type: "button", className: "wisher-btn", onClick: () => setStepMode((m) => (m === 'stepped' ? 'accordion' : 'stepped')) }, stepMode === 'stepped' ? '切换分组折叠视图' : '切换分步页签')) : null)),
        React.createElement("div", { className: "wisher-card-body" },
            hasMultipleSections && stepMode === 'stepped' ? (React.createElement("div", { className: "wisher-step-tabs", role: "tablist" }, sections.map((sec, idx) => (React.createElement("button", { key: sec.id ?? `${sec.title}-${idx}`, type: "button", role: "tab", "aria-selected": activeStep === idx, "data-active": activeStep === idx ? 'true' : 'false', className: "wisher-step-tab", onClick: () => setActiveStep(idx) }, `Step ${idx + 1} · ${sec.title}`))))) : null,
            sections.map((sec, sIdx) => {
                if (hasMultipleSections && stepMode === 'stepped' && sIdx !== activeStep) {
                    return null;
                }
                const isCollapsed = stepMode === 'accordion' && Boolean(collapsedSections[sIdx]);
                return (React.createElement("div", { key: sec.id ?? `${sec.title}-${sIdx}`, style: { display: 'flex', flexDirection: 'column', gap: '8px' } },
                    React.createElement("div", { style: {
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            cursor: stepMode === 'accordion' ? 'pointer' : 'default',
                        }, onClick: () => {
                            if (stepMode === 'accordion') {
                                setCollapsedSections((prev) => ({ ...prev, [sIdx]: !prev[sIdx] }));
                            }
                        } },
                        React.createElement("div", null,
                            React.createElement("div", { style: { fontWeight: 600, fontSize: '13.5px', color: '#6d28d9' } }, sec.title),
                            sec.description ? (React.createElement("div", { style: { fontSize: '12px', color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, sec.description)) : null),
                        stepMode === 'accordion' ? (React.createElement(ChevronIcon, { size: 14, direction: isCollapsed ? 'right' : 'down' })) : null),
                    !isCollapsed
                        ? (sec.questions ?? []).map((q) => (React.createElement(QuestionBlock, { key: q.id, question: q, answer: answers[q.id], onChange: (next) => setAnswers((prev) => ({ ...prev, [q.id]: next })) })))
                        : null));
            }),
            errorMsg ? (React.createElement("div", { role: "alert", style: {
                    padding: '7px 10px',
                    borderRadius: '7px',
                    fontSize: '12px',
                    background: 'rgba(220, 38, 38, 0.08)',
                    border: '1px solid rgba(220, 38, 38, 0.3)',
                    color: '#dc2626',
                } }, errorMsg)) : null,
            React.createElement("div", { style: {
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    paddingTop: '4px',
                } },
                React.createElement("div", { style: { display: 'flex', gap: '6px' } },
                    hasMultipleSections && stepMode === 'stepped' && activeStep > 0 ? (React.createElement("button", { type: "button", className: "wisher-btn", onClick: () => setActiveStep((s) => Math.max(0, s - 1)) }, "\u4E0A\u4E00\u6B65")) : null,
                    hasMultipleSections && stepMode === 'stepped' && activeStep < sections.length - 1 ? (React.createElement("button", { type: "button", className: "wisher-btn", onClick: () => setActiveStep((s) => Math.min(sections.length - 1, s + 1)) }, "\u4E0B\u4E00\u6B65")) : null),
                React.createElement("button", { type: "submit", "data-wisher-form-submit": "true", disabled: isSubmitting, className: "wisher-btn wisher-btn-primary" },
                    React.createElement(CheckIcon, { size: 13 }),
                    React.createElement("span", null, isSubmitting ? '提交中...' : '提交我的决策'))))));
}
