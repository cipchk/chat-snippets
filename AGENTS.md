# ChatSnippets — VSCode / DSH 工作区

管理常用文本片段，在 VSCode 和 DeepSeek Harness（DSH）中搜索并插入到 AI 对话输入框。

## 目录结构

```text
AGENTS.md                 # 跨代理项目指令
.agents/skills/           # 共享技能源（DSH 直接扫描）
assets/logo/             # 图标源：品牌 icon.png/icon.svg、VSCode 活动栏 activitybar.svg
packages/
├── core/                 # 共享类型、YAML 读取、格式化、分组、搜索
├── vscode-extension/     # VSCode 扩展（原根目录扩展）
│   ├── src/
│   │   ├── extension.ts
│   │   ├── storage/yamlLoader.ts
│   │   ├── commands/insert.ts
│   │   ├── commands/quickPick.ts
│   │   └── treeView/
│   ├── resources/        # 构建时复制图标
│   ├── l10n/
│   ├── package.nls*.json
│   └── out/
└── dsh-plugin/           # DSH Host + Client 插件
    ├── src/host.ts       # 认证路由与配置 schema
    ├── src/client.tsx    # 快捷键、按钮、配置页注册
    ├── src/palette-*     # 搜索面板
    ├── icon.png          # 构建时复制并提交
    └── dist/             # 构建产物（提交）
```

仓库根目录是 pnpm workspace；根目录 README 只说明 ChatSnippets 是什么、如何安装、YAML 模板格式和通用使用流程，VSCode 与 DSH 各自的界面、快捷键、设置等差异分别见 `packages/vscode-extension/README*.md` 和 `packages/dsh-plugin/README.md`。根目录不再直接作为 VSCode 扩展清单。

图标统一放在 `assets/logo/`。品牌 logo 使用 `icon.png` 和 `icon.svg`；VSCode 活动栏使用独立的 24×24 单色透明图标 `activitybar.svg`。由于打包要求资源位于各自包内，VSCode 构建会生成 `packages/vscode-extension/resources/icon.png` 与 `icon.svg`，DSH 构建会生成 `packages/dsh-plugin/icon.png`；不要直接编辑包内副本。

DSH 插件优先从 npm 安装 `chat-snippets-dsh`；`github:cipchk/chat-snippets#path:/packages/dsh-plugin` 作为 GitHub 源码安装的备用方式。两种方式都直接分发构建产物，不执行构建，因此 `packages/dsh-plugin/dist/` 与 `packages/dsh-plugin/icon.png` 仍需随仓库提交；修改 DSH 源码或共享图标后运行 `pnpm run build:dsh`。发布 npm 新版本前先更新 `packages/dsh-plugin/package.json` 的版本并提交工作区，再在包目录执行 `pnpm publish --access public`。

## 代理资源

- 项目指令以根目录 `AGENTS.md` 为准。
- 共享技能统一放在 `.agents/skills/`，DSH 会直接扫描该目录。不要维护其他代理专用副本或软链接。

## 开发命令

```bash
pnpm run build          # 构建 VSCode 扩展和 DSH 插件
pnpm run test           # 共享 core 测试 + DSH Host/Client 测试
pnpm run typecheck      # 两个插件的类型检查
pnpm run build:vscode   # 只构建 VSCode 扩展
pnpm run build:dsh      # 只构建 DSH 插件（dist 与 icon.png 需提交）
pnpm run package        # 打包 VSCode .vsix
pnpm run compile        # build:vscode 的别名
```

修改 `packages/vscode-extension/src` 后运行 `pnpm --filter chat-snippets compile`；修改 `packages/dsh-plugin/src` 后运行 `pnpm run build:dsh`。DSH 插件使用 `dsh-doc` skill 核对当前安装版本的 API。

## 数据模型

YAML 文件仍为：

```yaml
version: 1
snippets:
  - name: Code Review
    content: |
      请帮我审查以下代码变更...
    category: 通用
```

- `name`、`content`、`category` 必填且非空，`description` 可选。
- `content` 支持纯文本和 Markdown。
- 内容末尾换行由 `formatSnippetContent` 统一处理。

### YAML 查找

