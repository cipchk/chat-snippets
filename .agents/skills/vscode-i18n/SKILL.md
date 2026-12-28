---
name: vscode-i18n
description: Use when adding or modifying internationalization (i18n) support for this VSCode extension - covers package.nls.json, bundle.l10n.json, and vscode.l10n.t() API.
---

# VSCode Extension i18n Reference

清单文案的默认文件 `package.nls.json` 是英文，中文在 `package.nls.zh-cn.json`；运行时源字符串以中文为 key，默认 `l10n/bundle.l10n.json`，英文在 `l10n/bundle.l10n.en.json`。

## package.json 静态文本

`package.json` 中使用 `%key%` 引用翻译：

```json
{
  "l10n": "./l10n",
  "displayName": "%extension.displayName%",
  "description": "%extension.description%",
  "contributes": {
    "commands": [{
      "command": "chatSnippets.insert",
      "title": "%command.insert.title%"
    }],
    "configuration": {
      "properties": {
        "chatSnippets.pasteDelay": {
          "description": "%config.pasteDelay.description%"
        }
      }
    }
  }
}
```

清单文案位于 `packages/vscode-extension/`：

| 文件 | 用途 |
|------|------|
| `package.nls.json` | 默认清单文案（英文） |
| `package.nls.en.json` | 英文清单文案 |
| `package.nls.zh-cn.json` | 中文清单文案 |

键名与 `package.json` 中的 `%key%` 对应；新增清单文案时同步更新这三个文件。

## 源码字符串

使用 `vscode.l10n.t()` API（当前 `engines.vscode` 为 `^1.85.0`）：

```typescript
vscode.l10n.t("Hello World");                                    // 简单字符串
vscode.l10n.t("Found {0} files in {1}", count, folder);          // 带占位符
```

运行时翻译文件位于 `packages/vscode-extension/l10n/`：

| 文件 | 语言 |
|------|------|
| `l10n/bundle.l10n.json` | 中文（默认） |
| `l10n/bundle.l10n.en.json` | 英文 |

新增字符串时同步更新两个 bundle 文件。
