import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  DOC_CARD_EVENT_TYPE,
  WISHER_CUSTOM_OPTION_VALUE,
  WISHER_SESSION_TITLE,
  compressFormAnswers,
  createFormManager,
  createWisherStateStore,
  dispatchExecutionPrompt,
  ensureWorkspaceWisherSession,
  installDocCardInterceptor,
  registerWisherTools,
  resolveConfig,
} from '../dist/server/index.js';

test('compressFormAnswers produces ultra-compact { section, question, userAnswer } and supports custom answers', () => {
  const input = {
    title: '产品需求对齐',
    sections: [
      {
        title: '核心定位',
        questions: [
          {
            id: 'q1',
            type: 'single',
            prompt: '目标用户是谁？',
            options: [
              { value: 'indie', label: '独立开发者', hint: '看重快速上线与低维护成本' },
              { value: 'team', label: '研发团队', hint: '看重权限与协作' },
            ],
          },
          {
            id: 'q2',
            type: 'multi',
            prompt: '需要哪些核心能力？',
            options: [
              { value: 'auth', label: '登录鉴权', hint: 'OAuth / Session' },
              { value: 'export', label: '数据导出', hint: 'CSV / JSON' },
            ],
          },
        ],
      },
      {
        title: '补充说明',
        questions: [
          {
            id: 'q3',
            type: 'text',
            prompt: '最在意的体验底线是什么？',
            required: true,
          },
          {
            id: 'q4',
            type: 'text',
            prompt: '可选项',
            required: false,
          },
        ],
      },
    ],
  };

  const out = compressFormAnswers('call-1', input, {
    q1: { selectedValues: ['indie'] },
    q2: { selectedValues: ['export', WISHER_CUSTOM_OPTION_VALUE], customText: '离线缓存同步' },
    q3: { text: '页面切换 0 卡顿' },
  });

  assert.equal(out.formId, 'call-1');
  assert.equal(out.formTitle, '产品需求对齐');
  assert.equal(out.answers.length, 3);
  assert.deepEqual(out.answers, [
    { section: '核心定位', question: '目标用户是谁？', userAnswer: '独立开发者' },
    { section: '核心定位', question: '需要哪些核心能力？', userAnswer: ['数据导出', '离线缓存同步'] },
    { section: '补充说明', question: '最在意的体验底线是什么？', userAnswer: '页面切换 0 卡顿' },
  ]);

  // Ensure unselected option hints never leak into output JSON
  const serialized = JSON.stringify(out);
  assert.equal(serialized.includes('研发团队'), false);
  assert.equal(serialized.includes('OAuth'), false);
  assert.equal(serialized.includes('看重快速上线'), false);

  // Missing required field throws
  assert.throws(() => compressFormAnswers('call-2', input, { q1: { selectedValues: ['indie'] } }));
});

