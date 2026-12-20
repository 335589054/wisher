const STYLE_ATTR = 'data-plugin';
const STYLE_VALUE = 'dsh-wisher';

const WISHER_CSS = `
.wisher-card,
.wisher-card * {
  box-sizing: border-box;
}

.wisher-card {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  margin: 6px 0;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  font-size: 13px;
  line-height: 1.55;
  overflow: visible;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-card-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.04));
  border-top-left-radius: 12px;
  border-top-right-radius: 12px;
}

.wisher-card-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex: 1 1 220px;
}

.wisher-card-title {
  font-weight: 600;
  font-size: 14px;
  color: var(--dsw-alias-label-primary, #111827);
  overflow-wrap: anywhere;
}

.wisher-card-subtitle {
  margin-top: 2px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #6b7280);
  overflow-wrap: anywhere;
}

.wisher-card-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.wisher-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  line-height: 15px;
  white-space: nowrap;
  flex-shrink: 0;
}

.wisher-badge-accent {
  color: #6d28d9;
  background: rgba(124, 58, 237, 0.12);
  border: 1px solid rgba(124, 58, 237, 0.30);
}

.wisher-badge-success {
  color: #059669;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.32);
}

.wisher-badge-warn {
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
  border: 1px solid rgba(245, 158, 11, 0.32);
}

.wisher-badge-neutral {
  color: var(--dsw-alias-label-secondary, #6b7280);
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));
}

.wisher-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.26));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #1f2937);
  transition: background-color 140ms ease, border-color 140ms ease, opacity 140ms ease;
}

.wisher-btn:hover:not(:disabled) {
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.09));
}

.wisher-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.wisher-btn-primary {
  border-color: rgba(124, 58, 237, 0.55);
  background: #7c3aed;
  color: #ffffff;
}

.wisher-btn-primary:hover:not(:disabled) {
  background: #6d28d9;
}

.wisher-mode-switcher {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  position: relative;
  z-index: 20;
}

.wisher-segmented {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.06));
  max-width: 100%;
  overflow-x: auto;
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-segmented-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 9px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-size: 11.5px;
  font-weight: 500;
  font-family: inherit;
  white-space: nowrap;
  cursor: pointer;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  transition: background-color 140ms ease, color 140ms ease;
}

.wisher-segmented-btn[data-active="true"] {
  background: #7c3aed;
  color: #ffffff;
  font-weight: 600;
}

.wisher-segmented-btn:hover:not([data-active="true"]):not(:disabled) {
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(128, 128, 128, 0.12);
}

.wisher-card-body {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.wisher-step-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding-bottom: 6px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.14));
}

.wisher-step-tab {
  padding: 4px 10px;
  border-radius: 7px;
  font-size: 12px;
  font-weight: 500;
  font-family: inherit;
  cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.2));
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
}

.wisher-step-tab[data-active="true"] {
  border-color: rgba(124, 58, 237, 0.45);
  background: rgba(124, 58, 237, 0.10);
  color: #6d28d9;
  font-weight: 600;
}

.wisher-question-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.03));
}

.wisher-option-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 9px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.wisher-option-row[data-selected="true"] {
  border-color: rgba(124, 58, 237, 0.52);
  background: rgba(124, 58, 237, 0.06);
}

.wisher-input,
.wisher-textarea {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  font-size: 12.5px;
  line-height: 1.5;
}

.wisher-textarea {
  resize: vertical;
  min-height: 84px;
}

.wisher-input:focus,
.wisher-textarea:focus {
  outline: none;
  border-color: #7c3aed;
}

.wisher-md-preview {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  font-size: 13px;
  line-height: 1.65;
}

.wisher-md-preview h1,
.wisher-md-preview h2,
.wisher-md-preview h3,
.wisher-md-preview h4 {
  margin: 12px 0 6px 0;
  font-weight: 600;
  line-height: 1.35;
}

.wisher-md-preview h1:first-child,
.wisher-md-preview h2:first-child,
.wisher-md-preview h3:first-child,
.wisher-md-preview p:first-child {
  margin-top: 0;
}

.wisher-md-preview h1 { font-size: 17px; }
.wisher-md-preview h2 { font-size: 15px; border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.16)); padding-bottom: 4px; }
.wisher-md-preview h3 { font-size: 13.5px; }

.wisher-md-preview p { margin: 6px 0; }
.wisher-md-preview ul,
.wisher-md-preview ol { margin: 6px 0; padding-left: 20px; }
.wisher-md-preview li { margin: 3px 0; }

.wisher-md-preview pre {
  margin: 8px 0;
  padding: 10px 12px;
  border-radius: 8px;
  overflow-x: auto;
  background: var(--dsw-alias-bg-subtle, rgba(15, 23, 42, 0.06));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
}

.wisher-md-preview code {
  padding: 1px 4px;
  border-radius: 4px;
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.12));
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

.wisher-md-preview pre code {
  padding: 0;
  background: transparent;
}

.wisher-md-preview blockquote {
  margin: 8px 0;
  padding: 4px 10px;
  border-left: 3px solid #7c3aed;
  color: var(--dsw-alias-label-secondary, #4b5563);
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.04));
}

.wisher-md-table-wrap {
  width: 100%;
  overflow-x: auto;
  margin: 8px 0;
}

.wisher-md-preview table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.wisher-md-preview th,
.wisher-md-preview td {
  padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.22));
  text-align: left;
}

.wisher-md-preview th {
  font-weight: 600;
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.07));
}

.wisher-dropdown-wrap {
  position: relative;
  display: inline-flex;
}

.wisher-dropdown-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 9999;
  min-width: 240px;
  max-width: 320px;
  max-height: 240px;
  overflow-y: auto;
  padding: 4px;
  border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.18);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wisher-dropdown-item {
  width: 100%;
  text-align: left;
  padding: 7px 9px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #111827);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.wisher-dropdown-item:hover:not(:disabled) {
  background: rgba(124, 58, 237, 0.10);
}

/* Segmented controls for permission mode & prompt style */
.wisher-perm-segmented,
.wisher-style-segmented {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.24));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.06));
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 22px;
  padding: 0 8px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #6b7280);
  font-family: inherit;
  font-size: 11px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  cursor: pointer;
  -webkit-app-region: no-drag;
  pointer-events: auto;
  transition: background-color 120ms ease, color 120ms ease;
}

.wisher-seg-btn:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary, #111827);
  background: rgba(128, 128, 128, 0.12);
}

.wisher-seg-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.wisher-perm-active-read-only {
  background: rgba(124, 58, 237, 0.16);
  color: #6d28d9;
  font-weight: 600;
}

.wisher-perm-active-workspace-write {
  background: rgba(245, 158, 11, 0.20);
  color: #b45309;
  font-weight: 600;
}

.wisher-style-btn-active {
  background: var(--dsw-alias-bg-elevated, #ffffff);
  color: #6d28d9;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
}

/* Close Wisher two-step confirmation dialog */
.wisher-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 12000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(15, 23, 42, 0.45);
  backdrop-filter: blur(2px);
  -webkit-app-region: no-drag;
  pointer-events: auto;
}

.wisher-modal-card {
  width: 100%;
  max-width: 420px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128, 128, 128, 0.28));
  background: var(--dsw-alias-bg-elevated, var(--dsw-alias-bg-base, #ffffff));
  color: var(--dsw-alias-label-primary, #111827);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.24);
  overflow: hidden;
  font-family: inherit;
}

.wisher-modal-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 18px 10px;
}

.wisher-modal-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, #111827);
}

.wisher-modal-body {
  padding: 4px 18px 16px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--dsw-alias-label-primary, #1f2937);
}

.wisher-modal-error {
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.10);
  border: 1px solid rgba(239, 68, 68, 0.30);
  color: #dc2626;
  font-size: 12px;
}

.wisher-modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 18px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128, 128, 128, 0.16));
  background: var(--dsw-alias-bg-subtle, rgba(128, 128, 128, 0.04));
}

.wisher-btn-danger {
  border-color: rgba(220, 38, 38, 0.55);
  background: #dc2626;
  color: #ffffff;
}

.wisher-btn-danger:hover:not(:disabled) {
  background: #b91c1c;
}

/* Hide archive button strictly on Wisher session rows in the sidebar */
[class*="sessionRow"]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="归档"],
[class*="sessionRow"]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="Archive" i],
[class*="sessionRow"]:has([data-wisher-sidebar-icon="true"]) button[aria-label*="归档"],
[class*="sessionRow"]:has([data-wisher-sidebar-icon="true"]) button[aria-label*="Archive" i],
[data-row-key]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="归档"],
[data-row-key]:has([data-wisher-sidebar-badge="true"]) button[aria-label*="Archive" i] {
  display: none !important;
}
`;

export function installWisherStyles(ctx: { effect?: (fn: () => () => void) => void }): void {
  if (typeof document === 'undefined' || !document.head) return;

  const existing = document.head.querySelector(`style[${STYLE_ATTR}="${STYLE_VALUE}"]`);
  if (existing) existing.remove();

  const styleEl = document.createElement('style');
  styleEl.setAttribute(STYLE_ATTR, STYLE_VALUE);
  styleEl.textContent = WISHER_CSS;
  document.head.appendChild(styleEl);

  ctx.effect?.(() => () => {
    styleEl.remove();
  });
}
