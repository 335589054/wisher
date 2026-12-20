import { DOC_CARD_EVENT_TYPE, FORM_CARD_EVENT_TYPE, HANDOFF_CARD_EVENT_TYPE, WELCOME_EVENT_TYPE, } from '../shared/events.js';
import { CloseWisherConfirmDialog } from './components/CloseWisherConfirmDialog.js';
import { MarkdownDocCard, WisherWelcomeCard } from './components/MarkdownDocCard.js';
import { WisherModeSwitcher } from './components/ModeSwitcher.js';
import { PromptHandoffCard } from './components/PromptHandoffCard.js';
import { WisherSidebarHover, WisherSidebarLeading, WisherSidebarTrailing, } from './components/SidebarBadges.js';
import { TriggerPromptButton } from './components/TriggerPromptButton.js';
import { WishFormCard } from './components/WishFormCard.js';
import { enableWorkspaceWisher, getActiveWisherSessionForWorkspace, refreshWisherStatus, requestCloseWisherConfirm, setUiWorkspaceRef, wisherStore, } from './store.js';
import { installWisherStyles } from './styles.js';
const DOC_NODE_KIND = 'wisher-doc-card';
const WELCOME_NODE_KIND = 'wisher-welcome';
const FORM_NODE_KIND = 'wisher-form-card';
const HANDOFF_NODE_KIND = 'wisher-handoff-card';
function registerPluginChatEvent(uiConversation, eventType, kind, anchorOffset) {
    if (!uiConversation?.events || typeof uiConversation.events.register !== 'function') {
        return () => { };
    }
    return uiConversation.events.register({
        kind,
        target: 'chat',
        match: {
            [eventType]: (event) => {
                const seq = event?.data?.seq ?? event?.seq;
                return { id: `${kind}-${String(seq)}`, role: 'start' };
            },
        },
        start: (_context, match) => {
            const ev = match.event;
            return {
                seq: typeof ev?.seq === 'number' ? ev.seq : 0,
                ...(ev?.data ?? {}),
            };
        },
        update: (context) => context.state,
        publication: () => 'immediate',
        buildViewNode: (context) => {
            const s = context.state;
            if (!s)
                return null;
            const location = context.start?.location ??
                context.matches?.[0]?.location ??
                { kind: 'unresolved' };
            return {
                key: context.key,
                kind,
                id: context.id,
                target: 'chat',
                anchorSeq: (typeof s.seq === 'number' ? s.seq : 0) + anchorOffset,
                location,
                visibility: 'visible',
                groupTree: 'turn',
                data: s,
            };
        },
    });
}
function safeInjectSlot(slots, slotName, registerFn) {
    if (!slots || typeof slots.inject !== 'function' || typeof slots.register !== 'function')
        return;
    slots.inject(slotName, registerFn);
}
export const inject = ['slots', 'uiConversation'];
export function apply(ctx) {
    const slots = ctx.get ? ctx.get('slots') : ctx.slots;
    const uiConversation = ctx.get ? ctx.get('uiConversation') : ctx.uiConversation;
    const syncUiWorkspace = () => {
        const ws = ctx.get ? ctx.get('uiWorkspace') : ctx.uiWorkspace;
        if (ws)
            setUiWorkspaceRef(ws);
    };
    syncUiWorkspace();
    installWisherStyles(ctx);
    const disposeDocEvent = registerPluginChatEvent(uiConversation, DOC_CARD_EVENT_TYPE, DOC_NODE_KIND, 0.03);
    const disposeWelcomeEvent = registerPluginChatEvent(uiConversation, WELCOME_EVENT_TYPE, WELCOME_NODE_KIND, 0.01);
    const disposeFormEvent = registerPluginChatEvent(uiConversation, FORM_CARD_EVENT_TYPE, FORM_NODE_KIND, 0.04);
    const disposeHandoffEvent = registerPluginChatEvent(uiConversation, HANDOFF_CARD_EVENT_TYPE, HANDOFF_NODE_KIND, 0.05);
    ctx.effect?.(() => () => {
        disposeDocEvent?.();
        disposeWelcomeEvent?.();
        disposeFormEvent?.();
        disposeHandoffEvent?.();
    });
    // 1. Conversation chat nodes: inline Markdown doc cards, welcome banner, WishFormCard & PromptHandoffCard
    safeInjectSlot(slots, 'conversation.chat.node', () => slots.register({ name: 'conversation.chat.node', key: DOC_NODE_KIND }, MarkdownDocCard));
    safeInjectSlot(slots, 'conversation.chat.node', () => slots.register({ name: 'conversation.chat.node', key: WELCOME_NODE_KIND }, WisherWelcomeCard));
    safeInjectSlot(slots, 'conversation.chat.node', () => slots.register({ name: 'conversation.chat.node', key: FORM_NODE_KIND }, WishFormCard));
    safeInjectSlot(slots, 'conversation.chat.node', () => slots.register({ name: 'conversation.chat.node', key: HANDOFF_NODE_KIND }, PromptHandoffCard));
    // 2. Custom tool call cards: WishFormCard & PromptHandoffCard
    safeInjectSlot(slots, 'tool.call.toolview', () => slots.register({ name: 'tool.call.toolview', key: 'present_wish_form' }, WishFormCard));
    safeInjectSlot(slots, 'tool.call.toolview', () => slots.register({ name: 'tool.call.toolview', key: 'emit_execution_prompts' }, PromptHandoffCard));
    // 3. Header 4-mode segmented switcher
    safeInjectSlot(slots, 'conversation.session.header.utilities', () => slots.register({ name: 'conversation.session.header.utilities', id: 'wisher-mode-switcher', order: 15 }, WisherModeSwitcher));
    // 4. Composer quick-trigger button ("生成执行提示词")
    safeInjectSlot(slots, 'conversation.input.right', () => slots.register({ name: 'conversation.input.right', id: 'wisher-trigger-prompts', order: 20 }, TriggerPromptButton));
    // 5. Sidebar badges & icon
    safeInjectSlot(slots, 'sidebar.session.row.leading', () => slots.register({ name: 'sidebar.session.row.leading', id: 'wisher-sidebar-leading', order: 5 }, WisherSidebarLeading));
    safeInjectSlot(slots, 'sidebar.session.row.trailing', () => slots.register({ name: 'sidebar.session.row.trailing', id: 'wisher-sidebar-trailing', order: 5 }, WisherSidebarTrailing));
    safeInjectSlot(slots, 'sidebar.session.row.hover', () => slots.register({ name: 'sidebar.session.row.hover', id: 'wisher-sidebar-hover', order: 5 }, WisherSidebarHover));
    // 6. Frame-wide two-step confirmation dialog for closing Wisher
    safeInjectSlot(slots, 'shell.overlay', () => slots.register({ name: 'shell.overlay', id: 'wisher-close-confirm' }, CloseWisherConfirmDialog));
    // 7. Workspace "..." context menu entry: 开启 Wisher / 关闭 Wisher
    const registerWorkspaceMenu = (contextMenus) => {
        if (!contextMenus || typeof contextMenus.register !== 'function')
            return () => { };
        return contextMenus.register({
            id: 'wisher.workspace.toggle',
            target: 'workspace',
            order: 260,
            resolve: ({ workspaceId }) => {
                if (!workspaceId)
                    return [];
                const st = wisherStore.get();
                if (!st.enabled)
                    return [];
                const activeSid = getActiveWisherSessionForWorkspace(st, workspaceId);
                const busy = Boolean(st.pendingWorkspaceToggle[workspaceId]);
                if (activeSid) {
                    return [
                        {
                            id: 'wisher.disable',
                            label: '关闭 Wisher',
                            disabled: busy,
                            run: () => {
                                requestCloseWisherConfirm(workspaceId, activeSid);
                            },
                        },
                    ];
                }
                return [
                    {
                        id: 'wisher.enable',
                        label: '开启 Wisher',
                        disabled: busy,
                        run: () => {
                            void enableWorkspaceWisher(workspaceId);
                        },
                    },
                ];
            },
        });
    };
    const immediateMenus = ctx.get ? ctx.get('contextMenus') : ctx.contextMenus;
    if (immediateMenus) {
        const disposeMenu = registerWorkspaceMenu(immediateMenus);
        ctx.effect?.(() => () => {
            disposeMenu?.();
        });
    }
    else if (typeof ctx.inject === 'function') {
        try {
            ctx.inject(['contextMenus'], (menuCtx) => {
                const menus = menuCtx.get ? menuCtx.get('contextMenus') : menuCtx.contextMenus;
                const disposeMenu = registerWorkspaceMenu(menus);
                menuCtx.effect?.(() => () => {
                    disposeMenu?.();
                });
            });
        }
        catch {
            // ignore if contextMenus service unavailable
        }
    }
    const onFocus = () => {
        syncUiWorkspace();
        void refreshWisherStatus();
    };
    const onVisibilityChange = () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
            syncUiWorkspace();
            void refreshWisherStatus();
        }
    };
    const retryTimers = [];
    if (typeof window !== 'undefined') {
        if (typeof window.addEventListener === 'function') {
            window.addEventListener('focus', onFocus);
        }
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
            document.addEventListener('visibilitychange', onVisibilityChange);
        }
        for (const delay of [1000, 3000]) {
            retryTimers.push(setTimeout(() => {
                if (Object.keys(wisherStore.get().sessions).length === 0) {
                    void refreshWisherStatus();
                }
            }, delay));
        }
        ctx.effect?.(() => () => {
            if (typeof window.removeEventListener === 'function') {
                window.removeEventListener('focus', onFocus);
            }
            if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
                document.removeEventListener('visibilitychange', onVisibilityChange);
            }
            for (const timer of retryTimers)
                clearTimeout(timer);
        });
    }
    void refreshWisherStatus();
}
export { WisherSidebarLeading, WisherSidebarTrailing, WisherSidebarHover, WisherModeSwitcher, TriggerPromptButton, WishFormCard, MarkdownDocCard, WisherWelcomeCard, PromptHandoffCard, CloseWisherConfirmDialog, };