test('present_wish_form awaits submission and emit_execution_prompts validates phases', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-tools-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json') });
    const store = createWisherStateStore(config);
    store.registerWisherSession({ sessionId: 'wisher-1', workspaceId: 'ws-1', workspacePath: dir });

    const tools = new Map();
    const ctx = { tools: { register: (def) => { tools.set(def.name, def); return () => {}; } } };
    const formManager = createFormManager(store);
    registerWisherTools(ctx, store, formManager);

    const formTool = tools.get('present_wish_form');
    const promptTool = tools.get('emit_execution_prompts');
    assert.ok(formTool && promptTool);

    const pendingPromise = formTool.execute(
      {
        title: '技术边界确认',
        sections: [
          {
            title: '存储',
            questions: [
              {
                id: 'db',
                type: 'single',
                prompt: '持久化方式？',
                options: [{ value: 'sqlite', label: 'SQLite' }],
              },
            ],
          },
        ],
      },
      { callId: 'c-form-1', agent: { session: { id: 'wisher-1' } } },
    );

    assert.ok(store.getPendingForm('c-form-1'));
    formManager.submitForm('c-form-1', {
      db: { selectedValues: [WISHER_CUSTOM_OPTION_VALUE], customText: '本地 JSON 文件' },
    });

    const result = await pendingPromise;
    assert.deepEqual(result.answers, [
      { section: '存储', question: '持久化方式？', userAnswer: '本地 JSON 文件' },
    ]);
    assert.equal(store.getPendingForm('c-form-1'), undefined);
    assert.ok(store.getFormSubmission('c-form-1'));

    const emitted = await promptTool.execute(
      {
        summary: '分两阶段实施',
        referencedDocs: ['.wisher/prd.md'],
        phases: [
          { id: 'p1', phaseNumber: 1, title: 'Phase 1：骨架', goal: '建立类型与存储', prompt: '读取 .wisher/prd.md 并实现骨架' },
        ],
      },
      { callId: 'c-prompt-1', agent: { session: { id: 'wisher-1' } } },
    );
    assert.equal(emitted.cardId, 'c-prompt-1');
    assert.equal(emitted.phases.length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('workspace auto-provisioning, non-blank bootstrap, doc-card interceptor, and cross-session dispatch work end-to-end', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-session-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json'), defaultMode: 'chat' });
    const store = createWisherStateStore(config);

    const sessionsMap = new Map();
    const appendedEvents = new Map();
    const promptsSent = [];
    const pinned = [];
    const listeners = new Map();
    let seq = 0;

    const agentsMap = new Map();
    const makeSessionObj = (id, title) => {
      appendedEvents.set(id, []);
      const sessionObj = {
        id,
        header: { id, title, cwd: dir },
        surface: { nodes: [] },
        append(type, data) {
          appendedEvents.get(id).push({ type, data });
          if (type === 'user/message' || type === 'assistant/message' || type === 'tool/result') {
            this.surface.nodes.push(appendedEvents.get(id).length);
          }
        },
        appendPluginRecord(type, data) {
          appendedEvents.get(id).push({ type, data });
        },
      };
      agentsMap.set(id, { id, session: sessionObj, phase: { kind: 'idle', lastTurn: 0 } });
      return sessionObj;
    };

    const existingNormal = makeSessionObj('normal-1', '已有开发会话');
    sessionsMap.set('normal-1', existingNormal);

    const ws = {
      id: 'ws-1',
      path: dir,
      title: 'DemoProject',
      sessionIds: ['normal-1'],
    };

    const ctx = {
      sessions: { get: (id) => sessionsMap.get(id) },
      agents: { get: (id) => agentsMap.get(id) },
      workspaceRegistry: {
        archivedSessionIds: [],
        list: () => [ws],
        get: (id) => (id === 'ws-1' ? ws : undefined),
        async pinSession(sid) {
          pinned.push(sid);
        },
      },
      sessionController: {
        async create(req) {
          seq += 1;
          const sid = `sess-${seq}`;
          const s = makeSessionObj(sid, '');
          sessionsMap.set(sid, s);
          if (req.workspaceId === 'ws-1') ws.sessionIds.unshift(sid);
          return { sessionId: sid };
        },
        async rename({ sessionId, title }) {
          const s = sessionsMap.get(sessionId);
          if (s) s.header.title = title;
          return { title, seq: 1 };
        },
        async prompt(req) {
          promptsSent.push(req);
          return { accepted: true };
        },
      },
      on(ev, fn) {
        if (!listeners.has(ev)) listeners.set(ev, []);
        listeners.get(ev).push(fn);
        return () => {};
      },
    };

    const wisherSid = await ensureWorkspaceWisherSession(ctx, store, config, ws);
    assert.equal(wisherSid, 'sess-1');
    assert.equal(sessionsMap.get(wisherSid).header.title, WISHER_SESSION_TITLE);
    assert.deepEqual(pinned, ['sess-1']);

    // Verify 1-indexed non-blank bootstrap events without LLM tokens and agent.phase.lastTurn sync
    const bootEvents = appendedEvents.get(wisherSid);
    assert.deepEqual(
      bootEvents.map((e) => e.type),
      ['turn/start', 'plugin:wisher/welcome', 'turn/end'],
    );
    assert.equal(bootEvents[0].data.turn, 1);
    assert.equal(bootEvents[2].data.turn, 1);
    assert.equal(agentsMap.get(wisherSid).phase.lastTurn, 1);
    assert.equal(store.isModeLocked(wisherSid), false);

    // Calling ensure again reuses the existing Wisher session
    const secondCall = await ensureWorkspaceWisherSession(ctx, store, config, ws);
    assert.equal(secondCall, wisherSid);

    // Doc-card post-execute interceptor
    installDocCardInterceptor(ctx, store);
    const postHandlers = listeners.get('tools/post-execute') ?? [];
    assert.equal(postHandlers.length, 1);
    await postHandlers[0](
      {
        callId: 'doc-write-1',
        name: 'write',
        arguments: { file_path: join(dir, '.wisher', 'prd.md'), content: '# PRD\n\n## 目标\n- 测试' },
        agent: { session: sessionsMap.get(wisherSid) },
      },
      { operation: 'create', path: join(dir, '.wisher', 'prd.md'), before: null, after: '# PRD\n\n## 目标\n- 测试' },
      async () => ({ kind: 'accept' }),
    );
    const docEvent = appendedEvents.get(wisherSid).find((e) => e.type === DOC_CARD_EVENT_TYPE);
    assert.ok(docEvent);
    assert.equal(docEvent.data.relativePath, '.wisher/prd.md');
    assert.equal(docEvent.data.operation, 'create');

    // Mode switch preserves history
    store.setMode(wisherSid, 'copilot');
    assert.equal(store.getMode(wisherSid), 'copilot');
    assert.equal(appendedEvents.get(wisherSid).length, 4);

    // Cross-session dispatch: new session
    const d1 = await dispatchExecutionPrompt(ctx, store, {
      wisherSessionId: wisherSid,
      cardId: 'card-1',
      phaseId: 'phase-1',
      phaseTitle: 'Phase 1：骨架',
      mode: 'new-session',
      promptText: '按 .wisher/prd.md 开始搭建骨架',
    });
    assert.equal(d1.ok, true);
    assert.equal(d1.targetSessionId, 'sess-2');
    assert.equal(promptsSent[0].sessionId, 'sess-2');

    // Cross-session dispatch: existing session
    const d2 = await dispatchExecutionPrompt(ctx, store, {
      wisherSessionId: wisherSid,
      cardId: 'card-1',
      phaseId: 'phase-2',
      phaseTitle: 'Phase 2：实现',
      mode: 'existing-session',
      targetSessionId: 'normal-1',
      promptText: '继续实现核心功能',
    });
    assert.equal(d2.ok, true);
    assert.equal(d2.targetSessionId, 'normal-1');
    assert.equal(promptsSent[1].sessionId, 'normal-1');

    // Reject dispatching back to Wisher session
    await assert.rejects(() =>
      dispatchExecutionPrompt(ctx, store, {
        wisherSessionId: wisherSid,
        cardId: 'card-1',
        phaseId: 'phase-3',
        mode: 'existing-session',
        targetSessionId: wisherSid,
        promptText: 'bad',
      }),
    );

    assert.equal(store.getDispatches('card-1').length, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