- VSCode：`chatSnippets.filePath` > 工作区 `.vscode/chat-snippets.yaml` > `~/.vscode/chat-snippets.yaml`。
- DSH：插件配置 `filePath` > 工作区 `.vscode/chat-snippets.yaml` > 工作区 `.dsh/chat-snippets.yaml` > `~/.dsh/chat-snippets.yaml` > `~/.vscode/chat-snippets.yaml`。
- `mergeStrategy`：`first`（默认）或 `merge`。
- 工作区优先 `.vscode`，保证同一项目在 VSCode 和 DSH 中优先读同一份数据。

## VSCode 扩展

- 侧边栏树形展示，点击节点复制到剪贴板，延迟后粘贴。
- 通过 `chatSnippets.showEntry` 控制活动栏侧边栏显隐；与 DSH 的 `showEntry` 同义，只隐藏可见界面入口；关闭后命令、快捷键和 QuickPick 仍可使用。
- QuickPick 搜索使用共享 core 的 `searchSnippets`，保证与 DSH 搜索规则一致。
- 宿主适配改动不得破坏现有的命令、快捷键和插入行为，除非需求明确要求调整。

配置项：`chatSnippets.showEntry`、`chatSnippets.filePath`、`chatSnippets.mergeStrategy`、`chatSnippets.pasteDelay`、`chatSnippets.appendNewline`。

## DSH 插件

- 快捷键 `Cmd+Option+/`（macOS）/ `Ctrl+Alt+/`（Windows、Linux）；Web Linux 为 `Cmd/Ctrl+Shift+,`。
- 输入框工具栏按钮、快捷键和 `/` 菜单的“片段”命令打开同一个搜索面板。
- 通过 `showEntry` 控制输入框工具栏按钮显隐；关闭后快捷键、`/` 菜单中的“片段”命令和搜索面板仍可使用。
- Client 通过 `commandUi.register` 注册 `/` 菜单命令（名称 `snippets`，中文标签“片段”），选择后打开搜索面板；不再注册 `/` 输入源直接列出片段。DSH 原生“添加”分组固定，命令会落在“指令”分组。
- 搜索范围是名称、分类、描述；不搜索正文。
- 按打开时的光标/选区插入；草稿版本变化或写入被拒绝时追加。
- 配置页通过 `plugins.row.config` 注册，编辑 `showEntry`、`filePath`、`mergeStrategy`、`appendNewline` 四个字段。
- Host 的四个配置字段声明为 `.volatile()`，保存后无需重启插件。
- Client 通过 `configForms.get('chat-snippets')` 读取 Host 配置；按钮用 slot `inject.hooks` 订阅 `showEntry`，切换后即时生效。
- 搜索面板是真实 modal，遵循 DSH 的快捷键/焦点/输入法规则。

## 编码规范

- TypeScript 严格模式；文件/变量/函数 camelCase，类/类型 PascalCase。
- 关键逻辑和边界处理必须写简体中文注释，不写过程记录或历史说明。
- 代码复用优先：YAML 读取/格式化/分组/搜索放 `packages/core`，不要在宿主适配中复制一份。
- DSH Client 不导入 `@deepseek-ai/dsh-client-ui-primitives` 等客户端 UI 包；使用本地组件和主题变量。
- 不为了测试拆出运行时不需要的模块或接口。
- 异步使用 `async/await`，优先 `const`。
- VSCode 端解析错误保持静默；DSH 端以数据形式返回错误并在面板中展示。

## 依赖

- 共享 core：`js-yaml`。
- VSCode：`@chat-snippets/core`、VSCode API。
- DSH：Host 打包 `@chat-snippets/core`、`js-yaml`、`@deepseek-ai/schemastery`；Client 的 React 由 DSH 模块表提供。

## 参考

- VSCode 扩展设计：[docs/superpowers/specs/2026-06-22-chat-snippets-design.md](docs/superpowers/specs/2026-06-22-chat-snippets-design.md)
- DSH 插件细节：[packages/dsh-plugin/docs/DETAIL.zh.md](packages/dsh-plugin/docs/DETAIL.zh.md)
- DSH 市场投稿：[packages/dsh-plugin/docs/AWESOME-DSH-PLUGIN.md](packages/dsh-plugin/docs/AWESOME-DSH-PLUGIN.md)
