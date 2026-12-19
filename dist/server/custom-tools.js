import { FORM_CARD_EVENT_TYPE, HANDOFF_CARD_EVENT_TYPE } from '../shared/events.js';
import { EMIT_EXECUTION_PROMPTS_OUTPUT_SCHEMA, EMIT_EXECUTION_PROMPTS_PARAMETERS, PRESENT_WISH_FORM_OUTPUT_SCHEMA, PRESENT_WISH_FORM_PARAMETERS, } from '../shared/schemas.js';
import { WISHER_CUSTOM_OPTION_VALUE, } from '../shared/types.js';
import { commitSessionPluginRecord } from './doc-interceptor.js';
export function normalizeWishFormInput(input) {
    return {
        ...input,
        sections: (input.sections ?? []).map((sec) => ({
            ...sec,
            questions: (sec.questions ?? []).map((q) => {
                if (q.type === 'text')
                    return q;
                return {
                    ...q,
                    options: (q.options ?? []).map((opt, idx) => {
                        const label = typeof opt?.label === 'string' && opt.label.trim().length > 0
                            ? opt.label.trim()
                            : (typeof opt?.value === 'string' && opt.value.trim().length > 0
                                ? opt.value.trim()
                                : `选项 ${idx + 1}`);
                        const value = typeof opt?.value === 'string' && opt.value.trim().length > 0
                            ? opt.value.trim()
                            : label;
                        return {
                            ...opt,
                            value,
                            label,
                        };
                    }),
                };
            }),
        })),
    };
}
export function compressFormAnswers(callId, rawInput, rawAnswers) {
    const input = normalizeWishFormInput(rawInput);
    const answersMap = rawAnswers && typeof rawAnswers === 'object' ? rawAnswers : {};
    const compressed = [];
    for (const section of input.sections ?? []) {
        const sectionTitle = String(section.title ?? '').trim() || '未命名分组';
        for (const q of section.questions ?? []) {
            const raw = answersMap[q.id];
            const isRequired = q.required !== false;
            if (q.type === 'text') {
                const textVal = typeof raw?.text === 'string'
                    ? raw.text.trim()
                    : (typeof raw?.customText === 'string' ? raw.customText.trim() : '');
                if (!textVal) {
                    if (isRequired) {
                        throw new Error(`问题「${q.prompt}」为必填项，请填写内容后再提交。`);
                    }
                    continue;
                }
                compressed.push({
                    section: sectionTitle,
                    question: q.prompt,
                    userAnswer: textVal,
                });
                continue;
            }
            const optionMap = new Map();
            for (const opt of q.options ?? []) {
                optionMap.set(opt.value, opt.label);
            }
            const selectedValues = Array.isArray(raw?.selectedValues)
                ? raw.selectedValues.filter((v) => typeof v === 'string' && v.length > 0)
                : [];
            const customText = typeof raw?.customText === 'string' ? raw.customText.trim() : '';
            if (q.type === 'single') {
                const chosen = selectedValues[0];
                if (!chosen && !customText) {
                    if (isRequired) {
                        throw new Error(`单选题「${q.prompt}」尚未选择，请选择一个选项或填写自定义内容。`);
                    }
                    continue;
                }
                let userAnswer;
                if (chosen === WISHER_CUSTOM_OPTION_VALUE || (!chosen && customText)) {
                    if (!customText) {
                        throw new Error(`单选题「${q.prompt}」选择了自定义填写，请输入具体内容。`);
                    }
                    userAnswer = customText;
                }
                else {
                    userAnswer = optionMap.get(chosen) ?? chosen;
                }
                compressed.push({
                    section: sectionTitle,
                    question: q.prompt,
                    userAnswer,
                });
                continue;
            }
            // q.type === 'multi'
            const resolvedLabels = [];
            let hasCustomFlag = false;
            for (const val of selectedValues) {
                if (val === WISHER_CUSTOM_OPTION_VALUE) {
                    hasCustomFlag = true;
                    continue;
                }
                const label = optionMap.get(val) ?? val;
                if (!resolvedLabels.includes(label)) {
                    resolvedLabels.push(label);
                }
            }
            if (hasCustomFlag) {
                if (!customText) {
                    throw new Error(`多选题「${q.prompt}」勾选了自定义填写，请输入具体内容。`);
                }
                resolvedLabels.push(customText);
            }
            else if (customText) {
                resolvedLabels.push(customText);
            }
            if (resolvedLabels.length === 0) {
                if (isRequired) {
                    throw new Error(`多选题「${q.prompt}」至少需要选择或填写一项。`);
                }
                continue;
            }
            compressed.push({
                section: sectionTitle,
                question: q.prompt,
                userAnswer: resolvedLabels,
            });
        }
    }
    return {
        formId: callId,
        formTitle: input.title,
        submittedAt: new Date().toISOString(),
        answers: compressed,
    };
}
export function createFormManager(store) {
    const waiters = new Map();
    return {
        awaitSubmission(sessionId, callId, input, signal) {
            const existingSubmitted = store.getFormSubmission(callId);
            if (existingSubmitted) {
                return Promise.resolve(existingSubmitted);
            }
            store.setPendingForm({
                callId,
                sessionId,
                input,
                createdAt: new Date().toISOString(),
            });
            return new Promise((resolve, reject) => {
                if (signal?.aborted) {
                    store.deletePendingForm(callId);
                    reject(signal.reason instanceof Error ? signal.reason : new Error('Form submission aborted'));
                    return;
                }
                const onAbort = () => {
                    waiters.delete(callId);
                    store.deletePendingForm(callId);
                    reject(signal?.reason instanceof Error ? signal.reason : new Error('Form submission aborted'));
                };
                signal?.addEventListener('abort', onAbort, { once: true });
                waiters.set(callId, {
                    callId,
                    sessionId,
                    input,
                    resolve: (output) => {
                        signal?.removeEventListener('abort', onAbort);
                        waiters.delete(callId);
                        resolve(output);
                    },
                    reject: (err) => {
                        signal?.removeEventListener('abort', onAbort);
                        waiters.delete(callId);
                        reject(err);
                    },
                });
            });
        },
        submitForm(callId, rawAnswers) {
            const waiter = waiters.get(callId);
            const pending = store.getPendingForm(callId);
            const input = waiter?.input ?? pending?.input;
            if (!input) {
                throw new Error(`未找到待提交的表单 (${callId})，可能已过期或已完成。`);
            }
            const output = compressFormAnswers(callId, input, rawAnswers);
            store.recordFormSubmission(callId, output);
            if (waiter) {
                waiter.resolve(output);
            }
            return output;
        },
        cancelAll() {
            for (const [callId, waiter] of waiters.entries()) {
                store.deletePendingForm(callId);
                waiter.reject(new Error('Wisher plugin disposed'));
            }
            waiters.clear();
        },
    };
}
function validateWishFormInput(input) {
    if (!input || typeof input.title !== 'string' || input.title.trim().length === 0) {
        throw new Error('present_wish_form requires a non-empty string title');
    }
    if (!Array.isArray(input.sections) || input.sections.length === 0) {
        throw new Error('present_wish_form requires at least one section');
    }
    const seenIds = new Set();
    for (const sec of input.sections) {
        if (!sec || typeof sec.title !== 'string' || sec.title.trim().length === 0) {
            throw new Error('each section in present_wish_form requires a non-empty title');
        }
        if (!Array.isArray(sec.questions) || sec.questions.length === 0) {
            throw new Error(`section "${sec.title}" requires at least one question`);
        }
        for (const q of sec.questions) {
            if (!q || typeof q.id !== 'string' || q.id.trim().length === 0) {
                throw new Error('each question requires a non-empty id');
            }
            if (seenIds.has(q.id)) {
                throw new Error(`duplicate question id "${q.id}" in present_wish_form`);
            }
            seenIds.add(q.id);
            if (q.type !== 'single' && q.type !== 'multi' && q.type !== 'text') {
                throw new Error(`unsupported question type "${String(q.type)}"`);
            }
            if ((q.type === 'single' || q.type === 'multi') && (!Array.isArray(q.options) || q.options.length === 0)) {
                throw new Error(`question "${q.id}" of type "${q.type}" requires at least one option`);
            }
        }
    }
}
function normalizeExecutionPrompts(callId, input) {
    if (!input || typeof input.summary !== 'string' || input.summary.trim().length === 0) {
        throw new Error('emit_execution_prompts requires a non-empty summary');
    }
    if (!Array.isArray(input.phases) || input.phases.length === 0) {
        throw new Error('emit_execution_prompts requires at least one execution phase');
    }
    const referencedDocs = Array.isArray(input.referencedDocs)
        ? input.referencedDocs.filter((d) => typeof d === 'string' && d.trim().length > 0)
        : [];
    const assumptions = Array.isArray(input.assumptions)
        ? input.assumptions.filter((a) => typeof a === 'string' && a.trim().length > 0)
        : [];
    const phases = input.phases.map((p, idx) => {
        if (!p || typeof p.prompt !== 'string' || p.prompt.trim().length === 0) {
            throw new Error(`phase at index ${idx} requires a non-empty prompt`);
        }
        return {
            id: typeof p.id === 'string' && p.id.trim().length > 0 ? p.id.trim() : `phase-${idx + 1}`,
            phaseNumber: typeof p.phaseNumber === 'number' && Number.isFinite(p.phaseNumber) ? p.phaseNumber : idx + 1,
            title: typeof p.title === 'string' && p.title.trim().length > 0 ? p.title.trim() : `Phase ${idx + 1}`,
            goal: typeof p.goal === 'string' ? p.goal.trim() : '',
            prompt: p.prompt.trim(),
            ...(typeof p.verifyCommand === 'string' && p.verifyCommand.trim().length > 0
                ? { verifyCommand: p.verifyCommand.trim() }
                : {}),
        };
    });
    return {
        cardId: callId,
        summary: input.summary.trim(),
        referencedDocs,
        assumptions,
        phases,
    };
}
export function registerWisherTools(ctx, store, formManager) {
    if (!ctx.tools || typeof ctx.tools.register !== 'function') {
        return () => { };
    }
    const disposers = [];
    const disposeFormTool = ctx.tools.register({
        name: 'present_wish_form',
        host: 'independent',
        description: '向用户渲染结构化交互表单卡片（支持单选 single、多选 multi、文本 text 与分组/分步）。严禁预勾选默认值，所有选择题前端自动附带「自定义填写（其他）」。提交后仅回传精简的 { section, question, userAnswer } 列表。仅在 Wisher 规划会话的表单收敛阶段使用，聊天模式下禁止主动调用。',
        parameters: PRESENT_WISH_FORM_PARAMETERS,
        output: {
            schema: PRESENT_WISH_FORM_OUTPUT_SCHEMA,
            render: (_args, value) => [
                {
                    type: 'text',
                    text: JSON.stringify(value),
                },
            ],
        },
        async execute(args, exec) {
            const sessionId = exec?.agent?.session?.id;
            if (!store.isWisherSession(sessionId)) {
                throw new Error('present_wish_form 仅允许在 Wisher 规划会话中调用。');
            }
            validateWishFormInput(args);
            const normalized = normalizeWishFormInput(args);
            const callId = typeof exec?.callId === 'string' && exec.callId.length > 0
                ? exec.callId
                : `form-${Date.now()}`;
            const submissionPromise = formManager.awaitSubmission(sessionId, callId, normalized, exec?.signal);
            void commitSessionPluginRecord(exec?.agent?.session, FORM_CARD_EVENT_TYPE, {
                sessionId,
                callId,
                input: normalized,
            }).catch(() => { });
            return submissionPromise;
        },
    });
    if (typeof disposeFormTool === 'function')
        disposers.push(disposeFormTool);
    const disposePromptTool = ctx.tools.register({
        name: 'emit_execution_prompts',
        host: 'independent',
        description: '在用户明确要求生成执行提示词且信息完备性审计通过后调用，输出单阶段或多阶段可执行开发提示词卡片（优先引用已落盘的 .wisher/*.md 路径而非堆砌全文）。若关键阻塞缺口尚未补齐，严禁调用本工具，必须先主动拒绝并引导补全。',
        parameters: EMIT_EXECUTION_PROMPTS_PARAMETERS,
        output: {
            schema: EMIT_EXECUTION_PROMPTS_OUTPUT_SCHEMA,
            render: (_args, value) => [
                {
                    type: 'text',
                    text: JSON.stringify(value),
                },
            ],
        },
        async execute(args, exec) {
            const sessionId = exec?.agent?.session?.id;
            if (!store.isWisherSession(sessionId)) {
                throw new Error('emit_execution_prompts 仅允许在 Wisher 规划会话中调用。');
            }
            const callId = typeof exec?.callId === 'string' && exec.callId.length > 0
                ? exec.callId
                : `prompts-${Date.now()}`;
            const output = normalizeExecutionPrompts(callId, args);
            await commitSessionPluginRecord(exec?.agent?.session, HANDOFF_CARD_EVENT_TYPE, {
                sessionId,
                callId,
                output,
            }).catch(() => { });
            return output;
        },
    });
    if (typeof disposePromptTool === 'function')
        disposers.push(disposePromptTool);
    return () => {
        formManager.cancelAll();
        for (const d of disposers.reverse()) {
            try {
                d();
            }
            catch {
                // ignore
            }
        }
    };
}
