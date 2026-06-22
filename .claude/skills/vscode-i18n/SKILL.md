---
name: vscode-i18n
description: Use when adding or modifying internationalization (i18n) support for this VSCode extension - covers package.nls.json, bundle.l10n.json, and vscode.l10n.t() API.
---

# VSCode Extension i18n Reference

本插件默认语言为中文，支持英文。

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

翻译文件放在项目根目录：

| 文件 | 语言 | 示例 |
|------|------|------|
| `package.nls.json` | 中文（默认） | `"command.insert.title": "插入 Snippet"` |
| `package.nls.en.json` | 英文 | `"command.insert.title": "Insert Snippet"` |

键名与 `package.json` 中的 `%key%` 对应。

## 源码字符串

使用 `vscode.l10n.t()` API（需要 `engines.vscode >= ^1.73.0`）：

```typescript
vscode.l10n.t("Hello World");                                    // 简单字符串
vscode.l10n.t("Found {0} files in {1}", count, folder);          // 带占位符
```

翻译文件放在 `l10n/` 目录：

| 文件 | 语言 |
|------|------|
| `l10n/bundle.l10n.json` | 中文（默认） |
| `l10n/bundle.l10n.en.json` | 英文 |

新增字符串时同步更新两个 bundle 文件。
