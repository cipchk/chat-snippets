# ChatSnippets — VSCode 扩展设计文档

## 概述

ChatSnippets 是一款 VSCode 插件，用于管理常用文本片段（Snippet）并快速插入到 AI 对话工具的输入框中。用户点击侧边栏中的 snippet 节点，插件自动复制内容到剪贴板并在一秒后执行粘贴。

## 核心原则

- **极致简洁** — 无多余交互、无状态栏提示、无通知
- **点击即用** — 点击 → 复制 → 1 秒后自动粘贴
- **本地优先** — 数据存储在 YAML 文件中，易于版本管理和手动编辑

## 数据模型

### 存储格式：YAML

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

- `version` — 数据格式版本号，用于未来兼容
- `snippets` — snippet 列表，每个条目包含：
  - `name`（必填）— 显示名称
  - `content`（必填）— 文本内容，支持纯文本和 Markdown（含 `` ``` `` 等符号无需转义）
  - `category`（必填）— 所属分类，TreeView 按此字段分组
  - `description`（可选）— 备注说明

## 文件查找与合并

### 查找优先级

插件启动时按以下优先级查找 YAML 文件：

1. **`chatSnippets.filePath`** — 用户配置的绝对路径（最高优先级，`""` 表示不指定）
2. **`.vscode/chat-snippets.yaml`** — 当前工作区根目录
3. **`~/.vscode/chat-snippets.yaml`** — 用户全局目录（兜底）

### 合并策略

通过配置项 `chatSnippets.mergeStrategy` 控制：

| 值 | 行为 |
|----|------|
| `"first"`（默认） | 只使用第一个找到的 YAML 文件 |
| `"merge"` | 按优先级顺序合并所有存在的 YAML 文件 |

## 侧边栏（TreeView）

- **容器**: 活动栏（Activity Bar），通过 24x24 SVG 图标展示
- **视图 ID**: `chatSnippets.tree`
- **结构**:
  - 顶级节点：Category（分类名，如 `通用`、`Angular`）
  - 子节点：Snippet（片段名，如 `Code Review`、`Component`）
  - TreeItem 无图标，纯文字节点
- **操作**: 点击子节点即触发插入操作；视图标题栏有刷新按钮

## 插入流程

```
用户点击 snippet 节点
    ↓
读取 YAML 中对应 snippet 的 content
    ↓
写入系统剪贴板 (vscode.env.clipboard.writeText)
    ↓
等待 pasteDelay 毫秒（默认 1000ms）
    ↓
执行粘贴 (editor.action.clipboardPasteAction)
    ↓
