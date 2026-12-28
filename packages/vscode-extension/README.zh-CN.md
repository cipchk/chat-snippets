# ChatSnippets

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)
[![Visual Studio Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)

> **English version: [README.md](README.md)**

管理常用文本片段（Snippet），一键复制并粘贴到 AI 对话输入框。

## 功能

- 侧边栏树形展示，按分类组织你的文本模板
- 点击节点 → 自动复制到剪贴板 → 1.5 秒后自动粘贴
- 数据以 YAML 文件存储，支持 Git 版本管理和手动编辑
- 支持工作区级 / 用户级 / 自定义路径三种存储模式

## YAML 文件存放位置

插件按以下优先级查找 `chat-snippets.yaml`（未设置 `chatSnippets.filePath` 时）：

**1. 工作区级** — 跟随当前项目，可通过 Git 共享
```
your-project/.vscode/chat-snippets.yaml
```

**2. 用户级** — 全局生效，仅自己可用
```
~/.vscode/chat-snippets.yaml
```

**3. 自定义路径** — 任意位置，通过 VSCode 设置指定
```json
// settings.json
{
  "chatSnippets.filePath": "/path/to/your/snippets.yaml"
}
```

> **优先级**：插件使用**第一个**找到的文件。如需合并多个文件，将 `chatSnippets.mergeStrategy` 设为 `"merge"`。详见[配置](#配置)。

## 使用

1. 点击侧边栏中的 Snippet 节点
2. 内容自动复制到剪贴板
3. 在延迟时间内点击 AI 对话输入框聚焦
4. 自动粘贴完成

## 快捷键

| 快捷键 | 命令 | 说明 |
|--------|------|------|
| `Cmd+/`（macOS）/ `Ctrl+/`（Windows/Linux） | `ChatSnippets: Search Snippet` | 打开 QuickPick 搜索面板，搜索并插入片段 |

> 可在 VSCode 快捷键设置（`Cmd+K Cmd+S`）中自定义或禁用这些快捷键。

## 配置

| 设置项 | 默认值 | 说明 |
|--------|--------|------|
| `chatSnippets.showEntry` | `true` | 是否显示侧边栏；关闭后命令、快捷键和 QuickPick 仍可使用 |
| `chatSnippets.filePath` | `""` | YAML 文件绝对路径（空 = 自动查找） |
| `chatSnippets.mergeStrategy` | `"first"` | 多文件合并策略（first / merge） |
| `chatSnippets.pasteDelay` | `1500` | 复制到粘贴的延迟时间（毫秒） |
| `chatSnippets.appendNewline` | `false` | 是否在内容后追加换行符 |

> **终端用户提示**：如果在终端（如 Claude Code 终端）中使用，终端的焦点管理更直接，可将 `pasteDelay` 设为 `100` 毫秒，粘贴几乎无等待。

## YAML 数据格式

在 `.vscode/chat-snippets.yaml` 中定义你的片段：

```yaml
version: 1
snippets:
  - name: Code Review
    content: |
      请帮我审查以下代码变更，重点关注：
      1. 逻辑正确性
      2. 潜在的性能问题
      3. 代码风格一致性
    category: 通用

  - name: Commit Message
    content: |
      feat: 简要描述变更内容
    category: 通用

  - name: Component
    content: |
      请使用 Angular 生成一个组件，包含模板和样式。
    category: Angular
```

## 开发

```bash
pnpm run watch    # 监听编译
pnpm run compile  # 编译
pnpm run package  # 打包 .vsix
pnpm run typecheck # 类型检查
```

按 `F5` 启动扩展开发主机进行调试。

## 许可证

[MIT](LICENSE) © 2026 cipchk

---

> 本项目从零开始由 **DeepSeek** 完成开发。
