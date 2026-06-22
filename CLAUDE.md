# ChatSnippets — VSCode 扩展

管理常用文本片段，点击后复制到剪贴板并自动粘贴到 AI 对话输入框。

## 核心流程

用户点击侧边栏 Snippet 节点 → 复制到剪贴板 → 1.5 秒延迟 → 自动粘贴

## 技术栈

TypeScript + VSCode Extension API + js-yaml（解析 YAML）

## 文件结构

```
chat-snippets/
├── esbuild.js                 # esbuild 构建脚本（bundle 依赖）
├── src/
│   ├── extension.ts          # 入口（activate）
│   ├── treeView/
│   │   ├── provider.ts       # TreeDataProvider
│   │   └── nodes.ts          # Category / Snippet 节点
│   ├── storage/
│   │   └── yamlLoader.ts     # YAML 查找、加载、合并
│   └── commands/
│       ├── insert.ts         # 复制 → 延迟 → 粘贴
│       └── quickPick.ts      # QuickPick 搜索面板
├── l10n/
│   ├── bundle.l10n.json       # 源码字符串 — 中文（默认）
│   └── bundle.l10n.en.json    # 源码字符串 — 英文
├── package.nls.json           # package.json 静态文本 — 英文（默认，Marketplace 使用）
├── package.nls.en.json        # package.json 静态文本 — 英文（显式）
├── package.nls.zh-cn.json     # package.json 静态文本 — 中文
├── resources/icon.svg         # 活动栏图标
├── .vscode/chat-snippets.yaml # 默认 YAML 文件
├── .claude/
│   ├── settings.json
│   └── skills/
│       ├── vscode-ext-dev/  # VSCode 扩展开发参考
│       ├── vscode-i18n/     # 国际化参考
│       └── vscode-publish/  # Marketplace 发布
└── CLAUDE.md
```

## 开发命令

```bash
pnpm run watch   # 监听编译
pnpm run compile # 编译
pnpm run package # 打包 .vsix
pnpm run typecheck # 类型检查
```

调试：按 `F5` → 扩展开发主机；改代码后 `pnpm run compile` + `Cmd+R` 重载。

## 工作流

- **每次修改 `src/` 目录代码后，自动执行 `pnpm run compile` 重新编译**，确保产物与源码一致，再进下一步操作。

## 数据模型

```yaml
version: 1
snippets:
  - name: Code Review
    content: |
      请帮我审查以下代码变更...
    category: 通用
```

- `name`（必填）、`content`（必填）、`category`（必填）、`description`（可选）
- 内容支持纯文本和 Markdown，包含 ` ``` ` 等符号无需转义

### YAML 文件查找

1. `chatSnippets.filePath` 配置的绝对路径（最高优先级）
2. 工作区根目录 `.vscode/chat-snippets.yaml`
3. `~/.vscode/chat-snippets.yaml`

`chatSnippets.mergeStrategy`：`"first"`（默认，只取第一个） / `"merge"`（合并所有）

## 配置项

| ID | 类型 | 默认值 | scope | 说明 |
|----|------|--------|-------|------|
| `chatSnippets.filePath` | `string` | `""` | machine | YAML 文件路径（空=自动查找） |
| `chatSnippets.mergeStrategy` | `"first"\|"merge"` | `"first"` | window | 多文件合并策略 |
| `chatSnippets.pasteDelay` | `number` | `1500` | window | 延迟粘贴毫秒数 |
| `chatSnippets.appendNewline` | `boolean` | `false` | window | 是否在内容后追加换行符 |
| `chatSnippets.appendNewline` | `boolean` | `false` | window | 是否在内容后追加换行符 |

## 命令

| ID | 标题 | 说明 |
|----|------|------|
| `chatSnippets.insert` | Insert Snippet | 复制内容并延迟粘贴（由树节点点击触发） |
| `chatSnippets.quickPick` | Search Snippet | 弹出 QuickPick 搜索面板，选择后自动插入（快捷键 `Cmd+/`） |
| `chatSnippets.refresh` | Refresh | 重新加载 YAML |
| `chatSnippets.openFile` | Open Config File | 打开 YAML 源文件 |

## 编码规范

- TypeScript 严格模式（`strict: true`）
- 文件/变量/函数: camelCase；类/类型: PascalCase
- 按功能分包（treeView / storage / commands），每文件 ≤ 200 行
- 错误处理以内敛为主（不产生用户通知），关键错误用 `window.showErrorMessage()`（中文）
- 异步操作使用 `async/await`，用 `const` 优先
- YAML 解析失败时：使用空列表，不阻塞扩展启动

## 依赖

- 运行时: `js-yaml`
- 开发: `@types/vscode`、`typescript`、`esbuild`、`@vscode/vsce`

VSCode 扩展开发的具体 API 参考见 Skill：`vscode-ext-dev`。
发布相关操作见 Skill：`vscode-publish`。
设计文档见 [docs/superpowers/specs/2026-06-22-chat-snippets-design.md](docs/superpowers/specs/2026-06-22-chat-snippets-design.md)
