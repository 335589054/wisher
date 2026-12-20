import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import {
  TRIGGER_PROMPTS_USER_MESSAGE,
  createFormManager,
  createWisherStateStore,
  installWisherRoutes,
  registerWisherTools,
  resolveConfig,
} from '../dist/server/index.js';

function createMockReq(method, body) {
  const payload = body === undefined ? '' : JSON.stringify(body);
  const stream = Readable.from(payload ? [Buffer.from(payload, 'utf8')] : []);
  stream.method = method;
  return stream;
}

function createMockRes() {
  let statusCode = 0;
  let rawBody = '';
  return {
    writeHead(code) {
      statusCode = code;
    },
    end(chunk) {
      rawBody = chunk ? String(chunk) : '';
    },
    json() {
      return { statusCode, body: JSON.parse(rawBody || '{}') };
    },
  };
}

test('installWisherRoutes handles status, mode switch, form submit, trigger, and dispatch', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-routes-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json') });
    const store = createWisherStateStore(config);
    store.registerWisherSession({
      sessionId: 'wisher-1',
      workspaceId: 'ws-1',
      workspacePath: dir,
      mode: 'chat',
    });

    const routes = new Map();
    const tools = new Map();
    const promptsSent = [];
    const emitted = [];

    const ctx = {
      webServer: {
        register({ path, handler }) {
          routes.set(path, handler);
          return () => routes.delete(path);
        },
      },
      tools: {
        register(def) {
          tools.set(def.name, def);
          return () => {};
        },
      },
      sessions: {
        get: (id) => (id === 'normal-1' ? { id: 'normal-1', header: { id: 'normal-1', title: 'Dev #1' } } : undefined),
      },
      workspaceRegistry: {
        archivedSessionIds: [],
        list: () => [{ id: 'ws-1', path: dir, sessionIds: ['wisher-1', 'normal-1'] }],
      },
      sessionController: {
        async create() {
          return { sessionId: 'normal-new-1' };
        },
        async rename() {
          return { title: 'Phase 1', seq: 1 };
        },
        async prompt(req) {
          promptsSent.push(req);
          return { accepted: true };
        },
      },
      emit(ev) {
        emitted.push(ev);
      },
    };

    const formManager = createFormManager(store);
    registerWisherTools(ctx, store, formManager);
    installWisherRoutes(ctx, config, store, formManager);

    // 1. GET /api/wisher/status
    {
      const res = createMockRes();
      await routes.get('/api/wisher/status')(createMockReq('GET'), res);
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.sessions['wisher-1'].mode, 'chat');
      assert.equal(out.body.siblingSessionsByWorkspace['ws-1'].length, 1);
      assert.equal(out.body.siblingSessionsByWorkspace['ws-1'][0].sessionId, 'normal-1');
    }

    // 2. POST /api/wisher/mode (allowed before conversation starts)
    {
      const res = createMockRes();
      await routes.get('/api/wisher/mode')(
        createMockReq('POST', { sessionId: 'wisher-1', mode: 'copilot' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.record.mode, 'copilot');
      assert.equal(out.body.record.modeLocked, false);
      assert.ok(emitted.includes('system-prompt/change'));
    }

    // 3. POST /api/wisher/form/submit
    {
      const pending = tools.get('present_wish_form').execute(
        {
          title: 'HTTP Form',
          sections: [
            {
              title: 'S1',
              questions: [{ id: 'q1', type: 'text', prompt: '目标？' }],
            },
          ],
        },
        { callId: 'http-form-1', agent: { session: { id: 'wisher-1' } } },
      );

      const res = createMockRes();
      await routes.get('/api/wisher/form/submit')(
        createMockReq('POST', {
          sessionId: 'wisher-1',
          callId: 'http-form-1',
          answers: { q1: { text: '快速构建原型' } },
        }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.ok, true);
      const toolResult = await pending;
      assert.deepEqual(toolResult.answers, [
        { section: 'S1', question: '目标？', userAnswer: '快速构建原型' },
      ]);
    }

    // 4. POST /api/wisher/trigger-prompts (locks mode once conversation starts)
    {
      const res = createMockRes();
      await routes.get('/api/wisher/trigger-prompts')(
        createMockReq('POST', { sessionId: 'wisher-1' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(promptsSent[0].sessionId, 'wisher-1');
      assert.equal(promptsSent[0].content[0].text, TRIGGER_PROMPTS_USER_MESSAGE);
      assert.equal(out.body.snapshot.sessions['wisher-1'].modeLocked, true);
    }

    // 4b. POST /api/wisher/mode after conversation starts returns 409 WISHER_MODE_LOCKED
    {
      const res = createMockRes();
      await routes.get('/api/wisher/mode')(
        createMockReq('POST', { sessionId: 'wisher-1', mode: 'architect' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 409);
      assert.equal(out.body.ok, false);
      assert.equal(out.body.code, 'WISHER_MODE_LOCKED');
      assert.equal(out.body.snapshot.sessions['wisher-1'].mode, 'copilot');
    }

    // 5. POST /api/wisher/dispatch
    {
      const res = createMockRes();
      await routes.get('/api/wisher/dispatch')(
        createMockReq('POST', {
          wisherSessionId: 'wisher-1',
          cardId: 'card-http-1',
          phaseId: 'p1',
          phaseTitle: 'Phase 1',
          mode: 'new-session',
          promptText: '开始执行 Phase 1',
        }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.targetSessionId, 'normal-new-1');
      assert.equal(promptsSent[1].sessionId, 'normal-new-1');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('status and mode routes survive throwing ws.getSessionHeaders() and cycle all 4 modes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-routes-reg-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json') });
    const store = createWisherStateStore(config);
    store.registerWisherSession({
      sessionId: 'wisher-reg-1',
      workspaceId: 'ws-reg-1',
      workspacePath: dir,
      mode: 'chat',
    });

    const routes = new Map();
    const ctx = {
      webServer: {
        register({ path, handler }) {
          routes.set(path, handler);
          return () => routes.delete(path);
        },
      },
      sessions: {
        get: (id) => (id === 's-live' ? { id: 's-live', header: { id: 's-live', title: 'Live Dev' } } : undefined),
      },
      workspaceRegistry: {
        archivedSessionIds: [],
        list: () => [
          {
            id: 'ws-reg-1',
            path: dir,
            sessionIds: ['wisher-reg-1', 's-live', 's-unindexed'],
            getSessionHeaders() {
              throw new Error("workspace member 's-unindexed' has no indexed session header");
            },
          },
        ],
      },
    };

    const formManager = createFormManager(store);
    installWisherRoutes(ctx, config, store, formManager);

    // GET /api/wisher/status must succeed with 200 and safely list sibling sessions
    {
      const res = createMockRes();
      await routes.get('/api/wisher/status')(createMockReq('GET'), res);
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.sessions['wisher-reg-1'].mode, 'chat');
      const siblings = out.body.siblingSessionsByWorkspace['ws-reg-1'];
      assert.equal(siblings.length, 2);
      assert.equal(siblings[0].title, 'Live Dev');
      assert.match(siblings[1].title, /^会话 s-uninde/);
    }

    // POST /api/wisher/mode must succeed across all 4 modes sequentially when unlocked
    for (const nextMode of ['beginner', 'copilot', 'architect', 'chat']) {
      const res = createMockRes();
      await routes.get('/api/wisher/mode')(
        createMockReq('POST', { sessionId: 'wisher-reg-1', mode: nextMode }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.ok, true);
      assert.equal(out.body.record.mode, nextMode);
      assert.equal(out.body.snapshot.sessions['wisher-reg-1'].mode, nextMode);
    }

    // Once session has a live surface message node, mode locks automatically and rejects changes with 409
    ctx.sessions.get = (id) =>
      id === 'wisher-reg-1'
        ? { id: 'wisher-reg-1', surface: { nodes: [1] } }
        : (id === 's-live' ? { id: 's-live', header: { id: 's-live', title: 'Live Dev' } } : undefined);
    {
      const res = createMockRes();
      await routes.get('/api/wisher/mode')(
        createMockReq('POST', { sessionId: 'wisher-reg-1', mode: 'architect' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 409);
      assert.equal(out.body.code, 'WISHER_MODE_LOCKED');
      assert.equal(out.body.snapshot.sessions['wisher-reg-1'].mode, 'chat');
      assert.equal(out.body.snapshot.sessions['wisher-reg-1'].modeLocked, true);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('v0.2 defaults to manual opt-in and supports permission, prompt-style, and disable+delete routes', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-v02-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json') });
    assert.equal(config.autoProvisionSessions, false);
    assert.equal(config.defaultPermissionMode, 'read-only');
    assert.equal(config.defaultPromptStyle, 'default');

    // Create a fake DSH session log directory on disk to prove /disable deletes it
    const sessionsRoot = join(dir, 'sessions');
    const fakeSessionDir = join(sessionsRoot, '--C-demo-proj--', 'session-wisher-del-1');
    mkdirSync(fakeSessionDir, { recursive: true });
    writeFileSync(join(fakeSessionDir, 'session.v4.jsonl.zst'), 'fake-log', 'utf8');

    const store = createWisherStateStore(config);
    store.registerWisherSession({
      sessionId: 'session-wisher-del-1',
      workspaceId: 'ws-del-1',
      workspacePath: dir,
      mode: 'chat',
    });

    const detached = [];
    const archived = [];
    const stopped = [];
    const appended = [];
    const promptsSent = [];

    const routes = new Map();
    const ctx = {
      webServer: {
        register({ path, handler }) {
          routes.set(path, handler);
          return () => routes.delete(path);
        },
      },
      sessions: {
        get: (id) =>
          id === 'session-wisher-del-1'
            ? { id, append: (type, data) => appended.push({ type, data }) }
            : undefined,
      },
      agents: {
        get: (id) =>
          id === 'session-wisher-del-1'
            ? { stop: async () => stopped.push(id) }
            : undefined,
      },
      workspaceRegistry: {
        archivedSessionIds: [],
        get: (wid) =>
          wid === 'ws-del-1'
            ? {
                id: 'ws-del-1',
                path: dir,
                sessionIds: ['session-wisher-del-1'],
                detachSession: async (sid) => detached.push(sid),
              }
            : undefined,
        archiveSession: async (sid) => archived.push(sid),
        list: () => [{ id: 'ws-del-1', path: dir, sessionIds: [] }],
      },
      sessionController: {
        async prompt(req) {
          promptsSent.push(req);
          return { accepted: true };
        },
      },
      emit() {},
    };

    const formManager = createFormManager(store);
    installWisherRoutes(ctx, config, store, formManager);

    // 1. POST /api/wisher/permission
    {
      const res = createMockRes();
      await routes.get('/api/wisher/permission')(
        createMockReq('POST', { sessionId: 'session-wisher-del-1', permissionMode: 'workspace-write' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.record.permissionMode, 'workspace-write');
      assert.equal(out.body.snapshot.sessions['session-wisher-del-1'].permissionMode, 'workspace-write');
      assert.equal(appended[0].type, 'sandbox/mode');
      assert.equal(appended[0].data.mode, 'workspace-write');
    }

    // 2. POST /api/wisher/prompt-style
    {
      const res = createMockRes();
      await routes.get('/api/wisher/prompt-style')(
        createMockReq('POST', { sessionId: 'session-wisher-del-1', promptStyle: 'concise' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.record.promptStyle, 'concise');
      assert.equal(out.body.snapshot.sessions['session-wisher-del-1'].promptStyle, 'concise');
    }

    // 3. trigger-prompts respects concise promptStyle
    {
      const res = createMockRes();
      await routes.get('/api/wisher/trigger-prompts')(
        createMockReq('POST', { sessionId: 'session-wisher-del-1' }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.match(promptsSent[0].content[0].text, /关键阻断项/);
      assert.match(promptsSent[0].content[0].text, /模型可能犹豫的细节/);
    }

    // 4. POST /api/wisher/disable stops, archives, detaches, deletes session dir, clears store
    {
      assert.equal(existsSync(fakeSessionDir), true);
      const res = createMockRes();
      await routes.get('/api/wisher/disable')(
        createMockReq('POST', { workspaceId: 'ws-del-1', sessionsRoot }),
        res,
      );
      const out = res.json();
      assert.equal(out.statusCode, 200);
      assert.equal(out.body.ok, true);
      assert.deepEqual(stopped, ['session-wisher-del-1']);
      assert.deepEqual(archived, ['session-wisher-del-1']);
      assert.deepEqual(detached, ['session-wisher-del-1']);
      assert.equal(existsSync(fakeSessionDir), false);
      assert.equal(out.body.snapshot.sessions['session-wisher-del-1'], undefined);
      assert.equal(out.body.snapshot.workspaceToSession['ws-del-1'], undefined);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
