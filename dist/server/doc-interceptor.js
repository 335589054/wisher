import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DOC_CARD_EVENT_TYPE, WELCOME_EVENT_TYPE } from '../shared/events.js';
import { extractApplyPatchPaths, isAllowedMarkdownPath, resolveSafeRelativePath } from './tool-guard.js';
export { DOC_CARD_EVENT_TYPE, WELCOME_EVENT_TYPE };
const APP_ASAR_ANCHOR = 'C:/DeepseekHarness/resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js';
let cachedAppendPluginRecord;
async function resolveAppendPluginRecord() {
    if (cachedAppendPluginRecord !== undefined)
        return cachedAppendPluginRecord;
    const tryImport = async (specifier) => {
        try {
            const mod = await import(specifier);
            if (typeof mod?.appendPluginRecord === 'function') {
                return mod.appendPluginRecord;
            }
        }
        catch {
            // ignore
        }
        return null;
    };
    let fn = await tryImport('@deepseek-ai/dsh-session-store');
    if (!fn) {
        const anchors = [];
        if (typeof process.argv[1] === 'string' && process.argv[1].length > 0) {
            anchors.push(process.argv[1]);
        }
        if (existsSync(APP_ASAR_ANCHOR)) {
            anchors.push(APP_ASAR_ANCHOR);
        }
        for (const anchor of anchors) {
            try {
                const req = createRequire(anchor);
                const resolved = req.resolve('@deepseek-ai/dsh-session-store');
                fn = await tryImport(pathToFileURL(resolved).href);
                if (fn)
                    break;
            }
            catch {
                // continue
            }
        }
    }
    cachedAppendPluginRecord = fn;
    return fn;
}
export async function commitSessionPluginRecord(session, type, data) {
    if (!session)
        return undefined;
    if (typeof session.appendPluginRecord === 'function') {
        return session.appendPluginRecord(type, data);
    }
    const appendPluginRecord = await resolveAppendPluginRecord();
    if (typeof appendPluginRecord === 'function') {
        return appendPluginRecord(session, type, data);
    }
    if (typeof session.append === 'function') {
        return session.append(type, data);
    }
    throw new Error(`dsh-wisher: cannot append plugin record "${type}" on session`);
}
function readContentFromDisk(filePath, workspacePath) {
    const candidates = [filePath];
    if (workspacePath) {
        candidates.unshift(resolve(workspacePath, filePath));
    }
    for (const candidate of candidates) {
        try {
            if (existsSync(candidate)) {
                return readFileSync(candidate, 'utf8');
            }
        }
        catch {
            // ignore read failure
        }
    }
    return undefined;
}
export function extractMarkdownMutations(toolName, args, result, workspacePath, callId = `doc-${Date.now()}`) {
    if (result?.isError)
        return [];
    const now = new Date().toISOString();
    if (toolName === 'write' || toolName === 'edit') {
        const rawPath = (args?.file_path ?? args?.path);
        const check = isAllowedMarkdownPath(rawPath, undefined, false);
        if (!check.ok)
            return [];
        const content = (typeof result?.after === 'string' ? result.after : undefined) ??
            (typeof args?.content === 'string' ? args.content : undefined) ??
            readContentFromDisk(check.normalizedPath, workspacePath) ??
            '';
        const operation = result?.operation === 'create' ? 'create' : 'update';
        const relativePath = resolveSafeRelativePath(workspacePath, check.normalizedPath);
        return [
            {
                callId,
                toolName,
                filePath: check.normalizedPath,
                relativePath,
                operation,
                content,
                lineCount: content ? content.split(/\r?\n/).length : 0,
                charCount: content.length,
                updatedAt: now,
            },
        ];
    }
    if (toolName === 'str_replace_editor') {
        const cmd = typeof args?.command === 'string' ? args.command : '';
        if (cmd === 'view')
            return [];
        const rawPath = args?.path;
        const check = isAllowedMarkdownPath(rawPath, undefined, false);
        if (!check.ok)
            return [];
        const content = (typeof args?.file_text === 'string' && cmd === 'create' ? args.file_text : undefined) ??
            readContentFromDisk(check.normalizedPath, workspacePath) ??
            '';
        const relativePath = resolveSafeRelativePath(workspacePath, check.normalizedPath);
        return [
            {
                callId,
                toolName,
                filePath: check.normalizedPath,
                relativePath,
                operation: cmd === 'create' ? 'create' : 'update',
                content,
                lineCount: content ? content.split(/\r?\n/).length : 0,
                charCount: content.length,
                updatedAt: now,
            },
        ];
    }
    if (toolName === 'apply_patch') {
        const patchPaths = extractApplyPatchPaths(args?.input);
        const docs = [];
        const seen = new Set();
        for (const p of patchPaths) {
            if (seen.has(p))
                continue;
            seen.add(p);
            const check = isAllowedMarkdownPath(p, undefined, false);
            if (!check.ok)
                continue;
            const content = readContentFromDisk(check.normalizedPath, workspacePath);
            if (content === undefined)
                continue;
            const relativePath = resolveSafeRelativePath(workspacePath, check.normalizedPath);
            docs.push({
                callId: `${callId}:${relativePath}`,
                toolName,
                filePath: check.normalizedPath,
                relativePath,
                operation: 'update',
                content,
                lineCount: content ? content.split(/\r?\n/).length : 0,
                charCount: content.length,
                updatedAt: now,
            });
        }
        return docs;
    }
    return [];
}
export function installDocCardInterceptor(ctx, store) {
    if (typeof ctx.on !== 'function')
        return () => { };
    const off = ctx.on('tools/post-execute', async (exec, result, next) => {
        const decision = await next();
        if (decision?.kind === 'block' || result?.isError) {
            return decision;
        }
        const session = exec?.agent?.session;
        const sessionId = session?.id;
        if (!store.isWisherSession(sessionId)) {
            return decision;
        }
        const record = store.getSession(sessionId);
        const workspacePath = record?.workspacePath ?? session?.header?.cwd;
        const callId = typeof exec?.callId === 'string' && exec.callId.length > 0 ? exec.callId : `doc-${Date.now()}`;
        const mutations = extractMarkdownMutations(exec?.name, exec?.arguments, result, workspacePath, callId);
        for (const doc of mutations) {
            try {
                await commitSessionPluginRecord(session, DOC_CARD_EVENT_TYPE, doc);
            }
            catch (error) {
                ctx.logger?.warn?.('[dsh-wisher] Failed to commit doc-card event:', error);
            }
        }
        return decision;
    });
    return typeof off === 'function' ? off : () => { };
}
