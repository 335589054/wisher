import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createWisherStateStore,
  evaluateWisherToolCall,
  installToolGuard,
  registerWisherTools,
  createFormManager,
  resolveConfig,
} from '../dist/server/index.js';

test('evaluateWisherToolCall enforces read-only + .md-only allowlist', () => {
  const opts = { workspaceRoot: 'C:\\repo\\app', restrictToWorkspace: true };

  // Read-only tools allowed
  for (const name of ['read', 'read_image', 'glob', 'grep', 'web_search', 'web_fetch', 'session_search']) {
    assert.equal(evaluateWisherToolCall(name, {}, opts).allowed, true, `expected ${name} allowed`);
  }

  // Wisher custom tools allowed
  assert.equal(evaluateWisherToolCall('present_wish_form', {}, opts).allowed, true);
  assert.equal(evaluateWisherToolCall('emit_execution_prompts', {}, opts).allowed, true);

  // .md writes allowed inside workspace
  assert.equal(evaluateWisherToolCall('write', { file_path: '.wisher/prd.md', content: '# Hi' }, opts).allowed, true);
  assert.equal(evaluateWisherToolCall('edit', { file_path: 'C:\\repo\\app\\docs\\SPEC.MD' }, opts).allowed, true);

  // Non-.md writes 100% blocked
  for (const badPath of ['src/index.ts', 'package.json', '.wisher/prd.mdx', 'README.md.bak', '.md', 'docs/']) {
    const vWrite = evaluateWisherToolCall('write', { file_path: badPath }, opts);
    assert.equal(vWrite.allowed, false, `expected write(${badPath}) blocked`);
    const vEdit = evaluateWisherToolCall('edit', { file_path: badPath }, opts);
    assert.equal(vEdit.allowed, false, `expected edit(${badPath}) blocked`);
  }

  // Path traversal outside workspace blocked even for .md
  const outside = evaluateWisherToolCall('write', { file_path: '..\\secret.md' }, opts);
  assert.equal(outside.allowed, false);
  const absOutside = evaluateWisherToolCall('write', { file_path: 'D:\\other\\plan.md' }, opts);
  assert.equal(absOutside.allowed, false);

  // apply_patch allows all-.md patch, blocks mixed/non-.md/empty patch
  assert.equal(
    evaluateWisherToolCall(
      'apply_patch',
      {
        input: [
          '*** Begin Patch',
          '*** Add File: .wisher/a.md',
          '+hello',
          '*** Update File: .wisher/b.md',
          '@@',
          '+world',
          '*** End Patch',
        ].join('\n'),
      },
      opts,
    ).allowed,
    true,
  );
  assert.equal(
    evaluateWisherToolCall(
      'apply_patch',
      {
        input: [
          '*** Begin Patch',
          '*** Add File: .wisher/a.md',
          '+hello',
          '*** Update File: src/app.ts',
          '@@',
          '+bad',
          '*** End Patch',
        ].join('\n'),
      },
      opts,
    ).allowed,
    false,
  );
  assert.equal(evaluateWisherToolCall('apply_patch', { input: 'malformed' }, opts).allowed, false);

  // str_replace_editor allows view on any file, mutations only on .md
  assert.equal(evaluateWisherToolCall('str_replace_editor', { command: 'view', path: 'src/app.ts' }, opts).allowed, true);
  assert.equal(evaluateWisherToolCall('str_replace_editor', { command: 'create', path: '.wisher/plan.md' }, opts).allowed, true);
  assert.equal(evaluateWisherToolCall('str_replace_editor', { command: 'str_replace', path: 'src/app.ts' }, opts).allowed, false);

  // Shell & mutation/side-effect tools 100% blocked
  for (const blocked of ['bash', 'pwsh', 'terminal_open', 'terminal_send', 'session_send_message', 'document_convert', 'ralph']) {
    const v = evaluateWisherToolCall(blocked, {}, opts);
    assert.equal(v.allowed, false, `expected ${blocked} blocked`);
  }
});

test('installToolGuard enforces pre-execute denial for Wisher and hides custom tools from non-Wisher sessions', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-guard-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json') });
    const store = createWisherStateStore(config);
    store.registerWisherSession({
      sessionId: 'wisher-1',
      workspaceId: 'ws-1',
      workspacePath: dir,
    });

    const registeredTools = new Map();
    const listeners = new Map();
    const guards = [];

    const rawTools = {
      register(def) {
        registeredTools.set(def.name, def);
        return () => registeredTools.delete(def.name);
      },
      guard(fn) {
        guards.push(fn);
        return () => {};
      },
      selectRoot() {
        return {
          get: (name) => registeredTools.get(name),
          getAll: () => Array.from(registeredTools.values()),
        };
      },
    };
    registeredTools.set('read', { name: 'read' });
    registeredTools.set('write', { name: 'write' });
    registeredTools.set('bash', { name: 'bash' });

    const ctx = {
      tools: rawTools,
      on(event, fn) {
        if (!listeners.has(event)) listeners.set(event, []);
        listeners.get(event).push(fn);
        return () => {};
      },
      emit() {},
    };

    const formManager = createFormManager(store);
    registerWisherTools(ctx, store, formManager);
    installToolGuard(ctx, config, store);

    // Custom tools visible only to Wisher session
    const wisherRoot = rawTools.selectRoot({ session: { id: 'wisher-1' } });
    assert.ok(wisherRoot.get('present_wish_form'));
    assert.ok(wisherRoot.get('emit_execution_prompts'));

    const normalRoot = rawTools.selectRoot({ session: { id: 'normal-1' } });
    assert.equal(normalRoot.get('present_wish_form'), undefined);
    assert.equal(normalRoot.get('emit_execution_prompts'), undefined);
    assert.equal(normalRoot.getAll().some((t) => t.name === 'present_wish_form'), false);
    assert.ok(normalRoot.get('write'));

    // Pre-execute hook behavior
    const preHandlers = listeners.get('tools/pre-execute') ?? [];
    assert.equal(preHandlers.length, 1);
    const runPre = (exec) => preHandlers[0](exec, async () => ({ kind: 'allow' }));

    const denyTs = await runPre({
      name: 'write',
      arguments: { file_path: join(dir, 'index.ts'), content: 'x' },
      agent: { session: { id: 'wisher-1' } },
    });
    assert.equal(denyTs.kind, 'deny');
    assert.equal(denyTs.info.code, 'WISHER_NON_MD_WRITE_BLOCKED');

    const denyBash = await runPre({
      name: 'bash',
      arguments: { command: 'rm -rf .' },
      agent: { session: { id: 'wisher-1' } },
    });
    assert.equal(denyBash.kind, 'deny');

    const allowMd = await runPre({
      name: 'write',
      arguments: { file_path: join(dir, '.wisher', 'prd.md'), content: '# PRD' },
      agent: { session: { id: 'wisher-1' } },
    });
    assert.equal(allowMd.kind, 'allow');

    // Non-wisher session can run bash and write .ts freely
    const allowNormalTs = await runPre({
      name: 'write',
      arguments: { file_path: join(dir, 'index.ts'), content: 'export const a = 1;' },
      agent: { session: { id: 'normal-1' } },
    });
    assert.equal(allowNormalTs.kind, 'allow');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