结束（无 UI 反馈）
```

### 关键行为

- 无状态栏提示、无 Toast、无通知
- 无论粘贴成功与否，流程结束后不产生任何反馈
- 延迟期间用户手动聚焦目标输入框

## 配置项

| 配置 ID | 类型 | 默认值 | scope | 说明 |
|---------|------|--------|-------|------|
| `chatSnippets.filePath` | `string` | `""` | machine | YAML 文件绝对路径（空 = 自动查找） |
| `chatSnippets.mergeStrategy` | `"first" \| "merge"` | `"first"` | window | 多 YAML 文件存在时的处理策略 |
| `chatSnippets.pasteDelay` | `number` | `1500` | window | 复制后到自动粘贴的延迟时间（毫秒） |
| `chatSnippets.appendNewline` | `boolean` | `false` | window | 在内容后追加换行符 |

## 命令

| 命令 ID | 标题（中文） | 说明 |
|---------|-------------|------|
| `chatSnippets.insert` | 插入 Snippet | 复制内容并延迟粘贴（TreeView 节点点击触发） |
| `chatSnippets.quickPick` | 搜索 Snippet | 弹出 QuickPick 搜索面板，选择后自动插入（快捷键 `Cmd+/`） |
| `chatSnippets.refresh` | 刷新 | 重新加载 YAML 数据（视图标题栏按钮） |
| `chatSnippets.openFile` | 打开配置文件 | 跳转到 YAML 源文件（命令面板调用） |

## Git & 许可证

- **仓库**: [https://github.com/cipchk/chat-snippets](https://github.com/cipchk/chat-snippets)（公开）
- **许可证**: MIT

## 发布到 VSCode Marketplace

```bash
pnpm run package  # 打包验证，产物为 .vsix
vsce publish      # 发布到 Marketplace（需先登录 vsce login）
```

修改 `package.json` 中的 `version` 字段后重复以上步骤。

### .vscodeignore

打包时排除以下文件：
- `src/**`、`tsconfig.json`、`node_modules/**`
- `**/*.ts`、`**/*.map`、`esbuild.js`（构建脚本）
- `pnpm-lock.yaml`、`pnpm-workspace.yaml`（包管理文件）
- `out/commands/**`、`out/storage/**`、`out/treeView/**`（旧 tsc 中间产物）
- `.gitignore`、`.editorconfig`、`.claude/**`、`.superpowers/**`、`docs/**`（开发文档）
- `CLAUDE.md`、`.vscode/launch.json`、`.vscode/tasks.json`（调试配置）

## 国际化

使用 VSCode 标准 i18n 机制：

- `package.nls.json` — 静态文本翻译（英文，作为默认/Marketplace 回退语言）
- `package.nls.en.json` — 静态文本翻译（英文显式）
- `package.nls.zh-cn.json` — 静态文本翻译（中文）
- `l10n/bundle.l10n.json` — 源码字符串翻译（中文，默认）
- `l10n/bundle.l10n.en.json` — 源码字符串翻译（英文）

## 技术栈

- **TypeScript**
- **VSCode Extension API**（TreeDataProvider + TreeView + Clipboard）
- **js-yaml**（YAML 解析）
- **esbuild**（打包构建，将 js-yaml 内联 bundle 至输出文件）
- **@vscode/vsce**（打包工具）
- **pnpm**（包管理器）
- 无前端框架，无 WebView

## 架构文件结构

```
chat-snippets/
├── esbuild.js                 # esbuild 构建脚本（bundle 依赖到 out/extension.js）
├── src/
│   ├── extension.ts          # 插件入口（activate / deactivate）
│   ├── treeView/
│   │   ├── provider.ts       # TreeDataProvider 实现
│   │   └── nodes.ts          # 树节点类型定义（Category / Snippet）
│   ├── storage/
│   │   └── yamlLoader.ts     # YAML 文件查找、加载、合并
│   └── commands/
│       ├── insert.ts         # 插入命令（复制 → 延迟 → 粘贴）
│       └── quickPick.ts      # QuickPick 搜索面板
├── l10n/
│   ├── bundle.l10n.json      # 源码字符串 — 中文（默认）
│   └── bundle.l10n.en.json   # 源码字符串 — 英文
├── package.nls.json          # package.json 静态文本 — 英文（默认/Marketplace）
├── package.nls.en.json       # package.json 静态文本 — 英文（显式）
├── package.nls.zh-cn.json    # package.json 静态文本 — 中文
├── resources/
│   └── icon.svg              # 活动栏图标（24x24 SVG，必填）
├── .vscode/
│   └── chat-snippets.yaml    # 示例/默认 YAML 文件（工作区级）
├── pnpm-workspace.yaml       # pnpm 工作区配置（允许 esbuild 构建）
├── .gitignore                 # Git 忽略规则
├── .vscodeignore              # 打包时忽略的文件
├── LICENSE                    # MIT 许可证
├── package.json               # 插件清单
├── tsconfig.json              # 仅用于类型检查（tsc --noEmit）
├── CLAUDE.md
└── .claude/
    ├── settings.json
    └── skills/
        ├── vscode-ext-dev/   # VSCode 扩展开发参考
        ├── vscode-i18n/      # 国际化参考
        └── vscode-publish/   # Marketplace 发布
```

## 未纳入范围（保持简洁）

- 无搜索/过滤功能
- 无拖拽排序
- 无内联添加/编辑（通过编辑 YAML 文件管理）
- 无右键菜单
- 无 TreeItem 图标
- 无状态栏/通知提示
- 无多选操作
