import { relative, resolve, win32, posix } from 'node:path';
const CORDIS_ORIGINAL = Symbol.for('cordis.original');
export const WISHER_CUSTOM_TOOLS = new Set(['present_wish_form', 'emit_execution_prompts']);
export const WISHER_READONLY_TOOLS = new Set([
    'read',
    'read_image',
    'glob',
    'grep',
    'web_search',
    'web_fetch',
    'session_search',
    'session_event_search',
    'session_trace',
    'session_event_trace',
    'session_event_read',
    'list_host',
    'skill',
]);
export const WISHER_MD_MUTATION_TOOLS = new Set([
    'write',
    'edit',
    'apply_patch',
    'str_replace_editor',
]);
export function unwrapService(service) {
    if (service && (typeof service === 'object' || typeof service === 'function')) {
        return service[CORDIS_ORIGINAL] ?? service;
    }
    return service;
}
function isWindowsStylePath(p) {
    return /^[a-zA-Z]:[\\/]/.test(p) || p.startsWith('\\\\');
}
function resolveForComparison(root, candidate) {
    const useWin = isWindowsStylePath(root) || isWindowsStylePath(candidate) || process.platform === 'win32';
    const pathApi = useWin ? win32 : posix;
    const resolvedRoot = pathApi.resolve(root);
    const resolvedTarget = pathApi.resolve(resolvedRoot, candidate);
    const rel = pathApi.relative(useWin ? resolvedRoot.toLowerCase() : resolvedRoot, useWin ? resolvedTarget.toLowerCase() : resolvedTarget);
    return { resolvedRoot, resolvedTarget, rel };
}
export function isAllowedMarkdownPath(rawPath, workspaceRoot, restrictToWorkspace = true) {
    if (typeof rawPath !== 'string' || rawPath.trim().length === 0) {
        return { ok: false, reason: '缺少有效的文件路径，Wisher 会话仅允许写入 .md Markdown 文档。' };
    }
    const trimmed = rawPath.trim();
    if (trimmed.includes('\0')) {
        return { ok: false, reason: '文件路径包含非法空字节。' };
    }
    if (trimmed.endsWith('/') || trimmed.endsWith('\\')) {
        return { ok: false, reason: `目标路径 "${trimmed}" 是目录而非 .md 文件。` };
    }
    // Must strictly end with .md (case-insensitive) and have a basename before .md
    const base = trimmed.split(/[\\/]/).pop() ?? '';
    if (!/\.md$/i.test(base) || base.length <= 3) {
        return {
            ok: false,
            reason: `Wisher 规划会话严禁修改非 Markdown 文件（拒绝目标: "${trimmed}"）。仅允许创建或编辑后缀为 .md 的文档（建议存放在 .wisher/ 目录下）。`,
        };
    }
    if (restrictToWorkspace && workspaceRoot && workspaceRoot.trim().length > 0) {
        const { rel } = resolveForComparison(workspaceRoot, trimmed);
        const useWin = isWindowsStylePath(workspaceRoot) || isWindowsStylePath(trimmed) || process.platform === 'win32';
        const pathApi = useWin ? win32 : posix;
        if (rel === '' || rel === '..' || rel.startsWith('..' + pathApi.sep) || rel.startsWith('../') || pathApi.isAbsolute(rel)) {
            return {
                ok: false,
                reason: `Wisher 规划会话禁止写入工作区之外的路径（拒绝目标: "${trimmed}"）。请将文档保存在当前项目工作区内的 .md 文件（推荐 .wisher/*.md）。`,
            };
        }
    }
    return { ok: true, normalizedPath: trimmed };
}
export function extractApplyPatchPaths(patchText) {
    if (typeof patchText !== 'string')
        return [];
    const paths = [];
    const lines = patchText.split(/\r?\n/);
    for (const line of lines) {
        const match = /^\*\*\*\s+(?:Add File|Update File|Delete File|Move to):\s*(.+?)\s*$/.exec(line);
        if (match && match[1]) {
            paths.push(match[1].trim());
        }
    }
    return paths;
}
const PERMISSION_SWITCH_HINT = '（如需测试数据或修改工作区文件，可在 Wisher 顶部将权限切换为「工作区内修改」）';
export const WISHER_SHELL_TOOLS = new Set([
    'bash',
    'sh',
    'pwsh',
    'powershell',
    'cmd',
    'shell',
    'exec',
    'run_command',
    'terminal',
    'shell_exec',
]);
function isPathInsideWorkspace(rawPath, workspaceRoot) {
    const { rel } = resolveForComparison(workspaceRoot, rawPath);
    const useWin = isWindowsStylePath(workspaceRoot) || isWindowsStylePath(rawPath) || process.platform === 'win32';
    const pathApi = useWin ? win32 : posix;
    if (rel === '..' || rel.startsWith('..' + pathApi.sep) || rel.startsWith('../') || pathApi.isAbsolute(rel)) {
        return false;
    }
    return true;
}
function checkWorkspaceWritePath(rawPath, workspaceRoot, restrictToWorkspace) {
    if (typeof rawPath !== 'string' || rawPath.trim().length === 0) {
        return { ok: true };
    }
    const trimmed = rawPath.trim();
    if (trimmed.includes('\0')) {
        return {
            ok: false,
            code: 'WISHER_INVALID_PATH_BLOCKED',
            reason: '文件路径包含非法空字节。',
            targetPath: trimmed,
        };
    }
    if (restrictToWorkspace && workspaceRoot && workspaceRoot.trim().length > 0) {
        if (!isPathInsideWorkspace(trimmed, workspaceRoot)) {
            return {
                ok: false,
                code: 'OUTSIDE_WORKSPACE',
                reason: `Wisher 当前权限为「工作区内修改」，禁止操作工作区之外的路径（拒绝目标: "${trimmed}"）。`,
                targetPath: trimmed,
            };
        }
    }
    return { ok: true };
}
export function evaluateWisherToolCall(toolName, args, options = {}) {
    const restrict = options.restrictToWorkspace ?? true;
    const permissionMode = options.permissionMode ?? 'read-only';
    if (WISHER_CUSTOM_TOOLS.has(toolName) || WISHER_READONLY_TOOLS.has(toolName)) {
        return { allowed: true };
    }
    // In workspace-write mode, allow file mutations & shell commands inside workspace boundary
    if (permissionMode === 'workspace-write') {
        if (toolName === 'write' || toolName === 'edit' || toolName === 'str_replace_editor') {
            const rawPath = args?.file_path ?? args?.path;
            const check = checkWorkspaceWritePath(rawPath, options.workspaceRoot, restrict);
            if (!check.ok) {
                return { allowed: false, code: check.code, reason: check.reason, targetPath: check.targetPath };
            }
            return { allowed: true };
        }
        if (toolName === 'apply_patch') {
            const patchPaths = extractApplyPatchPaths(args?.input);
            for (const p of patchPaths) {
                const check = checkWorkspaceWritePath(p, options.workspaceRoot, restrict);
                if (!check.ok) {
                    return { allowed: false, code: check.code, reason: check.reason, targetPath: check.targetPath };
                }
            }
            return { allowed: true };
        }
        if (WISHER_SHELL_TOOLS.has(toolName)) {
            const cwdArg = args?.cwd ?? args?.workdir ?? args?.directory ?? args?.workingDirectory;
            const check = checkWorkspaceWritePath(cwdArg, options.workspaceRoot, restrict);
            if (!check.ok) {
                return { allowed: false, code: check.code, reason: check.reason, targetPath: check.targetPath };
            }
            return { allowed: true };
        }
        // For other tools in workspace-write mode, enforce workspace boundary if explicit path/cwd provided
        const explicitPath = args?.file_path ?? args?.path ?? args?.cwd ?? args?.workdir ?? args?.directory;
        const check = checkWorkspaceWritePath(explicitPath, options.workspaceRoot, restrict);
        if (!check.ok) {
            return { allowed: false, code: check.code, reason: check.reason, targetPath: check.targetPath };
        }
        return { allowed: true };
    }
    // Default: read-only mode (read-only exploration + .md doc writes inside workspace)
    if (toolName === 'write' || toolName === 'edit') {
        const rawPath = args?.file_path ?? args?.path;
        const check = isAllowedMarkdownPath(rawPath, options.workspaceRoot, restrict);
        if (!check.ok) {
            return {
                allowed: false,
                code: 'WISHER_NON_MD_WRITE_BLOCKED',
                reason: `${check.reason}${PERMISSION_SWITCH_HINT}`,
                targetPath: typeof rawPath === 'string' ? rawPath : undefined,
            };
        }
        return { allowed: true };
    }
    if (toolName === 'apply_patch') {
        const patchPaths = extractApplyPatchPaths(args?.input);
        if (patchPaths.length === 0) {
            return {
                allowed: false,
                code: 'WISHER_INVALID_PATCH_BLOCKED',
                reason: `Wisher 规划会话无法解析 apply_patch 目标文件（未检测到 *** Add/Update/Delete/Move File 头），已拦截以防意外修改代码。请改用 write/edit 操作 .md 文档。${PERMISSION_SWITCH_HINT}`,
            };
        }
        for (const p of patchPaths) {
            const check = isAllowedMarkdownPath(p, options.workspaceRoot, restrict);
            if (!check.ok) {
                return {
                    allowed: false,
                    code: 'WISHER_NON_MD_PATCH_BLOCKED',
                    reason: `${check.reason}${PERMISSION_SWITCH_HINT}`,
                    targetPath: p,
                };
            }
        }
        return { allowed: true };
    }
    if (toolName === 'str_replace_editor') {
        const cmd = typeof args?.command === 'string' ? args.command : '';
        if (cmd === 'view') {
            return { allowed: true };
        }
        if (cmd === 'create' || cmd === 'str_replace' || cmd === 'insert') {
            const check = isAllowedMarkdownPath(args?.path, options.workspaceRoot, restrict);
            if (!check.ok) {
                return {
                    allowed: false,
                    code: 'WISHER_NON_MD_EDITOR_BLOCKED',
                    reason: `${check.reason}${PERMISSION_SWITCH_HINT}`,
                    targetPath: typeof args?.path === 'string' ? args.path : undefined,
                };
            }
            return { allowed: true };
        }
        return {
            allowed: false,
            code: 'WISHER_EDITOR_CMD_BLOCKED',
            reason: `Wisher 规划会话不支持 str_replace_editor 的 "${cmd}" 操作；仅允许 view 或对 .md 文件的 create/str_replace/insert。${PERMISSION_SWITCH_HINT}`,
        };
    }
    return {
        allowed: false,
        code: 'WISHER_TOOL_BLOCKED',
        reason: `Wisher 规划会话已拦截工具 "${toolName}"：当前为「仅读取」规划权限，严禁执行命令、修改代码或调用非规划类工具。仅放行只读代码探查工具、.md 文档写/改操作，以及 present_wish_form / emit_execution_prompts。${PERMISSION_SWITCH_HINT}`,
    };
}
export function extractSessionIdFromScope(scope) {
    if (!scope || typeof scope !== 'object')
        return undefined;
    const s = scope;
    if (typeof s.session?.id === 'string' && s.session.id.length > 0)
        return s.session.id;
    if (typeof s.agent?.session?.id === 'string' && s.agent.session.id.length > 0)
        return s.agent.session.id;
    if (typeof s.id === 'string' && s.id.length > 0 && (s.surface !== undefined || s.session !== undefined)) {
        return s.id;
    }
    return undefined;
}
export function extractWorkspaceFromExec(exec, store) {
    const sid = exec?.agent?.session?.id;
    const rec = store.getSession(sid);
    if (rec?.workspacePath)
        return rec.workspacePath;
    const cwd = exec?.agent?.session?.header?.cwd ?? exec?.agent?.cwd;
    return typeof cwd === 'string' && cwd.length > 0 ? cwd : undefined;
}
function patchMethod(target, methodName, makeWrapper) {
    const hasOwn = Object.prototype.hasOwnProperty.call(target, methodName);
    const ownDesc = hasOwn ? Object.getOwnPropertyDescriptor(target, methodName) : undefined;
    const orig = target[methodName];
    if (typeof orig !== 'function')
        return null;
    const wrapped = makeWrapper(orig);
    Object.defineProperty(target, methodName, {
        value: wrapped,
        configurable: true,
        writable: true,
        enumerable: ownDesc ? ownDesc.enumerable : false,
    });
    return () => {
        if (hasOwn && ownDesc) {
            Object.defineProperty(target, methodName, ownDesc);
        }
        else {
            delete target[methodName];
        }
    };
}
export function installToolGuard(ctx, config, store) {
    const disposers = [];
    // 1. Pre-execute interceptor (runs BEFORE approval dialogs)
    if (typeof ctx.on === 'function') {
        const offPre = ctx.on('tools/pre-execute', async (exec, next) => {
            const sid = exec?.agent?.session?.id;
            if (!store.isWisherSession(sid)) {
                return next();
            }
            const workspaceRoot = extractWorkspaceFromExec(exec, store);
            const permissionMode = store.getPermissionMode(sid);
            const verdict = evaluateWisherToolCall(exec?.name, exec?.arguments, {
                workspaceRoot,
                restrictToWorkspace: config.restrictMdToWorkspace,
                permissionMode,
            });
            if (!verdict.allowed) {
                return {
                    kind: 'deny',
                    reason: verdict.reason,
                    info: {
                        code: verdict.code,
                        toolName: exec?.name,
                        ...(verdict.targetPath ? { targetPath: verdict.targetPath } : {}),
                    },
                };
            }
            return next();
        });
        if (typeof offPre === 'function')
            disposers.push(offPre);
    }
    // 2. Monotonic guard backup
    const tools = unwrapService(ctx.tools);
    if (tools && typeof tools.guard === 'function') {
        const offGuard = tools.guard((exec) => {
            const sid = exec?.agent?.session?.id;
            if (!store.isWisherSession(sid))
                return undefined;
            const workspaceRoot = extractWorkspaceFromExec(exec, store);
            const permissionMode = store.getPermissionMode(sid);
            const verdict = evaluateWisherToolCall(exec?.name, exec?.arguments, {
                workspaceRoot,
                restrictToWorkspace: config.restrictMdToWorkspace,
                permissionMode,
            });
            if (!verdict.allowed) {
                return {
                    reason: verdict.reason,
                    info: {
                        code: verdict.code,
                        toolName: exec?.name,
                        ...(verdict.targetPath ? { targetPath: verdict.targetPath } : {}),
                    },
                };
            }
            return undefined;
        });
        if (typeof offGuard === 'function')
            disposers.push(offGuard);
    }
    // 3. Hide Wisher-only tools (present_wish_form, emit_execution_prompts) from non-Wisher sessions
    if (tools && typeof tools === 'object') {
        const sourceCache = new WeakMap();
        const wrapSourceForNonWisher = (source) => {
            if (!source || typeof source !== 'object')
                return source;
            const cached = sourceCache.get(source);
            if (cached !== undefined)
                return cached;
            const wrapped = {
                get(name, scope) {
                    if (WISHER_CUSTOM_TOOLS.has(name)) {
                        const sid = extractSessionIdFromScope(scope);
                        if (!store.isWisherSession(sid))
                            return undefined;
                    }
                    return source.get(name, scope);
                },
                getAll(scope) {
                    const list = source.getAll(scope);
                    if (!Array.isArray(list))
                        return list;
                    const sid = extractSessionIdFromScope(scope);
                    if (store.isWisherSession(sid))
                        return list;
                    return list.filter((def) => !WISHER_CUSTOM_TOOLS.has(def?.name));
                },
            };
            sourceCache.set(source, wrapped);
            return wrapped;
        };
        if (typeof tools.selectRoot === 'function') {
            const r = patchMethod(tools, 'selectRoot', (origSelectRoot) => {
                return function wrappedSelectRoot(scope) {
                    const source = origSelectRoot.call(this, scope);
                    const sid = extractSessionIdFromScope(scope);
                    if (store.isWisherSession(sid))
                        return source;
                    return wrapSourceForNonWisher(source);
                };
            });
            if (r)
                disposers.push(r);
        }
        else {
            const rGet = patchMethod(tools, 'get', (origGet) => {
                return function wrappedGet(name, scope) {
                    if (WISHER_CUSTOM_TOOLS.has(name) && !store.isWisherSession(extractSessionIdFromScope(scope))) {
                        return undefined;
                    }
                    return origGet.call(this, name, scope);
                };
            });
            const rGetAll = patchMethod(tools, 'getAll', (origGetAll) => {
                return function wrappedGetAll(scope) {
                    const list = origGetAll.call(this, scope);
                    if (!Array.isArray(list) || store.isWisherSession(extractSessionIdFromScope(scope))) {
                        return list;
                    }
                    return list.filter((def) => !WISHER_CUSTOM_TOOLS.has(def?.name));
                };
            });
            if (rGet)
                disposers.push(rGet);
            if (rGetAll)
                disposers.push(rGetAll);
        }
    }
    try {
        ctx.emit?.('tools/change');
    }
    catch {
        // ignore
    }
    return () => {
        for (const d of disposers.reverse()) {
            try {
                d();
            }
            catch {
                // ignore
            }
        }
        try {
            ctx.emit?.('tools/change');
        }
        catch {
            // ignore
        }
    };
}
export function resolveSafeRelativePath(workspacePath, targetPath) {
    if (!workspacePath || workspacePath.trim().length === 0)
        return targetPath;
    const absRoot = resolve(workspacePath);
    const absTarget = resolve(absRoot, targetPath);
    const rel = relative(absRoot, absTarget).replace(/\\/g, '/');
    return rel.length > 0 && !rel.startsWith('..') ? rel : targetPath.replace(/\\/g, '/');
}
