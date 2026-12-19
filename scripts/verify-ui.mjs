import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const CLIENT_BUNDLE_PATH = join(ROOT, 'dist', 'client.js');

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return null;
}

function createHarnessHtml() {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Wisher UI Verification Harness</title>
  <style>
    body {
      margin: 0;
      padding: 20px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }
    .shell {
      max-width: 1120px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      gap: 16px;
    }
    .sidebar {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 12px;
      min-width: 0;
    }
    .sidebar-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      padding: 8px;
      border-radius: 8px;
      background: #f5f3ff;
      border: 1px solid #ddd6fe;
    }
    .main {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .header-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .composer-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px solid #e2e8f0;
    }
  </style>
</head>
<body>
  <div id="root"></div>

  <script>
    // Minimal CJS module shim matching DSH client runtime for React + ReactDOM
    window.__ShimModules__ = {};
    window.__ModuleLoader__ = {
      loaded: null,
      load(mod) {
        this.loaded = mod;
      },
    };
  </script>
  <script src="/vendor/react-bundle.js"></script>
  <script>
    const React = window.__ShimModules__['react'];
    const ReactDOMClient = window.__ShimModules__['react-dom'];

    const script = document.createElement('script');
    script.src = '/dist/client.js';
    script.onload = () => {
      const mod = window.__ModuleLoader__.loaded;
      const pluginExports = mod.factory((id) => {
        if (window.__ShimModules__[id]) return window.__ShimModules__[id];
        throw new Error('Unknown module: ' + id);
      });

      const slots = new Map();
      const slotApi = {
        inject(_name, fn) { return fn(); },
        register(meta, Comp) {
          const key = meta.key ? meta.name + ':' + meta.key : meta.name;
          slots.set(key, Comp);
          return () => slots.delete(key);
        },
      };
      const events = [];
      const openedSessions = [];
      window.__WisherTestNavigated__ = openedSessions;

      const ctx = {
        slots: slotApi,
        uiConversation: {
          events: {
            register(def) {
              events.push(def);
              return () => {};
            },
          },
        },
        uiWorkspace: {
          openSession(sid) {
            openedSessions.push(sid);
          },
        },
        effect() {},
        get(name) { return this[name]; },
      };

      pluginExports.apply(ctx);

      const SidebarLeading = slots.get('sidebar.session.row.leading');
      const SidebarTrailing = slots.get('sidebar.session.row.trailing');
      const SidebarHover = slots.get('sidebar.session.row.hover');
      const ModeSwitcher = slots.get('conversation.session.header.utilities');
      const TriggerBtn = slots.get('conversation.input.right');
      const WishFormCard = slots.get('tool.call.toolview:present_wish_form');
      const PromptHandoffCard = slots.get('tool.call.toolview:emit_execution_prompts');
      const MarkdownDocCard = slots.get('conversation.chat.node:wisher-doc-card');
      const WisherWelcomeCard = slots.get('conversation.chat.node:wisher-welcome');

      function App() {
        return React.createElement('div', { className: 'shell' },
          React.createElement('aside', { className: 'sidebar' },
            React.createElement('div', { className: 'sidebar-row' },
              React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: '6px' } },
                React.createElement(SidebarLeading, { sessionId: 'wisher-1' }),
                React.createElement('strong', null, 'Wisher'),
              ),
              React.createElement(SidebarTrailing, { sessionId: 'wisher-1' }),
            ),
            React.createElement(SidebarHover, { sessionId: 'wisher-1' }),
          ),
          React.createElement('main', { className: 'main' },
            React.createElement('div', { className: 'header-bar' },
              React.createElement('strong', null, 'Wisher 规划空间'),
              React.createElement(ModeSwitcher, { sessionId: 'wisher-1' }),
            ),
            React.createElement(WisherWelcomeCard, {
              node: {
                data: {
                  sessionId: 'wisher-1',
                  workspaceId: 'ws-1',
                  workspaceTitle: 'WisherDemo',
                  workspacePath: 'C:/repo',
                  defaultMode: 'chat',
                  createdAt: new Date().toISOString(),
                },
              },
            }),
            React.createElement(WishFormCard, {
              callId: 'call-form-1',
              sessionId: 'wisher-1',
              block: {
                callId: 'call-form-1',
                args: {
                  title: '架构边界澄清表单',
                  description: '请逐题确认关键设计边界',
                  sections: [
                    {
                      id: 's1',
                      title: '存储与并发',
                      questions: [
                        {
                          id: 'q1',
                          type: 'single',
                          prompt: '状态持久化介质？',
                          options: [
                            { value: 'json', label: '本地 JSON 原子文件', hint: '零依赖' },
                            { value: 'sqlite', label: 'SQLite', hint: '支持复杂查询' },
                          ],
                        },
                        {
                          id: 'q2',
                          type: 'multi',
                          prompt: '需要支持的导出格式？',
                          options: [
                            { value: 'md', label: 'Markdown' },
                            { value: 'json', label: 'JSON' },
                          ],
                        },
                      ],
                    },
                    {
                      id: 's2',
                      title: '验收底线',
                      questions: [
                        {
                          id: 'q3',
                          type: 'text',
                          prompt: '性能要求',
                          multiline: true,
                        },
                      ],
                    },
                  ],
                },
              },
            }),
            React.createElement(MarkdownDocCard, {
              node: {
                data: {
                  callId: 'doc-1',
                  toolName: 'write',
                  filePath: 'C:/repo/.wisher/prd.md',
                  relativePath: '.wisher/prd.md',
                  operation: 'create',
                  content: '# 产品蓝图\\n\\n## 核心模块\\n- 模块 A\\n- 模块 B\\n\\n| 模块 | 职责 |\\n| --- | --- |\\n| Core | 状态管理 |\\n\\n\`\`\`ts\\nexport const ready = true;\\n\`\`\`',
                  lineCount: 11,
                  charCount: 105,
                  updatedAt: new Date().toISOString(),
                },
              },
            }),
            React.createElement(PromptHandoffCard, {
              callId: 'call-prompts-1',
              sessionId: 'wisher-1',
              block: {
                callId: 'call-prompts-1',
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify({
                      cardId: 'call-prompts-1',
                      summary: '分阶段实施蓝图，优先引用 .wisher/prd.md',
                      referencedDocs: ['.wisher/prd.md'],
                      assumptions: ['忽略暂未确认的第三方统计开关，默认关闭'],
                      phases: [
                        {
                          id: 'phase-1',
                          phaseNumber: 1,
                          title: 'Phase 1：骨架与契约 + 单测',
                          goal: '搭建目录、类型定义与核心单元测试',
                          prompt: '请阅读 .wisher/prd.md 并完成 Phase 1 实现。',
                          verifyCommand: 'pnpm test',
                        },
                        {
                          id: 'phase-2',
                          phaseNumber: 2,
                          title: 'Phase 2：UI 卡片与联调',
                          goal: '完成前端卡片渲染与端到端验收',
                          prompt: '基于 Phase 1 成果继续实现 UI 卡片。',
                          verifyCommand: 'pnpm run verify:ui',
                        },
                      ],
                    }),
                  },
                ],
              },
            }),
            React.createElement('div', { className: 'composer-bar' },
              React.createElement('span', { style: { fontSize: '12px', color: '#64748b' } }, '输入区右侧插槽预览'),
              React.createElement(TriggerBtn, { sessionId: 'wisher-1' }),
            ),
          ),
        );
      }

      const root = ReactDOMClient.createRoot(document.getElementById('root'));
      root.render(React.createElement(App));
      window.__WISHER_MOUNTED__ = true;
    };
    document.head.appendChild(script);
  </script>
