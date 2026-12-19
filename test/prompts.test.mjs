import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  WISHER_MODES,
  buildWisherSystemPrompt,
  createWisherStateStore,
  installPromptSection,
  resolveConfig,
} from '../dist/server/index.js';

test('WISHER_MODES keeps fixed left-to-right order', () => {
  assert.deepEqual(
    WISHER_MODES.map((m) => [m.id, m.label]),
    [
      ['chat', '聊天模式'],
      ['beginner', '入门模式'],
      ['copilot', '副驾模式'],
      ['architect', '架构师模式'],
    ],
  );
});

test('buildWisherSystemPrompt encodes shared iron rules and distinct mode behaviors', () => {
  const chat = buildWisherSystemPrompt('chat', { workspacePath: '/repo', workspaceTitle: 'Demo' });
  const beginner = buildWisherSystemPrompt('beginner');
  const copilot = buildWisherSystemPrompt('copilot');
  const architect = buildWisherSystemPrompt('architect');

  for (const prompt of [chat, beginner, copilot, architect]) {
    assert.match(prompt, /严禁在聊天正文中重复输出已写入 `\.md` 的全文/);
    assert.match(prompt, /严禁抢跑输出提示词/);
    assert.match(prompt, /必须主动拒绝调用 `emit_execution_prompts`/);
    assert.match(prompt, /防死循环安全阀/);
    assert.match(prompt, /先用 `glob` \/ `grep` \/ `read` 探查/);
  }

  assert.match(chat, /1\.\s*聊天模式/);
  assert.match(chat, /不要主动调用 `present_wish_form`/);
  assert.match(beginner, /2\.\s*入门模式/);
  assert.match(beginner, /禁用晦涩技术术语/);
  assert.match(copilot, /3\.\s*副驾模式/);
  assert.match(copilot, /简明利弊说明/);
  assert.match(architect, /4\.\s*架构师模式/);
  assert.match(architect, /严禁越权替用户拍板核心架构决策/);
});

test('installPromptSection returns mode-specific prompt for Wisher sessions and empty string for normal sessions', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wisher-prompt-'));
  try {
    const config = resolveConfig({ stateFilePath: join(dir, 'state.json'), defaultMode: 'chat' });
    const store = createWisherStateStore(config);
    store.registerWisherSession({
      sessionId: 'wisher-1',
      workspaceId: 'ws-1',
      workspacePath: '/repo',
    });

    let registered = null;
    const ctx = {
      systemPrompt: {
        section(def) {
          registered = def;
          return () => {};
        },
      },
    };

    installPromptSection(ctx, store);
    assert.ok(registered);
    assert.equal(registered.interpolate, false);

    // Non-wisher session gets empty string
    assert.equal(registered.text({ session: { id: 'normal-1' } }), '');

    // Wisher session starts in chat mode
    const chatText = registered.text({ session: { id: 'wisher-1' } });
    assert.match(chatText, /聊天模式/);

    // Smooth mid-conversation mode switch updates prompt dynamically
    store.setMode('wisher-1', 'architect');
    const archText = registered.text({ session: { id: 'wisher-1' } });
    assert.match(archText, /架构师模式/);
    assert.match(archText, /\/repo/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
