window.__ModuleLoader__.load({
  id: "chat-snippets-dsh",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    "use strict";
    var __create = Object.create;
    var __defProp = Object.defineProperty;
    var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
    var __getOwnPropNames = Object.getOwnPropertyNames;
    var __getProtoOf = Object.getPrototypeOf;
    var __hasOwnProp = Object.prototype.hasOwnProperty;
    var __commonJS = (cb, mod) => function __require() {
      try {
        return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
      } catch (e) {
        throw mod = 0, e;
      }
    };
    var __export = (target, all) => {
      for (var name in all)
        __defProp(target, name, { get: all[name], enumerable: true });
    };
    var __copyProps = (to, from, except, desc) => {
      if (from && typeof from === "object" || typeof from === "function") {
        for (let key of __getOwnPropNames(from))
          if (!__hasOwnProp.call(to, key) && key !== except)
            __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
      }
      return to;
    };
    var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
      // If the importer is in node compatibility mode or this is not an ESM
      // file that has been converted to a CommonJS file using a Babel-
      // compatible transform (i.e. "__esModule" has not been set), then set
      // "default" to the CommonJS "module.exports" for node compatibility.
      isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
      mod
    ));
    var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
    
    // ../core/dist/content.js
    var require_content = __commonJS({
      "../core/dist/content.js"(exports) {
        "use strict";
        Object.defineProperty(exports, "__esModule", { value: true });
        exports.formatSnippetContent = formatSnippetContent;
        function formatSnippetContent(content, options = {}) {
          const trimmed = content.replace(/\r?\n$/u, "");
          return options.appendNewline === true ? `${trimmed}${options.newline ?? "\n"}` : trimmed;
        }
      }
    });
    
    // ../core/dist/group.js
    var require_group = __commonJS({
      "../core/dist/group.js"(exports) {
        "use strict";
        Object.defineProperty(exports, "__esModule", { value: true });
        exports.groupSnippetsByCategory = groupSnippetsByCategory;
        function groupSnippetsByCategory(snippets) {
          const groups = /* @__PURE__ */ new Map();
          for (const snippet of snippets) {
            const group = groups.get(snippet.category);
            if (group === void 0)
              groups.set(snippet.category, [snippet]);
            else
              group.push(snippet);
          }
          return [...groups].map(([category, items]) => ({ category, items }));
        }
      }
    });
    
    // ../core/dist/search.js
    var require_search = __commonJS({
      "../core/dist/search.js"(exports) {
        "use strict";
        Object.defineProperty(exports, "__esModule", { value: true });
        exports.searchSnippets = searchSnippets2;
        function matchScore(field, token) {
          const normalized = field.toLocaleLowerCase();
          if (normalized === token)
            return 100;
          if (normalized.startsWith(token))
            return 60;
          return normalized.includes(token) ? 30 : 0;
        }
        function tokenScore(item, token) {
          const name = matchScore(item.name, token);
          const category = matchScore(item.category, token);
          const description = matchScore(item.description ?? "", token);
          return Math.max(name === 0 ? 0 : 1e3 + name, category === 0 ? 0 : 100 + category, description);
        }
        function searchSnippets2(snippets, query) {
          const tokens = query.toLocaleLowerCase().trim().split(/\s+/u).filter(Boolean);
          if (tokens.length === 0)
            return [...snippets];
          return snippets.map((item, index) => ({
            item,
            index,
            score: tokens.reduce((total, token) => {
              const score = tokenScore(item, token);
              return score === 0 ? -1 : total + score;
            }, 0)
          })).filter((entry) => entry.score >= 0).sort((left, right) => right.score - left.score || left.index - right.index).map((entry) => entry.item);
        }
      }
    });
    
    // ../core/dist/browser.js
    var require_browser = __commonJS({
      "../core/dist/browser.js"(exports) {
        "use strict";
        Object.defineProperty(exports, "__esModule", { value: true });
        exports.searchSnippets = exports.groupSnippetsByCategory = exports.formatSnippetContent = void 0;
        var content_1 = require_content();
        Object.defineProperty(exports, "formatSnippetContent", { enumerable: true, get: function() {
          return content_1.formatSnippetContent;
        } });
        var group_1 = require_group();
        Object.defineProperty(exports, "groupSnippetsByCategory", { enumerable: true, get: function() {
          return group_1.groupSnippetsByCategory;
        } });
        var search_1 = require_search();
        Object.defineProperty(exports, "searchSnippets", { enumerable: true, get: function() {
          return search_1.searchSnippets;
        } });
      }
    });
    
    // src/client.tsx
    var client_exports = {};
    __export(client_exports, {
      apply: () => apply,
      inject: () => inject
    });
    module.exports = __toCommonJS(client_exports);
    
    // src/button.tsx
    var React = __toESM(require("react"), 1);
    
    // ../../assets/logo/icon.svg
    var icon_default = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000" role="img" aria-labelledby="title desc">%0A  <title id="title">ChatSnippets AI</title>%0A  <desc id="desc">A minimal chat bubble containing code brackets and snippet lines, with an AI sparkle badge.</desc>%0A  <defs>%0A    <linearGradient id="stroke" x1="0" y1="0" x2="1" y2="1">%0A      <stop offset="0" stop-color="%23D7A5FF"/>%0A      <stop offset=".48" stop-color="%23765CFF"/>%0A      <stop offset="1" stop-color="%2327D8E8"/>%0A    </linearGradient>%0A    <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1">%0A      <stop offset="0" stop-color="%23C58BFF"/>%0A      <stop offset=".52" stop-color="%23665BFF"/>%0A      <stop offset="1" stop-color="%2313CDEB"/>%0A    </linearGradient>%0A    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">%0A      <feGaussianBlur in="SourceAlpha" stdDeviation="18"/>%0A      <feOffset dy="12"/>%0A      <feComponentTransfer><feFuncA type="linear" slope=".32"/></feComponentTransfer>%0A      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>%0A    </filter>%0A  </defs>%0A%0A  <!-- \u79FB\u9664\u80CC\u666F\u540E\u6574\u4F53\u4E0A\u79FB\uFF0C\u4F7F\u542B\u6295\u5F71\u7684\u56FE\u6848\u5728\u753B\u5E03\u4E2D\u5782\u76F4\u5C45\u4E2D\u3002 -->%0A  <g transform="translate(0 -47.5)">%0A    <!-- Rear conversation layer -->%0A    <path d="M690 390h72c72 0 130 58 130 130v178c0 72-58 130-130 130H505"%0A          fill="none" stroke="%232868C7" stroke-width="52" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>%0A%0A    <!-- Main snippet/chat container -->%0A    <path d="M350 278h345c82 0 148 66 148 148v270c0 82-66 148-148 148H420L285 930l22-116c-61-25-105-85-105-156V426c0-82 66-148 148-148Z"%0A          fill="%230D1638" stroke="url(%23stroke)" stroke-width="48" stroke-linecap="round" stroke-linejoin="round" filter="url(%23shadow)"/>%0A%0A    <!-- Code brackets -->%0A    <g fill="none" stroke="%23F5F4FF" stroke-width="28" stroke-linecap="round" stroke-linejoin="round">%0A      <path d="m390 438-62 52 62 52"/>%0A      <path d="m548 438 62 52-62 52"/>%0A      <path d="m493 423-45 135"/>%0A    </g>%0A%0A    <!-- Snippet lines -->%0A    <g fill="%23DAD8F5">%0A      <rect x="330" y="604" width="430" height="30" rx="15" opacity=".96"/>%0A      <rect x="330" y="672" width="330" height="30" rx="15" opacity=".82"/>%0A      <rect x="330" y="740" width="230" height="30" rx="15" opacity=".68"/>%0A    </g>%0A%0A    <!-- AI badge -->%0A    <g filter="url(%23shadow)">%0A      <rect x="650" y="185" width="250" height="250" rx="68" fill="url(%23badge)"/>%0A    </g>%0A    <text x="775" y="345" text-anchor="middle" font-family="Inter, ui-sans-serif, system-ui, sans-serif"%0A          font-size="112" font-weight="800" letter-spacing="-8" fill="%23FFFFFF">AI</text>%0A%0A    <!-- Small sparkle accents -->%0A    <path d="M887 116c12 35 23 46 58 58-35 12-46 23-58 58-12-35-23-46-58-58 35-12 46-23 58-58Z" fill="%23FFFFFF"/>%0A    <path d="M938 265c7 20 14 27 34 34-20 7-27 14-34 34-7-20-14-27-34-34 20-7 27-14 34-34Z" fill="%23FFFFFF" opacity=".9"/>%0A  </g>%0A</svg>%0A';
    
    // src/style.ts
    var TOOLBAR_CSS = `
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
    var PALETTE_CSS = `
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
    var CONFIG_CSS = `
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
    
    // src/button.tsx
    function SnippetIcon({ size = 14, className }) {
      return /* @__PURE__ */ React.createElement("img", { className, src: icon_default, alt: "", width: size, height: size, draggable: false });
    }
    function makeButton(controller) {
      return function SnippetButton({ sessionId, t, useShowEntry }) {
        const showEntry = useShowEntry((value) => value);
        if (!showEntry) return null;
        return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("style", null, TOOLBAR_CSS), /* @__PURE__ */ React.createElement(
          "button",
          {
            type: "button",
            className: "cs-toolbar",
            "aria-label": t("button.label"),
            title: t("button.title"),
            onMouseDown: (event) => {
              event.preventDefault();
            },
            onClick: () => {
              controller.open(sessionId);
            }
          },
          /* @__PURE__ */ React.createElement(SnippetIcon, { size: 18, className: "cs-toolbar-logo" })
        ));
      };
    }
    
    // src/config-page.tsx
    var React2 = __toESM(require("react"), 1);
    function acceptedConfig(value) {
      return {
        showEntry: value?.showEntry !== false,
        filePath: typeof value?.filePath === "string" ? value.filePath : "",
        mergeStrategy: value?.mergeStrategy === "merge" ? "merge" : "first",
        appendNewline: value?.appendNewline === true
      };
    }
    function isAbsoluteConfigPath(value) {
      const filePath = value.trim();
      return filePath === "" || filePath.startsWith("/") || /^[A-Za-z]:[\\/]/u.test(filePath) || filePath.startsWith("\\\\");
    }
    function sameConfigDraft(left, right) {
      return left.showEntry === right.showEntry && left.filePath === right.filePath && left.mergeStrategy === right.mergeStrategy && left.appendNewline === right.appendNewline;
    }
    function ConfigPlaceholder({ message }) {
      return /* @__PURE__ */ React2.createElement("div", { className: "cs-config" }, /* @__PURE__ */ React2.createElement("style", null, CONFIG_CSS), /* @__PURE__ */ React2.createElement("p", { className: "cs-config-readonly" }, message));
    }
    function CheckboxField({ id, label, hint, checked, disabled, onChange }) {
      return /* @__PURE__ */ React2.createElement("div", { className: "cs-config-field" }, /* @__PURE__ */ React2.createElement("div", { className: "cs-config-check" }, /* @__PURE__ */ React2.createElement(
        "input",
        {
          id,
          type: "checkbox",
          checked,
          disabled,
          "aria-describedby": `${id}-hint`,
          onChange: (event) => {
            onChange(event.target.checked);
          }
        }
      ), /* @__PURE__ */ React2.createElement("label", { className: "cs-config-label", htmlFor: id }, label)), /* @__PURE__ */ React2.createElement("p", { id: `${id}-hint`, className: "cs-config-hint" }, hint));
    }
    function ConfigPage({ t, view, form }) {
      const showEntryId = React2.useId();
      const pathId = React2.useId();
      const mergeId = React2.useId();
      const newlineId = React2.useId();
      const accepted = React2.useMemo(
        () => acceptedConfig(form?.state.value),
        [form?.state.value]
      );
      const [draft, setDraft] = React2.useState(null);
      const [saving, setSaving] = React2.useState(false);
      const [saved, setSaved] = React2.useState(false);
      const [error, setError] = React2.useState(false);
      const edited = React2.useRef(false);
      const ready = form?.state.status === "ready";
      const writable = form?.state.writable === true;
      React2.useEffect(() => {
        if (!ready || edited.current) return;
        setDraft(accepted);
      }, [ready, form?.state.revision, accepted]);
      if (view === "summary") {
        return /* @__PURE__ */ React2.createElement("span", null, t("config.summary"));
      }
      if (form === void 0 || form.state.status === "unavailable") {
        return /* @__PURE__ */ React2.createElement(ConfigPlaceholder, { message: t("config.unavailable") });
      }
      if (!ready || draft === null) {
        return /* @__PURE__ */ React2.createElement(ConfigPlaceholder, { message: t("config.loading") });
      }
      const dirty = !sameConfigDraft(draft, accepted);
      const pathValid = isAbsoluteConfigPath(draft.filePath);
      const canSave = ready && writable && form.state.revision !== void 0 && dirty && pathValid && !saving;
      const markEdited = (next) => {
        edited.current = true;
        setDraft(next);
        setSaved(false);
        setError(false);
      };
      const discard = () => {
        edited.current = false;
        setDraft(accepted);
        setSaved(false);
        setError(false);
      };
      const save = async () => {
        if (!canSave) return;
        setSaving(true);
        setError(false);
        setSaved(false);
        try {
          const ok = await form.mutate([
            { op: "set", path: ["showEntry"], value: draft.showEntry },
            { op: "set", path: ["filePath"], value: draft.filePath.trim() },
            { op: "set", path: ["mergeStrategy"], value: draft.mergeStrategy },
            { op: "set", path: ["appendNewline"], value: draft.appendNewline }
          ], form.state.revision);
          if (!ok) {
            setError(true);
            return;
          }
          edited.current = false;
          setSaved(true);
        } catch {
          setError(true);
        } finally {
          setSaving(false);
        }
      };
      const disabled = !writable || saving;
      return /* @__PURE__ */ React2.createElement("div", { className: "cs-config" }, /* @__PURE__ */ React2.createElement("style", null, CONFIG_CSS), /* @__PURE__ */ React2.createElement("p", { className: "cs-config-intro" }, t("config.intro")), /* @__PURE__ */ React2.createElement(
        CheckboxField,
        {
          id: showEntryId,
          label: t("config.showEntry.label"),
          hint: t("config.showEntry.hint"),
          checked: draft.showEntry,
          disabled,
          onChange: (checked) => {
            markEdited({ ...draft, showEntry: checked });
          }
        }
      ), /* @__PURE__ */ React2.createElement("div", { className: "cs-config-field" }, /* @__PURE__ */ React2.createElement("label", { className: "cs-config-label", htmlFor: pathId }, t("config.filePath.label")), /* @__PURE__ */ React2.createElement(
        "input",
        {
          id: pathId,
          className: "cs-config-input",
          type: "text",
          value: draft.filePath,
          placeholder: t("config.filePath.placeholder"),
          disabled,
          "aria-describedby": `${pathId}-hint`,
          "aria-invalid": !pathValid,
          onChange: (event) => {
            markEdited({ ...draft, filePath: event.target.value });
          }
        }
      ), /* @__PURE__ */ React2.createElement("p", { id: `${pathId}-hint`, className: "cs-config-hint" }, t("config.filePath.hint")), !pathValid ? /* @__PURE__ */ React2.createElement("p", { className: "cs-config-error", role: "alert" }, t("config.filePath.invalid")) : null, /* @__PURE__ */ React2.createElement("p", { className: "cs-config-hint" }, t("config.lookupOrder"))), /* @__PURE__ */ React2.createElement("div", { className: "cs-config-field" }, /* @__PURE__ */ React2.createElement("label", { className: "cs-config-label", htmlFor: mergeId }, t("config.mergeStrategy.label")), /* @__PURE__ */ React2.createElement(
        "select",
        {
          id: mergeId,
          className: "cs-config-select",
          value: draft.mergeStrategy,
          disabled,
          "aria-describedby": `${mergeId}-hint`,
          onChange: (event) => {
            markEdited({
              ...draft,
              mergeStrategy: event.target.value === "merge" ? "merge" : "first"
            });
          }
        },
        /* @__PURE__ */ React2.createElement("option", { value: "first" }, t("config.mergeStrategy.first")),
        /* @__PURE__ */ React2.createElement("option", { value: "merge" }, t("config.mergeStrategy.merge"))
      ), /* @__PURE__ */ React2.createElement("p", { id: `${mergeId}-hint`, className: "cs-config-hint" }, t("config.mergeStrategy.hint"))), /* @__PURE__ */ React2.createElement(
        CheckboxField,
        {
          id: newlineId,
          label: t("config.appendNewline.label"),
          hint: t("config.appendNewline.hint"),
          checked: draft.appendNewline,
          disabled,
          onChange: (checked) => {
            markEdited({ ...draft, appendNewline: checked });
          }
        }
      ), !writable ? /* @__PURE__ */ React2.createElement("p", { className: "cs-config-readonly" }, t("config.readOnly")) : null, dirty ? /* @__PURE__ */ React2.createElement("p", { className: "cs-config-hint" }, t("config.unsaved")) : null, error ? /* @__PURE__ */ React2.createElement("p", { className: "cs-config-error", role: "alert" }, t("config.saveFailed")) : null, saved ? /* @__PURE__ */ React2.createElement("p", { className: "cs-config-success", role: "status" }, t("config.saved")) : null, /* @__PURE__ */ React2.createElement("div", { className: "cs-config-actions" }, /* @__PURE__ */ React2.createElement(
        "button",
        {
          type: "button",
          className: "cs-config-button cs-config-button-primary",
          disabled: !canSave,
          onClick: () => {
            void save();
          }
        },
        saving ? t("config.saving") : t("config.save")
      ), /* @__PURE__ */ React2.createElement(
        "button",
        {
          type: "button",
          className: "cs-config-button",
          disabled: !dirty || saving,
          onClick: discard
        },
        t("config.discard")
      )));
    }
    
    // src/constants.ts
    var SHORTCUT_ID = "chat-snippets.search";
    var PALETTE_MODAL_ID = "chat-snippets.palette";
    var CONFIG_NAMESPACE = "chat-snippets";
    var CONFIG_PAGE_KEY = `chat-snippets-dsh#${CONFIG_NAMESPACE}`;
    
    // src/locales.ts
    var NS = "chatSnippets";
    var en = {
      "shortcut.label": "Search snippets",
      "command.label": "Snippets",
      "command.description": "Open the snippet search palette",
      "button.label": "Snippets",
      "button.title": "Search snippets",
      "palette.title": "Search snippets",
      "palette.searchLabel": "Search snippets",
      "palette.placeholder": "Search by name, category, or description",
      "palette.results": "Snippets",
      "palette.loading": "Loading snippets\u2026",
      "palette.empty": "No snippets match this search.",
      "palette.noFiles": "No snippets YAML file was found.",
      "palette.source": "Source",
      "palette.refresh": "Reload snippets",
      "palette.retry": "Retry",
      "palette.close": "Close",
      "palette.hint": "\u2191\u2193 navigate \xB7 Enter insert \xB7 Esc close",
      "palette.failure.noSession": "Open a conversation to insert snippets.",
      "palette.failure.noInput": "The conversation input is unavailable.",
      "palette.failure.load": "Could not load snippets.",
      "palette.failure.insert": "Could not insert the snippet.",
      "palette.failure.blocked": "The composer is busy or unavailable.",
      "config.summary": "Search, visibility, merge, and newline settings for Chat Snippets",
      "config.intro": "Snippet content stays in YAML. This page changes where it is loaded from, how it is inserted, and whether the composer button is shown.",
      "config.showEntry.label": "Show the snippets button in the composer toolbar",
      "config.showEntry.hint": "The shortcut, the Snippets command in the / menu, and the search palette stay available when off.",
      "config.filePath.label": "Snippets YAML path",
      "config.filePath.hint": "Absolute path. Leave empty to search the workspace and home directories automatically.",
      "config.filePath.placeholder": "/absolute/path/to/chat-snippets.yaml",
      "config.filePath.invalid": "Enter an absolute path, or leave the field empty.",
      "config.lookupOrder": "Automatic lookup order: workspace .vscode/chat-snippets.yaml \u2192 workspace .dsh/chat-snippets.yaml \u2192 ~/.dsh/chat-snippets.yaml \u2192 ~/.vscode/chat-snippets.yaml",
      "config.mergeStrategy.label": "Multiple YAML files",
      "config.mergeStrategy.hint": "Used when more than one file is found.",
      "config.mergeStrategy.first": "Use the first file",
      "config.mergeStrategy.merge": "Merge all files",
      "config.appendNewline.label": "Append a newline after inserted snippets",
      "config.appendNewline.hint": "The existing YAML trailing newline is removed first.",
      "config.save": "Save",
      "config.saving": "Saving\u2026",
      "config.saved": "Saved. Reopen the snippet palette to use the updated lookup and insertion settings.",
      "config.saveFailed": "Could not save settings.",
      "config.discard": "Discard",
      "config.readOnly": "These settings are read-only in this profile.",
      "config.unavailable": "Configuration is unavailable.",
      "config.loading": "Loading settings\u2026",
      "config.unsaved": "Unsaved changes"
    };
    var zh = {
      "shortcut.label": "\u641C\u7D22\u7247\u6BB5",
      "command.label": "\u7247\u6BB5",
      "command.description": "\u6253\u5F00\u7247\u6BB5\u641C\u7D22\u9762\u677F",
      "button.label": "\u7247\u6BB5",
      "button.title": "\u641C\u7D22\u7247\u6BB5",
      "palette.title": "\u641C\u7D22\u7247\u6BB5",
      "palette.searchLabel": "\u641C\u7D22\u7247\u6BB5",
      "palette.placeholder": "\u6309\u540D\u79F0\u3001\u5206\u7C7B\u6216\u63CF\u8FF0\u641C\u7D22",
      "palette.results": "\u7247\u6BB5",
      "palette.loading": "\u6B63\u5728\u52A0\u8F7D\u7247\u6BB5\u2026",
      "palette.empty": "\u6CA1\u6709\u5339\u914D\u7684\u7247\u6BB5\u3002",
      "palette.noFiles": "\u672A\u627E\u5230\u7247\u6BB5 YAML \u6587\u4EF6\u3002",
      "palette.source": "\u6765\u6E90",
      "palette.refresh": "\u91CD\u65B0\u52A0\u8F7D\u7247\u6BB5",
      "palette.retry": "\u91CD\u8BD5",
      "palette.close": "\u5173\u95ED",
      "palette.hint": "\u2191\u2193 \u9009\u62E9 \xB7 Enter \u63D2\u5165 \xB7 Esc \u5173\u95ED",
      "palette.failure.noSession": "\u8BF7\u5148\u6253\u5F00\u4E00\u4E2A\u5BF9\u8BDD\uFF0C\u518D\u63D2\u5165\u7247\u6BB5\u3002",
      "palette.failure.noInput": "\u5F53\u524D\u5BF9\u8BDD\u8F93\u5165\u6846\u4E0D\u53EF\u7528\u3002",
      "palette.failure.load": "\u65E0\u6CD5\u52A0\u8F7D\u7247\u6BB5\u3002",
      "palette.failure.insert": "\u65E0\u6CD5\u63D2\u5165\u7247\u6BB5\u3002",
      "palette.failure.blocked": "\u8F93\u5165\u6846\u6B63\u5728\u63D0\u4EA4\u6216\u5F53\u524D\u4E0D\u53EF\u7528\u3002",
      "config.summary": "Chat Snippets \u7684\u67E5\u627E\u3001\u663E\u793A\u3001\u5408\u5E76\u548C\u6362\u884C\u8BBE\u7F6E",
      "config.intro": "\u7247\u6BB5\u5185\u5BB9\u4ECD\u4FDD\u5B58\u5728 YAML \u4E2D\uFF1B\u8FD9\u91CC\u914D\u7F6E\u6587\u4EF6\u4ECE\u54EA\u91CC\u8BFB\u53D6\u3001\u5982\u4F55\u63D2\u5165\uFF0C\u4EE5\u53CA\u662F\u5426\u663E\u793A\u8F93\u5165\u6846\u6309\u94AE\u3002",
      "config.showEntry.label": "\u5728\u8F93\u5165\u6846\u5DE5\u5177\u680F\u663E\u793A\u7247\u6BB5\u6309\u94AE",
      "config.showEntry.hint": "\u5173\u95ED\u540E\u4ECD\u53EF\u4F7F\u7528\u5FEB\u6377\u952E\u3001/ \u83DC\u5355\u4E2D\u7684\u201C\u7247\u6BB5\u201D\u547D\u4EE4\u548C\u641C\u7D22\u9762\u677F\u3002",
      "config.filePath.label": "\u7247\u6BB5 YAML \u8DEF\u5F84",
      "config.filePath.hint": "\u7EDD\u5BF9\u8DEF\u5F84\uFF1B\u7559\u7A7A\u65F6\u81EA\u52A8\u67E5\u627E\u5DE5\u4F5C\u533A\u548C\u7528\u6237\u76EE\u5F55\u3002",
      "config.filePath.placeholder": "/absolute/path/to/chat-snippets.yaml",
      "config.filePath.invalid": "\u8BF7\u8F93\u5165\u7EDD\u5BF9\u8DEF\u5F84\uFF0C\u6216\u7559\u7A7A\u3002",
      "config.lookupOrder": "\u81EA\u52A8\u67E5\u627E\u987A\u5E8F\uFF1A\u5DE5\u4F5C\u533A .vscode/chat-snippets.yaml \u2192 \u5DE5\u4F5C\u533A .dsh/chat-snippets.yaml \u2192 ~/.dsh/chat-snippets.yaml \u2192 ~/.vscode/chat-snippets.yaml",
      "config.mergeStrategy.label": "\u591A\u4E2A YAML \u6587\u4EF6",
      "config.mergeStrategy.hint": "\u627E\u5230\u591A\u4E2A\u6587\u4EF6\u65F6\u751F\u6548\u3002",
      "config.mergeStrategy.first": "\u53EA\u4F7F\u7528\u7B2C\u4E00\u4E2A\u6587\u4EF6",
      "config.mergeStrategy.merge": "\u5408\u5E76\u6240\u6709\u6587\u4EF6",
      "config.appendNewline.label": "\u63D2\u5165\u540E\u5728\u7247\u6BB5\u672B\u5C3E\u8FFD\u52A0\u6362\u884C",
      "config.appendNewline.hint": "\u539F\u6709 YAML \u672B\u5C3E\u6362\u884C\u4F1A\u5148\u88AB\u53BB\u6389\u3002",
      "config.save": "\u4FDD\u5B58",
      "config.saving": "\u6B63\u5728\u4FDD\u5B58\u2026",
      "config.saved": "\u5DF2\u4FDD\u5B58\u3002\u67E5\u627E\u548C\u63D2\u5165\u8BBE\u7F6E\u4F1A\u5728\u4E0B\u6B21\u6253\u5F00\u7247\u6BB5\u9762\u677F\u65F6\u751F\u6548\u3002",
      "config.saveFailed": "\u4FDD\u5B58\u8BBE\u7F6E\u5931\u8D25\u3002",
      "config.discard": "\u653E\u5F03\u66F4\u6539",
      "config.readOnly": "\u5F53\u524D\u914D\u7F6E\u4E3A\u53EA\u8BFB\u3002",
      "config.unavailable": "\u914D\u7F6E\u4E0D\u53EF\u7528\u3002",
      "config.loading": "\u6B63\u5728\u52A0\u8F7D\u8BBE\u7F6E\u2026",
      "config.unsaved": "\u6709\u672A\u4FDD\u5B58\u7684\u66F4\u6539"
    };
    
    // src/snippet-api.ts
    async function fetchSnippetPayload(sessionId, signal) {
      const response = await fetch(`/api/chat-snippets/snippets?sessionId=${encodeURIComponent(sessionId)}`, { signal });
      if (!response.ok) throw new Error(`snippets request failed: ${response.status}`);
      const body = await response.json();
      return {
        snippets: Array.isArray(body.snippets) ? body.snippets : [],
        files: stringList(body.files),
        searched: stringList(body.searched),
        errors: errorList(body.errors)
      };
    }
    function stringList(value) {
      return Array.isArray(value) ? value.filter((item) => typeof item === "string") : [];
    }
    function errorList(value) {
      if (!Array.isArray(value)) return [];
      return value.flatMap((entry) => {
        if (entry === null || typeof entry !== "object") return [];
        const error = entry;
        if (typeof error.message !== "string") return [];
        return [{
          ...typeof error.file === "string" ? { file: error.file } : {},
          message: error.message
        }];
      });
    }
    
    // src/palette-controller.ts
    var EMPTY = {
      open: false,
      loading: false,
      snippets: [],
      files: [],
      searched: [],
      errors: [],
      failure: null
    };
    function createStore() {
      let state = EMPTY;
      const listeners = /* @__PURE__ */ new Set();
      return {
        getSnapshot: () => state,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => {
            listeners.delete(listener);
          };
        },
        update: (update) => {
          const next = update(state);
          if (next === state) return;
          state = next;
          for (const listener of listeners) listener();
        }
      };
    }
    var PaletteController = class {
      constructor(sessions) {
        this.sessions = sessions;
      }
      sessions;
      state = createStore();
      input;
      span;
      sessionId;
      previousFocus = null;
      abort;
      isOpen() {
        return this.state.getSnapshot().open;
      }
      toggle(sessionId) {
        if (this.isOpen()) this.close({ restoreFocus: true });
        else this.open(sessionId);
      }
      open(sessionId) {
        this.abort?.abort();
        this.abort = void 0;
        this.input = void 0;
        this.span = void 0;
        this.sessionId = sessionId;
        this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (sessionId === void 0) {
          this.state.update(() => ({ ...EMPTY, open: true, failure: "no-session" }));
          return;
        }
        const scope = this.sessions.scope(sessionId);
        const conversation = conversationOf(scope);
        let input;
        let failure = null;
        try {
          input = conversation?.input.for(scope);
          if (input === void 0) failure = "no-input";
        } catch {
          failure = "no-input";
        }
        if (input === void 0) {
          this.state.update(() => ({ ...EMPTY, open: true, failure }));
          return;
        }
        this.input = input;
        try {
          this.span = input.actions.captureInsertion();
        } catch {
          this.input = void 0;
          this.span = void 0;
          this.state.update(() => ({ ...EMPTY, open: true, failure: "no-input" }));
          return;
        }
        this.state.update(() => ({ ...EMPTY, open: true, loading: true }));
        void this.load(sessionId);
      }
      close(options = {}) {
        this.abort?.abort();
        this.abort = void 0;
        this.input = void 0;
        this.span = void 0;
        this.sessionId = void 0;
        this.state.update((state) => ({ ...state, open: false, loading: false, failure: null }));
        if (options.restoreFocus === true) {
          const target = this.previousFocus;
          this.previousFocus = null;
          if (target !== null) {
            queueMicrotask(() => {
              if (target.isConnected) target.focus();
            });
          }
        } else {
          this.previousFocus = null;
        }
      }
      refresh() {
        if (!this.isOpen() || this.sessionId === void 0) return;
        this.state.update((state) => ({ ...state, loading: true, failure: null }));
        void this.load(this.sessionId);
      }
      insert(item) {
        const input = this.input;
        const span = this.span;
        if (input === void 0 || span === void 0) {
          this.state.update((state) => ({ ...state, failure: "no-input" }));
          return false;
        }
        let accepted = false;
        let blocked = false;
        try {
          accepted = input.actions.insertText(item.content, span);
          if (!accepted) {
            const result = input.requestDraftInitialization({
              prompt: item.content,
              whenDraftExists: "append"
            });
            accepted = result === "applied";
            blocked = result === "blocked";
          }
        } catch {
          accepted = false;
        }
        if (!accepted) {
          this.state.update((state) => ({ ...state, failure: blocked ? "blocked" : "insert" }));
          return false;
        }
        this.close();
        input.focus();
        return true;
      }
      dispose() {
        this.abort?.abort();
        this.abort = void 0;
        this.input = void 0;
        this.span = void 0;
        this.sessionId = void 0;
        this.previousFocus = null;
        this.state.update((state) => ({ ...state, open: false, loading: false, failure: null }));
      }
      async load(sessionId) {
        this.abort?.abort();
        const abort = new AbortController();
        this.abort = abort;
        try {
          const payload = await fetchSnippetPayload(sessionId, abort.signal);
          if (abort.signal.aborted) return;
          this.state.update((state) => ({
            ...state,
            loading: false,
            snippets: payload.snippets,
            files: payload.files,
            searched: payload.searched,
            errors: payload.errors,
            failure: null
          }));
        } catch {
          if (abort.signal.aborted) return;
          this.state.update((state) => ({ ...state, loading: false, failure: "load" }));
        }
      }
    };
    function conversationOf(scope) {
      return scope?.get("conversation");
    }
    
    // src/palette-view.tsx
    var React3 = __toESM(require("react"), 1);
    var import_browser = __toESM(require_browser(), 1);
    function SearchGlyph() {
      return /* @__PURE__ */ React3.createElement("svg", { className: "cs-search-icon", width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ React3.createElement("circle", { cx: "7", cy: "7", r: "4.5", stroke: "currentColor", strokeWidth: "1.4" }), /* @__PURE__ */ React3.createElement("path", { d: "m10.5 10.5 3 3", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round" }));
    }
    function CloseGlyph() {
      return /* @__PURE__ */ React3.createElement("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "none", "aria-hidden": "true" }, /* @__PURE__ */ React3.createElement("path", { d: "m4 4 8 8M12 4l-8 8", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round" }));
    }
    function trapTab(event, dialog) {
      if (dialog === null) return;
      const focusable = [...dialog.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )];
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    function failureText(failure, t) {
      switch (failure) {
        case "no-session":
          return t("palette.failure.noSession");
        case "no-input":
          return t("palette.failure.noInput");
        case "load":
          return t("palette.failure.load");
        case "insert":
          return t("palette.failure.insert");
        case "blocked":
          return t("palette.failure.blocked");
      }
    }
    function ErrorList({ errors }) {
      return /* @__PURE__ */ React3.createElement("div", { className: "cs-warning", role: "status" }, errors.map((error, index) => /* @__PURE__ */ React3.createElement("div", { key: `${error.file ?? ""}:${index}` }, error.message, error.file === void 0 ? null : /* @__PURE__ */ React3.createElement("div", { className: "cs-warning-detail" }, error.file))));
    }
    function Palette({ controller, t }) {
      const state = React3.useSyncExternalStore(
        controller.state.subscribe,
        controller.state.getSnapshot,
        controller.state.getSnapshot
      );
      const [query, setQuery] = React3.useState("");
      const [selected, setSelected] = React3.useState(0);
      const inputRef = React3.useRef(null);
      const dialogRef = React3.useRef(null);
      const listRef = React3.useRef(null);
      const wasOpen = React3.useRef(false);
      const results = React3.useMemo(
        () => (0, import_browser.searchSnippets)(state.snippets, query),
        [state.snippets, query]
      );
      const blocked = state.failure === "no-session" || state.failure === "no-input";
      const close = React3.useCallback(() => {
        controller.close({ restoreFocus: true });
      }, [controller]);
      React3.useEffect(() => {
        if (state.open && !wasOpen.current) {
          setQuery("");
          setSelected(0);
          const target = blocked ? dialogRef.current : inputRef.current;
          target?.focus();
        }
        wasOpen.current = state.open;
      }, [state.open, blocked]);
      React3.useEffect(() => {
        setSelected(0);
      }, [query, state.snippets]);
      React3.useEffect(() => {
        if (!state.open) return;
        listRef.current?.querySelector(`[data-option-index="${selected}"]`)?.scrollIntoView({ block: "nearest" });
      }, [selected, state.open]);
      if (!state.open) return null;
      const onDialogKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        if (event.key === "Tab") {
          trapTab(event, dialogRef.current);
          return;
        }
        if (event.target !== inputRef.current) return;
        if (event.key === "ArrowDown") {
          event.preventDefault();
          if (results.length > 0) setSelected((value) => (value + 1) % results.length);
          return;
        }
        if (event.key === "ArrowUp") {
          event.preventDefault();
          if (results.length > 0) setSelected((value) => (value - 1 + results.length) % results.length);
          return;
        }
        if (event.key === "Enter") {
          event.preventDefault();
          const item = results[selected];
          if (item !== void 0) controller.insert(item);
        }
      };
      const banners = [];
      if (state.failure === "insert" || state.failure === "blocked") {
        banners.push(
          /* @__PURE__ */ React3.createElement("div", { key: "insert-failure", className: "cs-error", role: "alert" }, failureText(state.failure, t))
        );
      }
      if (state.errors.length > 0) {
        banners.push(/* @__PURE__ */ React3.createElement(ErrorList, { key: "read-errors", errors: state.errors }));
      }
      let body;
      if (blocked) {
        body = /* @__PURE__ */ React3.createElement("div", { className: "cs-message" }, failureText(state.failure, t));
      } else if (state.loading) {
        body = /* @__PURE__ */ React3.createElement("div", { className: "cs-running", role: "status" }, t("palette.loading"));
      } else if (state.failure === "load") {
        body = /* @__PURE__ */ React3.createElement("div", { className: "cs-empty" }, /* @__PURE__ */ React3.createElement("div", { className: "cs-message cs-message-error", role: "alert" }, failureText("load", t)), /* @__PURE__ */ React3.createElement("button", { type: "button", className: "cs-link", onClick: () => {
          controller.refresh();
        } }, t("palette.retry")));
      } else if (results.length > 0) {
        body = /* @__PURE__ */ React3.createElement(React3.Fragment, null, banners, /* @__PURE__ */ React3.createElement(
          "div",
          {
            id: "cs-results",
            ref: listRef,
            role: "listbox",
            "aria-label": t("palette.results"),
            className: "cs-list"
          },
          results.map((item, index) => /* @__PURE__ */ React3.createElement(
            "div",
            {
              key: `${item.category}:${item.name}:${index}`,
              id: `cs-option-${index}`,
              role: "option",
              "aria-selected": index === selected,
              "data-option-index": index,
              className: index === selected ? "cs-option cs-option-selected" : "cs-option",
              onMouseMove: () => {
                setSelected(index);
              },
              onClick: () => {
                controller.insert(item);
              }
            },
            /* @__PURE__ */ React3.createElement("div", { className: "cs-option-head" }, /* @__PURE__ */ React3.createElement("span", { className: "cs-name" }, item.name), /* @__PURE__ */ React3.createElement("span", { className: "cs-category" }, item.category)),
            item.description === void 0 ? null : /* @__PURE__ */ React3.createElement("div", { className: "cs-description" }, item.description)
          ))
        ));
      } else {
        const paths = state.searched.length > 0 ? /* @__PURE__ */ React3.createElement("ul", { className: "cs-paths" }, state.searched.map((path) => /* @__PURE__ */ React3.createElement("li", { key: path }, /* @__PURE__ */ React3.createElement("code", null, path)))) : null;
        body = /* @__PURE__ */ React3.createElement("div", { className: "cs-empty" }, banners, state.files.length === 0 ? /* @__PURE__ */ React3.createElement("div", null, t("palette.noFiles")) : /* @__PURE__ */ React3.createElement("div", null, t("palette.empty")), state.files.length === 0 ? paths : null);
      }
      return /* @__PURE__ */ React3.createElement(
        "div",
        {
          className: "cs-overlay",
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) close();
          }
        },
        /* @__PURE__ */ React3.createElement("style", null, PALETTE_CSS),
        /* @__PURE__ */ React3.createElement(
          "div",
          {
            ref: dialogRef,
            className: "cs-dialog",
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "cs-palette-title",
            "data-shortcut-modal": PALETTE_MODAL_ID,
            tabIndex: -1,
            onKeyDown: onDialogKeyDown
          },
          /* @__PURE__ */ React3.createElement("h2", { id: "cs-palette-title", className: "cs-sr" }, t("palette.title")),
          /* @__PURE__ */ React3.createElement("div", { className: "cs-search" }, /* @__PURE__ */ React3.createElement(SearchGlyph, null), /* @__PURE__ */ React3.createElement(
            "input",
            {
              ref: inputRef,
              className: "cs-input",
              value: query,
              onChange: (event) => {
                setQuery(event.target.value);
              },
              placeholder: t("palette.placeholder"),
              "aria-label": t("palette.searchLabel"),
              role: "combobox",
              "aria-autocomplete": "list",
              "aria-controls": "cs-results",
              "aria-expanded": results.length > 0,
              "aria-activedescendant": results.length > 0 ? `cs-option-${selected}` : void 0,
              disabled: blocked
            }
          ), /* @__PURE__ */ React3.createElement(
            "button",
            {
              type: "button",
              className: "cs-icon-button",
              "aria-label": t("palette.close"),
              onClick: close
            },
            /* @__PURE__ */ React3.createElement(CloseGlyph, null)
          )),
          /* @__PURE__ */ React3.createElement("div", { className: "cs-body" }, body),
          /* @__PURE__ */ React3.createElement("div", { className: "cs-footer" }, /* @__PURE__ */ React3.createElement("span", { className: "cs-source", title: state.files.join("\n") }, state.files.length > 0 ? `${t("palette.source")}: ${state.files[0]}${state.files.length > 1 ? ` +${state.files.length - 1}` : ""}` : ""), /* @__PURE__ */ React3.createElement("div", { className: "cs-footer-actions" }, !blocked ? /* @__PURE__ */ React3.createElement("button", { type: "button", className: "cs-link", onClick: () => {
            controller.refresh();
          } }, t("palette.refresh")) : null, /* @__PURE__ */ React3.createElement("span", { className: "cs-hint" }, t("palette.hint"))))
        )
      );
    }
    function makePalette(controller) {
      return function PaletteEntry({ t }) {
        return /* @__PURE__ */ React3.createElement(Palette, { controller, t });
      };
    }
    
    // src/client.tsx
    var inject = ["slots", "locale", "configForms", "shortcuts", "sessions", "sidebarRight"];
    function sessionIdFromTarget(target) {
      if (target === null || typeof target !== "object") return void 0;
      const closest = target.closest;
      if (typeof closest !== "function") return void 0;
      const container = closest.call(target, "[data-conversation-session]");
      const id = container?.getAttribute("data-conversation-session");
      return id === null || id === "" ? void 0 : id ?? void 0;
    }
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { en, zh }), "chat-snippets: locale");
      const t = ctx.locale.bind(NS);
      const controller = new PaletteController(ctx.sessions);
      ctx.effect(() => () => controller.dispose(), "chat-snippets: palette controller");
      const resolveShortcut = (context) => {
        if (context.modal !== null && context.modal !== PALETTE_MODAL_ID) {
          return { status: "pass" };
        }
        if (controller.isOpen()) {
          return {
            status: "handled",
            run: () => {
              controller.close({ restoreFocus: true });
            }
          };
        }
        const sessionId = sessionIdFromTarget(context.target) ?? ctx.sidebarRight.mounted.getSnapshot();
        return {
          status: "handled",
          run: () => {
            controller.open(sessionId);
          }
        };
      };
      ctx.effect(
        () => ctx.shortcuts.register({
          id: SHORTCUT_ID,
          label: () => t("shortcut.label"),
          aliases: ["snippets", "snippet search"],
          defaults: {
            "desktop:macos": { code: "Slash", modifiers: ["primary", "alt"] },
            "desktop:windows": { code: "Slash", modifiers: ["primary", "alt"] },
            "desktop:linux": { code: "Slash", modifiers: ["primary", "alt"] },
            "web:macos": { code: "Slash", modifiers: ["primary", "alt"] },
            "web:windows": { code: "Slash", modifiers: ["primary", "alt"] },
            "web:linux": { code: "Comma", modifiers: ["primary", "shift"] }
          },
          regions: ["page", "editable"],
          modals: [PALETTE_MODAL_ID],
          resolve: resolveShortcut
        }),
        "chat-snippets: shortcut"
      );
      ctx.inject(["commandUi"], (scope) => {
        scope.effect(() => scope.commandUi.register({
          name: "snippets",
          label: () => t("command.label"),
          description: () => t("command.description"),
          icon: SnippetIcon,
          available: () => true,
          ui: {
            kind: "action",
            run: (session) => {
              controller.open(session.sessionId);
            }
          }
        }), "chat-snippets: slash command");
      });
      ctx.slots.inject("shell.overlay", () => ctx.slots.register({
        name: "shell.overlay",
        id: "chat-snippets.palette",
        order: 100,
        locale: NS
      }, makePalette(controller)));
      const configForm = ctx.configForms.get(CONFIG_NAMESPACE);
      const showEntrySource = {
        getSnapshot: () => configForm.getSnapshot().value?.showEntry !== false,
        subscribe: (listener) => configForm.subscribe(listener)
      };
      ctx.slots.inject("conversation.input.left", () => ctx.slots.register({
        name: "conversation.input.left",
        id: "chat-snippets.button",
        order: 10,
        locale: NS,
        label: () => t("button.label"),
        inject: () => ({ hooks: { showEntry: showEntrySource } })
      }, makeButton(controller)));
      ctx.slots.inject("plugins.row.config", () => ctx.slots.register({
        name: "plugins.row.config",
        key: CONFIG_PAGE_KEY,
        locale: NS
      }, ConfigPage));
    }
    
    return module.exports;
  }
});