</body>
</html>`;
}

// Bundle react & react-dom/client together as a single browser IIFE so they share one React instance
async function buildBrowserVendorBundle() {
  const esbuild = (await import('esbuild')).default;
  const res = await esbuild.build({
    stdin: {
      contents: `
        import * as React from 'react';
        import * as ReactDOM from 'react-dom';
        import * as ReactDOMClient from 'react-dom/client';
        window.__ShimModules__['react'] = React;
        window.__ShimModules__['react-dom'] = { ...ReactDOM, ...ReactDOMClient };
      `,
      resolveDir: ROOT,
      loader: 'js',
    },
    bundle: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  return res.outputFiles[0].text;
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageErrors = [];
  }

  async connect() {
    await new Promise((resolveOpen, rejectOpen) => {
      this.ws.addEventListener('open', resolveOpen, { once: true });
      this.ws.addEventListener('error', rejectOpen, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve: res, reject: rej } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
        else res(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params?.type === 'error') {
        this.consoleErrors.push(JSON.stringify(msg.params.args));
      } else if (msg.method === 'Runtime.exceptionThrown') {
        this.pageErrors.push(JSON.stringify(msg.params.exceptionDetails));
      }
    });
    await this.send('Runtime.enable');
    await this.send('Page.enable');
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolveRes, rejectRej) => {
      this.pending.set(id, { resolve: resolveRes, reject: rejectRej });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Browser eval exception: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function run() {
  assert.ok(existsSync(CLIENT_BUNDLE_PATH), 'dist/client.js missing; run build first');
  const browserPath = findBrowserExecutable();
  assert.ok(browserPath, 'Microsoft Edge or Google Chrome executable not found for real-browser verification');

  const vendorBundleJs = await buildBrowserVendorBundle();
  const clientJs = readFileSync(CLIENT_BUNDLE_PATH, 'utf8');
  const html = createHarnessHtml();

  let mockState = {
    enabled: true,
    defaultMode: 'chat',
    apiPrefix: '/api/wisher',
    sessions: {
      'wisher-1': {
        sessionId: 'wisher-1',
        workspaceId: 'ws-1',
        workspacePath: 'C:/repo',
        mode: 'chat',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    },
    workspaceToSession: { 'ws-1': 'wisher-1' },
    pendingForms: {},
    submittedForms: {},
    dispatches: {},
    siblingSessionsByWorkspace: {
      'ws-1': [
        { sessionId: 'normal-1', workspaceId: 'ws-1', title: '已有开发会话 #1', updatedAt: '', blank: false, running: false },
      ],
    },
  };

  const server = createServer(async (req, res) => {
    const url = req.url || '/';
    if (url === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(html);
      return;
    }
    if (url === '/dist/client.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(clientJs);
      return;
    }
    if (url === '/vendor/react-bundle.js') {
      res.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8' });
      res.end(vendorBundleJs);
      return;
    }
    if (url === '/api/wisher/status') {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(mockState));
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};

    if (url === '/api/wisher/mode') {
      const rec = mockState.sessions[body.sessionId];
      if (rec?.modeLocked) {
        res.writeHead(409, { 'content-type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, code: 'WISHER_MODE_LOCKED', error: '当前会话已发送对话，Wisher 模式已锁定，无法修改。', snapshot: mockState }));
        return;
      }
      rec.mode = body.mode;
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, record: rec, snapshot: mockState }));
      return;
    }
    if (url === '/api/wisher/form/submit') {
      const result = {
        formId: body.callId,
        formTitle: '架构边界澄清表单',
        submittedAt: new Date().toISOString(),
        answers: [
          { section: '存储与并发', question: '状态持久化介质？', userAnswer: '本地 JSON 原子文件' },
          { section: '存储与并发', question: '需要支持的导出格式？', userAnswer: ['Markdown', '自研二进制格式'] },
          { section: '验收底线', question: '性能要求', userAnswer: '首屏渲染小于 100ms' },
        ],
      };
      mockState.submittedForms[body.callId] = result;
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, result, snapshot: mockState }));
      return;
    }
    if (url === '/api/wisher/dispatch') {
      const key = `${body.cardId}:${body.phaseId}`;
      const rec = {
        id: `disp-${Date.now()}`,
        cardId: body.cardId,
        phaseId: body.phaseId,
        phaseTitle: body.phaseTitle,
        mode: body.mode,
        targetSessionId: body.mode === 'new-session' ? 'normal-new-1' : body.targetSessionId,
        targetSessionTitle: body.mode === 'new-session' ? body.phaseTitle : '已有开发会话 #1',
        dispatchedAt: new Date().toISOString(),
      };
      mockState.dispatches[key] = [...(mockState.dispatches[key] || []), rec];
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, dispatchRecord: rec, snapshot: mockState }));
      return;
    }
    if (url === '/api/wisher/trigger-prompts') {
      if (mockState.sessions[body.sessionId]) {
        mockState.sessions[body.sessionId].modeLocked = true;
      }
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, snapshot: mockState }));
      return;
    }
    res.writeHead(404);
    res.end('Not Found');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const userDataDir = mkdtempSync(join(tmpdir(), 'wisher-cdp-'));
  const debugPort = 9333 + (process.pid % 500);

  const browser = spawn(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      `http://127.0.0.1:${port}/`,
    ],
    { stdio: 'ignore' },
  );

  let cdp;
  try {
    // Wait for CDP endpoint
    let wsUrl;
    for (let i = 0; i < 40; i++) {
      try {
        const listRes = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
        const targets = await listRes.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          wsUrl = page.webSocketDebuggerUrl;
          break;
        }
      } catch {
        // wait
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    assert.ok(wsUrl, 'Failed to connect to headless browser CDP');

    cdp = new CdpClient(wsUrl);
    await cdp.connect();

    // Wait for app mount
    let mounted = false;
    for (let i = 0; i < 40; i++) {
      mounted = Boolean(await cdp.eval('Boolean(window.__WISHER_MOUNTED__ && document.querySelector("[data-wisher-mode-switcher]"))'));
      if (mounted) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!mounted) {
      const domHtml = await cdp.eval('document.body.innerHTML');
      throw new Error(`App did not mount. consoleErrors=${JSON.stringify(cdp.consoleErrors)} pageErrors=${JSON.stringify(cdp.pageErrors)} body=${domHtml.slice(0, 300)}`);
    }

    // 1. Verify viewport overflow & SVG fill="none" at 1280x800 and 1440x900
    for (const [w, h] of [[1280, 800], [1440, 900]]) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await new Promise((r) => setTimeout(r, 80));
      const layoutCheck = await cdp.eval(`(() => {
        const doc = document.documentElement;
        const svgs = Array.from(document.querySelectorAll('svg'));
        const badSvgs = svgs.filter(s => s.getAttribute('stroke') && s.getAttribute('fill') !== 'none');
        return {
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
          svgCount: svgs.length,
          badSvgCount: badSvgs.length,
        };
      })()`);
      assert.ok(
        layoutCheck.scrollWidth <= layoutCheck.clientWidth,
        `Horizontal overflow at ${w}x${h}: scrollWidth=${layoutCheck.scrollWidth} > clientWidth=${layoutCheck.clientWidth}`,
      );
      assert.ok(layoutCheck.svgCount > 0, 'Expected stroke SVG icons to render');
      assert.equal(layoutCheck.badSvgCount, 0, 'All stroke SVGs must explicitly set fill="none"');
    }

    // 2. Verify top-right is a read-only current-mode display (no switcher buttons) and welcome card switches before first message, then locks after conversation starts
    const headerAudit = await cdp.eval(`(() => {
      const hdr = document.querySelector('[data-wisher-mode-switcher]');
      return {
        isDisplay: hdr.getAttribute('data-wisher-mode-display'),
        switcherBtnCount: hdr.querySelectorAll('button').length,
        pillText: hdr.querySelector('[data-wisher-current-mode-pill]').textContent,
        locked: hdr.getAttribute('data-wisher-mode-locked'),
      };
    })()`);
    assert.equal(headerAudit.isDisplay, 'true');
    assert.equal(headerAudit.switcherBtnCount, 0, 'Top-right header must only display current mode without switch buttons');
    assert.equal(headerAudit.pillText, '聊天模式');
    assert.equal(headerAudit.locked, 'false');

    const welcomeModeOrder = await cdp.eval(`Array.from(document.querySelectorAll('[data-wisher-welcome-mode-btn]')).map(b => b.getAttribute('data-wisher-welcome-mode-btn'))`);
    assert.deepEqual(welcomeModeOrder, ['chat', 'beginner', 'copilot', 'architect']);

    await cdp.eval(`document.querySelector('[data-wisher-welcome-mode-btn="architect"]').click()`);
    await new Promise((r) => setTimeout(r, 120));
    const currentMode = await cdp.eval(`document.querySelector('[data-wisher-mode-switcher]').getAttribute('data-wisher-current-mode')`);
    assert.equal(currentMode, 'architect');
    const updatedPillText = await cdp.eval(`document.querySelector('[data-wisher-current-mode-pill]').textContent`);
    assert.equal(updatedPillText, '架构师模式');

    // 3. Verify WishFormCard anti-laziness & interactive submission -> locked summary
    const formAudit = await cdp.eval(`(() => {
      const form = document.querySelector('[data-wisher-form-card="active"]');
      const checkedInputs = form.querySelectorAll('input:checked').length;
      const customOptions = form.querySelectorAll('[data-wisher-option="__wisher_custom__"]').length;
      const allBtnTexts = Array.from(form.querySelectorAll('button')).map(b => b.textContent);
      return { checkedInputs, customOptions, allBtnTexts };
    })()`);
    assert.equal(formAudit.checkedInputs, 0, 'Form must have 0 pre-checked options');
    assert.equal(formAudit.customOptions, 2, 'Every single/multi question must include 自定义填写（其他）');
    assert.equal(
      formAudit.allBtnTexts.some((t) => /一键|跳过|推荐/.test(t)),
      false,
      'Must NOT have one-click recommend/skip buttons',
    );

    // Fill Step 1 + Step 2 and submit
    await cdp.eval(`(() => {
      document.querySelector('[data-wisher-question="q1"] [data-wisher-option="json"] input').click();
      document.querySelector('[data-wisher-question="q2"] [data-wisher-option="md"] input').click();
      document.querySelector('[data-wisher-question="q2"] [data-wisher-option="__wisher_custom__"] input').click();
    })()`);
    await new Promise((r) => setTimeout(r, 60));
    await cdp.eval(`(() => {
      const customInp = document.querySelector('[data-wisher-custom-input="q2"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(customInp, '自研二进制格式');
      customInp.dispatchEvent(new Event('input', { bubbles: true }));
      const tabs = document.querySelectorAll('.wisher-step-tab');
      tabs[1].click();
    })()`);
    await new Promise((r) => setTimeout(r, 60));
    await cdp.eval(`(() => {
      const ta = document.querySelector('[data-wisher-question="q3"] textarea');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ta, '首屏渲染小于 100ms');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('[data-wisher-form-submit]').click();
    })()`);
    await new Promise((r) => setTimeout(r, 150));
    const submittedState = await cdp.eval(`Boolean(document.querySelector('[data-wisher-form-card="submitted"]'))`);
    assert.equal(submittedState, true, 'Submitted form must lock into read-only summary card');

    // 4. Verify MarkdownDocCard preview/source & collapse
    await cdp.eval(`document.querySelector('[data-wisher-doc-toggle-view]').click()`);
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(await cdp.eval(`Boolean(document.querySelector('[data-wisher-doc-source]'))`), true);
    await cdp.eval(`document.querySelector('[data-wisher-doc-collapse]').click()`);
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(await cdp.eval(`Boolean(document.querySelector('[data-wisher-doc-source]'))`), false);

    // 5. Verify PromptHandoffCard in-place edit, dropdown occlusion check, dispatch & session jump
    await cdp.eval(`(() => {
      const ed = document.querySelector('[data-wisher-prompt-editor="phase-1"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
      setter.call(ed, '微调后的 Phase 1 执行提示词');
      ed.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('[data-wisher-dispatch-existing-btn="phase-1"]').click();
    })()`);
    await new Promise((r) => setTimeout(r, 80));

    const dropdownRect = await cdp.eval(`(() => {
      const menu = document.querySelector('[data-wisher-dropdown-menu="phase-1"]');
      if (!menu) return null;
      const r = menu.getBoundingClientRect();
      return { width: r.width, height: r.height, right: r.right, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight };
    })()`);
    assert.ok(dropdownRect && dropdownRect.width > 100 && dropdownRect.height > 20, 'Dropdown must render cleanly without clipping');
    assert.ok(dropdownRect.right <= dropdownRect.vw, 'Dropdown must not overflow right edge');

    await cdp.eval(`document.querySelector('[data-wisher-target-session="normal-1"]').click()`);
    await new Promise((r) => setTimeout(r, 120));
    await cdp.eval(`document.querySelector('[data-wisher-dispatch-new="phase-2"]').click()`);
    await new Promise((r) => setTimeout(r, 120));
    await cdp.eval(`document.querySelector('[data-wisher-jump-session="normal-1"]').click()`);

    const jumped = await cdp.eval(`window.__WisherTestNavigated__`);
    assert.deepEqual(jumped, ['normal-1']);

    // 6. Verify sending conversation locks Wisher mode on both welcome card & top-right header display
    await cdp.eval(`document.querySelector('[data-wisher-trigger-prompts]').click()`);
    await new Promise((r) => setTimeout(r, 150));
    const lockedCheck = await cdp.eval(`(() => {
      const hdr = document.querySelector('[data-wisher-mode-switcher]');
      const welcome = document.querySelector('[data-wisher-welcome-card]');
      const btns = Array.from(welcome.querySelectorAll('[data-wisher-welcome-mode-btn]'));
      return {
        hdrLocked: hdr.getAttribute('data-wisher-mode-locked'),
        welcomeLocked: welcome.getAttribute('data-wisher-welcome-locked'),
        allDisabled: btns.every(b => b.disabled),
        hasLockBadge: Boolean(welcome.querySelector('[data-wisher-welcome-lock-badge]')),
      };
    })()`);
    assert.equal(lockedCheck.hdrLocked, 'true');
    assert.equal(lockedCheck.welcomeLocked, 'true');
    assert.equal(lockedCheck.allDisabled, true, 'All welcome mode buttons must be disabled once conversation starts');
    assert.equal(lockedCheck.hasLockBadge, true);

    await cdp.eval(`document.querySelector('[data-wisher-welcome-mode-btn="chat"]').click()`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(
      await cdp.eval(`document.querySelector('[data-wisher-mode-switcher]').getAttribute('data-wisher-current-mode')`),
      'architect',
      'Locked Wisher mode must remain unchanged after click attempt',
    );

    assert.deepEqual(cdp.consoleErrors, [], `Console errors observed: ${cdp.consoleErrors.join('; ')}`);
    assert.deepEqual(cdp.pageErrors, [], `Page errors observed: ${cdp.pageErrors.join('; ')}`);

    console.log('[verify:ui] All real-browser UI, SVG, layout, and interactive checks passed (0 console errors, 0 overflow).');
  } finally {
    cdp?.close();
    try {
      browser.kill('SIGKILL');
    } catch {
      // ignore
    }
    server.close();
    await new Promise((r) => setTimeout(r, 250));
    try {
      rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      // ignore Windows temp dir lock
    }
  }
}

run().catch((err) => {
  console.error('[verify:ui] FAILED:', err);
  process.exit(1);
});
