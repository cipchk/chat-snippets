# ChatSnippets

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)
[![Visual Studio Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)

ChatSnippets 将可复用的文本片段保存在 YAML 中，并帮助你把它们插入 AI 对话输入框。它提供 VSCode 和 DeepSeek Harness（DSH）两种集成，二者共用同一份 `chat-snippets.yaml` 格式。

[English](README.md) | 简体中文

## 安装

- **VSCode** — 从 [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets) 安装 ChatSnippets。
- **DeepSeek Harness（DSH）** — 打开 **插件 → 添加插件**，输入 `chat-snippets-dsh`（[npm](https://www.npmjs.com/package/chat-snippets-dsh)）。

## 模板

模板保存在 `chat-snippets.yaml` 中，两个集成使用相同的字段格式：

```yaml
version: 1
snippets:
  - name: Code Review
    category: 通用
    description: 审查代码变更
    content: |-
      请帮我审查以下代码变更，重点关注正确性、性能和代码风格。
```

- `name`、`category`、`content` 必填且不能为空。
- `description` 可选。
- `content` 支持纯文本和 Markdown。

作为工作区共享文件时，可使用 `.vscode/chat-snippets.yaml`。完整的文件查找与合并规则见各自的宿主文档。

## 使用

在宿主提供的片段界面中，按名称、分类或描述查找模板，并将其插入当前 AI 对话输入框。搜索不包含模板正文，片段也不会自动发送。

各宿主不同的操作方式、快捷键和设置见各自的 README：

- [VSCode 扩展](packages/vscode-extension/README.zh-CN.md)
- [DeepSeek Harness 插件](packages/dsh-plugin/README.md) · [中文详情](packages/dsh-plugin/docs/DETAIL.zh.md)

## 许可证

[MIT](LICENSE) © 2026 cipchk
