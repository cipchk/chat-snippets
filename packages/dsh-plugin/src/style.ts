// 只使用 DSH 公开的主题变量，不引入客户端 UI 组件包。
export const TOOLBAR_CSS = `
.cs-toolbar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.cs-toolbar:hover {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.cs-toolbar-logo {
  display: block;
  width: 18px;
  height: 18px;
  pointer-events: none;
}
.cs-toolbar:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
`;

export const PALETTE_CSS = `
.cs-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-mask-1);
}
.cs-dialog {
  box-sizing: border-box;
  width: min(640px, 100%);
  max-height: min(72vh, 680px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
.cs-dialog:focus {
  outline: none;
}
.cs-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.cs-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 12px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.cs-search-icon {
  flex: none;
  color: var(--dsw-alias-label-secondary);
}
.cs-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  font-family: inherit;
}
.cs-input::placeholder {
  color: var(--dsw-alias-label-secondary);
}
.cs-icon-button {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.cs-icon-button:hover {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
}
.cs-icon-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.cs-body {
  min-height: 96px;
  overflow: auto;
  padding: 8px;
}
.cs-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.cs-option {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 10px;
  border-radius: 8px;
  cursor: pointer;
}
.cs-option-selected {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
}
.cs-option-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.cs-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.cs-category {
  flex: none;
  padding: 1px 6px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 4px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-description {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.cs-message {
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.cs-message-error {
  color: var(--dsw-alias-state-error-primary);
}
.cs-running {
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.cs-warning {
  margin: 0 0 8px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-state-warn-primary);
  border-radius: 8px;
  font-size: 12px;
  color: var(--dsw-alias-state-warn-primary);
}
.cs-warning-detail {
  margin-top: 4px;
  color: var(--dsw-alias-label-secondary);
  white-space: pre-wrap;
}
.cs-error {
  margin: 0 0 8px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 8px;
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary);
}
.cs-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.cs-paths {
  max-width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-paths li {
  overflow-wrap: anywhere;
  padding: 2px 0;
}
.cs-paths code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.cs-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-source {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cs-footer-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}
.cs-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  cursor: pointer;
}
.cs-link:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.cs-hint {
  white-space: nowrap;
}
`;

export const CONFIG_CSS = `
.cs-config {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 680px;
  padding: 8px 0 24px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
.cs-config-intro {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  line-height: 20px;
}
.cs-config-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cs-config-label {
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.cs-config-hint {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.cs-config-input,
.cs-config-select {
  box-sizing: border-box;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.cs-config-input:focus-visible,
.cs-config-select:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 0;
}
.cs-config-input:disabled,
.cs-config-select:disabled {
  opacity: 0.6;
}
.cs-config-check {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cs-config-check input {
  accent-color: var(--dsw-alias-brand-primary);
}
.cs-config-lookup {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-config-lookup li {
  padding: 2px 0;
}
.cs-config-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cs-config-button {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  cursor: pointer;
}
.cs-config-button:hover {
  background: var(--dsw-alias-bg-layer-1);
}
.cs-config-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.cs-config-button:disabled {
  opacity: 0.5;
  cursor: default;
}
.cs-config-button-primary {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.cs-config-button-primary:hover {
  background: var(--dsw-alias-brand-primary);
  opacity: 0.9;
}
.cs-config-error {
  margin: 0;
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary);
}
.cs-config-success {
  margin: 0;
  font-size: 12px;
  color: var(--dsw-alias-state-success-primary);
}
.cs-config-readonly {
  margin: 0;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
`;
