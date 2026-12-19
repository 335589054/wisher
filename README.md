# Wisher (`dsh-wisher`)

> 开工前先想清楚，消灭长线推理模型的“猜谜式 Token 空转”。

**Wisher** 是一个面向 **DeepSeek Harness (DSH)** 的高内聚、低耦合提示词工程与项目蓝图插件。启用后，每个项目都会自动挂载一个置顶的专属规划会话 **`Wisher`**（带「仅规划 / 只写文档」标识），通过多轮沟通与动态表单引导思考、落盘 `.wisher/*.md` 开发文档，并在需求完备后生成可分阶段派发至**独立短上下文会话**的执行提示词卡片。

## 核心能力

- **项目专属规划舱与四模式切换**：
  1. **`聊天模式`**：慢节奏苏格拉底式对话，每次 1~2 个引导性问题，不主动甩大表单；
  2. **`入门模式`**：禁用晦涩技术术语，以生活场景与预期体验对齐，模型承担较高技术自主性；
  3. **`副驾模式`**：共创式对齐功能边界、技术选型与数据结构，表单附简明利弊说明；
  4. **`架构师模式`**：高密度工程对齐目录/环境变量、接口 Schema、并发边界与验收标准。
  - 欢迎阶段可自由切换模式；**发送首条对话后自动锁定**，避免规划中途契约漂移。
- **工具层硬拦截中间件（Tool Guard）**：
  - 仅对 Wisher 会话生效，绝不只靠 System Prompt 约束；
  - **放行**：宿主只读探查工具（`read`/`glob`/`grep`）、仅限 `.md` 后缀的文档写入/编辑、专用交互工具（`present_wish_form`、`emit_execution_prompts`）；
  - **强制拦截**：任何非 `.md` 代码写入或 Shell/终端修改命令直接返回结构化错误提示。
- **反偷懒动态交互表单（`WishFormCard`）**：
  - 支持单选 / 多选 / 文本与自动分组折叠或分步页签（Step 1 / 2 / ...）；
  - **零预勾选、无“一键默认 / 一键跳过”按钮**；所有选择题强制内置 **「自定义填写（其他）」**；
  - 提交仅回传精简 `{ section, question, userAnswer }` 结构，剔除未选中冗余描述。
- **提示词输出闸门（支持主动拒绝）**：
  - 用户显式点击「生成执行提示词」或口头要求开工时才触发完备性审计；
  - 存在关键缺口时主动拒绝调用 `emit_execution_prompts`，列出缺失阻塞清单（仅在用户明确强推后才以显式假设放行）。
- **对话流直出蓝图卡片（`MarkdownDocCard`）**：
  - 拦截 `.md` 写入结果直接在对话流内嵌渲染预览（支持折叠、切换源码、复制），禁止正文重复输出全文。
- **分阶段跨会话派发（`PromptHandoffCard`）**：
  - 按 Phase 拆解并精确引用 `.wisher/*.md` 路径与验收命令；
  - 支持发送前就地微调、复制到剪贴板、**「新建会话并发送」**（推荐：让每个 Phase 保持干净短上下文）及**「发送到已有会话」**。

## 安装方式

### 方式一：下载 Release 压缩包（推荐）

从 [GitHub Releases](https://github.com/335589054/wisher/releases/latest) 下载 `dsh-wisher-v0.1.0.zip`，解压后执行：

```bash
node scripts/install-profiles.mjs
```

脚本会自动备份并更新 `~/.dsh/profiles/{desktop,web}` 的 `package.json` 与 `cordis.patch.yml`，无需修改宿主源码。可使用 `--dry-run` 预览改动。

### 方式二：通过 `tgz` 或 GitHub 仓库直接安装

- 使用 Release 附件 `dsh-wisher-0.1.0.tgz` 安装到对应 DSH profile；
- 或在 profile 的 `package.json` 中添加 `"dsh-wisher": "github:335589054/wisher"`（仓库已包含构建好的 `dist/`，开箱即用）。

## 本地开发与测试

```bash
pnpm install
pnpm run typecheck   # tsc --noEmit
pnpm run build       # 构建 dist/server/index.js 与 dist/client.js
pnpm test            # 运行全部单元测试 (node --test test/*.test.mjs)
```

更多架构设计与接口契约见 [.wisher-dev-plan.md](./.wisher-dev-plan.md)。

## License

[MIT](./LICENSE)
