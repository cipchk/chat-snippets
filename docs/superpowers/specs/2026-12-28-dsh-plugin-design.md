# ChatSnippets — DSH 插件设计文档（修订版）

## 概述

在 DeepSeek Harness（DSH）中复用 ChatSnippets 的 YAML 片段数据与管理规则，通过快捷键打开搜索面板，把选中的片段直接插入当前对话输入框。DSH 版本不提供侧边栏，保留输入框工具栏按钮作为发现入口，并在 Plugins 页面提供一个精简配置页。

本设计同时解决 VSCode 扩展与 DSH 插件之间的 TypeScript 代码复用问题：YAML 查找、解析、校验、合并、搜索和换行处理放入无宿主依赖的共享核心，两端只保留各自的宿主适配与界面。

## 目标

- 复用现有 `chat-snippets.yaml` 数据格式，无需迁移已有文件。
- 在 DSH 中通过全局快捷键搜索片段并插入当前对话输入框。
- 在 DSH 对话输入框工具栏提供一个紧凑的片段按钮，打开同一个搜索面板。
- 在 Plugins 页面提供一个精简配置页，可编辑 YAML 路径、合并策略和末尾换行。
- VSCode 扩展功能与行为保持不变，但改为使用共享核心。
- 两端共用同一套数据模型、文件查找优先级、合并策略和内容格式化规则。

## 非目标

- 不增加 DSH 侧边栏、片段管理页面或 YAML 图形化编辑器。
- 不改变 VSCode 的侧边栏、QuickPick、命令 ID、配置 ID 或延迟粘贴流程。
- 不实现远程执行主机上的工作区文件读取；DSH 插件按 Host 本机文件系统读取 YAML。
- 不监听 YAML 文件变化；每次打开搜索面板时重新读取。
- 不做正文内容搜索、模糊匹配、片段内容编辑或自动创建示例 YAML 文件。

## 术语

- **Snippet**：一条片段，包含 `name`、`content`、`category` 和可选的 `description`。
- **共享核心**：位于 `packages/core` 的 TypeScript 包，不依赖 VSCode 或 DSH 运行时。
- **DSH 插件**：位于 `packages/dsh-plugin` 的 Host + Client 插件包。
- **配置页**：Plugins → 插件行 → Configure，渲染 `plugins.row.config` 槽中的最小表单。

## 数据模型

沿用现有 YAML 格式：

```yaml
version: 1
snippets:
  - name: Code Review
    content: |
      请帮我审查以下代码变更...
    category: 通用
    description: 代码审查提示词
```

校验规则：

- `snippets` 必须是数组；不是数组时视为空列表。
- `name`、`content`、`category` 必须是非空字符串。
- `description` 必须是字符串或缺失。
- 校验失败的条目会被剔除，并记录可展示的错误信息；解析失败不会抛出到宿主，也不会阻塞其余文件。

## 共享核心

### 包结构

```text
packages/core/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts        # Node 入口，包含文件读取
│   ├── browser.ts      # 浏览器安全入口，不导入 node:fs
│   ├── types.ts
│   ├── loader.ts
│   ├── content.ts
│   ├── search.ts
│   └── group.ts
└── test/
```

包名：`@chat-snippets/core`。构建产物为 CommonJS 与类型声明，VSCode 扩展和 DSH 构建都通过打包器消费它。

公开能力：

- `findSnippetFiles(options)`：按调用方提供的目录约定与优先级返回存在的 YAML 文件。
- `loadSnippetFiles(options)`：读取并解析文件，返回片段、已读取文件、已查找路径和错误。
- `formatSnippetContent(content, options)`：去掉 YAML 块标量产生的一个结尾换行，再按配置追加换行。
- `groupSnippetsByCategory(snippets)`：按首次出现顺序分类。
- `searchSnippets(snippets, query)`：大小写不敏感，按空白分词，每个词都需要在名称、分类或描述中命中；空查询保持原顺序。
- 数据模型与结果类型。

### 文件查找与合并

核心接收调用方传入的搜索目录，不自行假定宿主目录：

```ts
interface SnippetFileOptions {
  filePath?: string
  workspaceRoot?: string
  homeDir: string
  workspaceDirs: readonly string[]
  userDirs: readonly string[]
  mergeStrategy: 'first' | 'merge'
}
```

查找顺序：

1. `filePath` 非空时只使用该路径；文件不存在时返回空列表和可展示的错误。
2. 工作区根目录下按 `workspaceDirs` 顺序查找 `chat-snippets.yaml`。
3. 用户主目录下按 `userDirs` 顺序查找 `chat-snippets.yaml`。

VSCode 调用方使用：

- `workspaceDirs: ['.vscode']`
- `userDirs: ['.vscode']`

DSH 调用方使用：

- `workspaceDirs: ['.vscode', '.dsh']`
- `userDirs: ['.dsh', '.vscode']`

工作区先读 `.vscode`，是为了让同一个项目在 VSCode 和 DSH 中读取同一份文件；`.dsh` 作为 DSH 原生项目的回退目录。用户级文件先用 DSH 原生目录，再兼容已有的 VSCode 目录。

`mergeStrategy: 'first'` 只解析第一个存在文件；`'merge'` 按上述顺序解析全部存在文件。重复片段不去重。

### 搜索

搜索范围只包括名称、分类和描述，**不搜索正文**。原因是正文命中无法在精简结果行中解释，容易让用户误以为结果不相关。搜索规则：

- 转小写后按空白分词。
- 所有词都必须在名称、分类或描述中命中。
- 名称命中排在分类命中之前，分类命中排在描述命中之前。
- 同分时保持 YAML 原顺序。

### 换行处理

VSCode 插入时传入平台换行符，DSH 插入时固定使用 `\n`。两者共用“去掉一个末尾换行，再按 `appendNewline` 追加”的规则。

## VSCode 适配

现有扩展保持目录和命令不变，只替换内部依赖：

- `src/storage/yamlLoader.ts`：从 VSCode 设置构造核心查找参数，调用共享核心，继续向树视图和 QuickPick 返回 `SnippetItem[]`。解析错误仍保持静默，不弹通知。
- `src/commands/insert.ts`：调用共享 `formatSnippetContent`，继续使用剪贴板和延迟粘贴。
- `src/treeView/provider.ts`：使用共享分类函数，节点顺序和行为不变。
- 现有 `js-yaml` 依赖迁移到共享核心；扩展产物继续由 esbuild 打包。

配置 ID `chatSnippets.filePath`、`chatSnippets.mergeStrategy`、`chatSnippets.pasteDelay`、`chatSnippets.appendNewline` 保持不变。

VSCode QuickPick 继续使用 VSCode 自带的过滤和匹配，不切换到共享搜索。平台自带的模糊匹配与高亮优于自研算法，这一层不强行复用。

## DSH 插件

### 包结构与清单

```text
packages/dsh-plugin/
├── package.json
├── cordis.patch.yml
├── tsconfig.json
├── src/
│   ├── host.ts
│   ├── client.tsx
│   ├── palette.tsx
│   ├── config-page.tsx
│   └── style.ts
├── dist/                # 构建产物：index.js、client.js
├── locale/
│   ├── en.json
│   └── zh.json
├── docs/
│   ├── DETAIL.en.md
│   └── DETAIL.zh.md
├── icon.png
└── README.md
```

包名：`chat-snippets-dsh`。

清单声明：

- `dsh.bundle.patch: ./cordis.patch.yml`，插入 id 为 `chat-snippets` 的 Host 行。
- `dsh.client.platform: web`，`dsh.client.inject` 至少包含 `@deepseek-ai/dsh-client-locale`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-shortcuts`、`@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-plugin-manager` 和 `@deepseek-ai/dsh-client-ui-sidebar-right`。
- 导出 `./client` 和构建后的 Host 入口。
- 导出 `./locale/*.json` 与 `./icon`，供插件管理器显示标题、说明和图标。
- Host 与 Client 入口由 esbuild 打包；React 在 Client 中保持外部依赖，从 DSH 模块表加载，不重复打包。
- 共享核心被分别打包进 Host 和 Client 产物；安装后的插件不依赖 profile 解析 `@chat-snippets/core`。

### Host 侧

Host 注入 `connection`、`sessions` 和 `workingDirectory`：分别用于注册认证路由、查找会话和判断会话的当前工作目录/远端执行主机。

Host 插件读取插件行配置，缺省值为：

| 配置 | 默认值 | 说明 |
|---|---|---|
| `filePath` | `""` | YAML 绝对路径；空值启用自动查找 |
| `mergeStrategy` | `"first"` | `first` / `merge` |
| `appendNewline` | `false` | 是否在内容后追加换行 |

Host 导出配置 schema，三个字段都声明为 `.volatile()`。这样配置页保存后不需要重启插件，下一次请求读取新值。Host 在处理请求时通过 `config.<field>.get()` 读取当前值，而不是在 `apply` 时缓存一次。

注册一个需要认证的精确路由：

- `GET /api/chat-snippets/snippets?sessionId=<id>`
- 通过 `ctx.connection.fetch.register` 注册，由 DSH 现有认证与来源校验保护。
- 通过 `ctx.sessions.get(sessionId)` 查找当前会话，并使用会话当前工作目录确定工作区；找不到会话时仍从用户主目录查找。
- 如果会话使用远端执行主机，跳过本地工作区查找，返回用户级片段和明确提示。
- 非空 `filePath` 不是绝对路径时，按配置错误处理，不读取相对路径。
- 返回 `application/json`，禁止缓存。响应包含：
  - `snippets`：经过校验和换行处理的片段，保留 `name`、`content`、`category`、`description`。
  - `files`：实际读取的文件路径。
  - `searched`：本次查找尝试的路径，用于空状态提示。
  - `errors`：解析或校验错误信息。
- 所有失败都以空片段集合加 `errors` 返回，不抛出到 HTTP 层。

Host 不修改 DSH 会话日志、模型上下文或工具注册。

### Client 侧

#### 插件入口

Client 注册：

- 本地化词典（至少中文和英文）。
- 全局快捷键命令 `chat-snippets.search`。
- `shell.overlay` 中的一个浮层条目 `chat-snippets.palette`。
- `conversation.input.left` 中的一个紧凑按钮 `chat-snippets.button`。
- `plugins.row.config` 中的一个配置页 `chat-snippets-dsh#chat-snippets`。

所有注册都在 `ctx.effect` 或槽注入的回调中完成，插件卸载时随 Context 释放。

#### 快捷键

- 标签：`Search snippets` / `搜索片段`。
- 默认键：
  - `desktop:macos`、`desktop:windows`、`desktop:linux`：`primary + alt + Slash`。
  - `web:macos`、`web:windows`：`primary + alt + Slash`。
  - `web:linux`：`primary + shift + Comma`。
- 避开 DSH 已占用的 `primary + Slash`（打开快捷键面板）。
- 用户可在 DSH 的“键盘快捷键”设置中修改或解绑。
- 命令在页面和可编辑区域生效。
- 快捷键再次按下时，若搜索面板已打开则关闭。
- 搜索面板使用 `role="dialog"`、`aria-modal="true"` 和 `data-shortcut-modal="chat-snippets.palette"`；命令的 `modals` 包含这个标识。
- 如果当前已有其他 modal 打开，命令不叠加新弹窗，直接不处理。
- 桌面端原生快捷键会绕过 DSH 的 modal 限制，因此命令的 `resolve` 仍要自行检查 `context.modal`。

#### 会话目标

会话目标不再根据“主视图保留状态”猜测，而是按以下顺序解析：

1. 从输入框按钮打开：使用按钮所属的 `sessionId`。
2. 从快捷键打开：
   - 若 `context.target` 位于 `[data-conversation-session]` 内，使用该元素上的 Session；这与 DSH 自身 stop 快捷键使用的定位方式一致，可覆盖主对话和侧边对话。
   - 否则使用 `ctx.sidebarRight.mounted` 读到的当前主栏 Session。
   - 两者都没有时，搜索面板显示“请先打开一个对话”，不进入搜索列表。
3. 弹窗打开时捕获该 Session 的输入句柄和选区；插入时重新确认该 Session 仍然有效。

#### 搜索面板

浮层使用 DSH 主题变量渲染，不引入 DSH Client 组件库。

- 居中弹窗，打开时自动聚焦搜索框。
- 平面列表，不按分类分组；每行显示名称、分类标签和可选描述。
- 空查询按 YAML 原顺序展示全部；非空查询按相关性排序。
- 键盘 `↑` / `↓` 移动高亮，`Enter` 插入，`Esc` 关闭。
- 支持鼠标悬停和点击插入。
- 中文输入法组合输入期间，不处理回车、Esc 和方向键。
- 加载中、无结果、无 YAML 文件、解析失败、插入失败都有明确状态。
- 未找到文件时显示已查找路径；解析失败时显示错误信息，不阻塞其他片段。
- 面板底部显示实际读取的文件来源和快捷键提示。
- 面板内提供刷新操作，重新读取 YAML。
- 焦点限制在弹窗内；关闭后恢复原焦点。
- 使用 `role="listbox"` / `role="option"`、`aria-selected` 和 `aria-activedescendant` 提供结果列表语义。

#### 插入行为

1. 打开面板时捕获 Session、输入句柄和当前选区 `TokenSpan`。
2. 用户确认片段后，调用 `insertText(content, span)`。
3. 若返回 `false`（草稿版本已变化、正在提交或输入区被锁定），退化为 `requestDraftInitialization({ prompt: content, whenDraftExists: 'append' })`。
4. 成功后调用 `focus()` 聚焦输入框并关闭面板。
5. 找不到会话、输入区被锁定或两种写入都失败时，保持面板打开并显示可读错误。

不经过剪贴板，也不使用延迟粘贴。不自动发送消息。

#### 输入框工具栏按钮

- 在 `conversation.input.left` 中渲染一个紧凑图标按钮，使用与宿主工具栏一致的尺寸、悬停和焦点样式。
- 点击打开同一个搜索面板，并把自身的 `sessionId` 传给面板。
- 按钮按下时不抢走编辑器焦点，以便在打开前捕获当前选区。
- 按钮具有本地化的可访问名称和标题提示。
- 不新增侧边栏，也不改变其他工具栏入口的顺序和布局。

#### 配置页

配置页属于 Client 插件，注册到 `plugins.row.config`：

```ts
ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
  name: 'plugins.row.config',
  key: 'chat-snippets-dsh#chat-snippets',
  locale: NS,
}, ConfigPage))
```

- 配置页由 DSH 插件管理器的 `ConfigPageForm` 驱动，读取 `form.state` 和 `form.mutate`。
- 表单字段：
  - `filePath`：文本输入，留空表示自动查找；只接受绝对路径；不做文件存在性校验，缺失时由搜索面板提示。
  - `mergeStrategy`：`first` / `merge`。
  - `appendNewline`：开关。
- 配置页显示查找顺序说明，让普通用户知道留空时会发生什么。
- 保存时用一次原子 `mutate` 提交三个字段，并以 `form.state.revision` 作为版本保护。
- 保存失败保留草稿并显示错误；成功显示“已保存，重新打开搜索面板后生效”。
- 未保存离开页面时丢弃草稿，保持与 DSH 配置页的既有约定一致。
- `form` 尚未就绪时显示加载/不可用状态；`writable` 为 false 时只读。
- 配置页只使用本地组件和主题变量，不导入 DSH Client 组件库。
- `view: 'summary'` 返回一句摘要；正常页面中插件包的描述通常已经占用该位置。
- Host 的三个字段都是 volatile，因此配置保存不重启插件，Host 路由在下一次请求使用新值。

配置页只编辑这三个设置，不读取或修改片段内容，也不提供片段管理功能。

### 本地化与展示

- `locale/en.json` 与 `locale/zh.json` 提供插件标题、描述和详情文档路径。
- 详情文档说明快捷键、YAML 位置、配置项和远端执行主机限制。
- 图标复用仓库现有 `resources/icon.png` 或同源重绘版本，大小低于 256 KiB。
- 配置页、搜索面板、快捷键标签和错误信息都经过本地化。

## 错误处理

- YAML 解析失败、条目校验失败、文件不存在都以数据结果返回，不抛异常到 DSH 页面。
- 网络请求失败或返回非 JSON 时，搜索面板显示可重试的错误状态。
- 输入区不可用时不静默丢失用户选择：保留面板并显示原因。
- 配置保存失败不覆盖用户正在编辑的草稿，并显示可读错误。
- VSCode 端保持原有静默策略。

## 测试与验证

- 共享核心使用 Node 测试运行器覆盖：
  - 配置路径、工作区路径和用户路径的优先级。
  - `first` / `merge` 行为。
  - 非法 YAML、非法条目、空文件的处理。
  - 换行处理。
  - 分组与搜索排序。
- VSCode 端运行 `pnpm run typecheck`、`pnpm run compile`；必要时运行 `pnpm run package` 验证打包。
- DSH 端运行类型检查与构建，检查清单与产物语法，安装到当前 profile。
- 通过 `cordis_inspect` 检查：
  - Host 行是否激活。
  - `shell.overlay`、`conversation.input.left`、`plugins.row.config` 中的条目是否注册。
  - Host Config 是否包含三个 volatile 字段。
- 若当前环境没有浏览器控制能力，页面视觉、快捷键、输入法和配置保存会明确说明为未实机验证，并给出可执行的验收步骤。
- 交付前执行一次界面/交互审查，重点检查可发现性、主流程、反馈、配置页一致性和视觉一致性。

## 迁移与兼容

- 现有 YAML 文件无需修改。
- 现有 VSCode 命令、配置、快捷键和插入流程保持兼容。
- DSH 插件不写回 YAML 文件。
- `packages/core` 的新依赖会更新 pnpm workspace 和锁文件。
- 根目录仍是 VSCode 扩展包；新增 DSH 插件作为独立 workspace 包，不改变 VSCode Marketplace 发布流程。
- DSH 插件通过本地目录安装；Host 与 Client 产物自带核心依赖，不依赖 profile 中的 workspace 链接。

## 已知限制

- DSH 插件只在 Host 本机读取工作区 YAML；远端执行主机的工作区片段不可用，面板会提示。
- 不监听 YAML 变更；需要手动刷新或重新打开面板。
- 不搜索片段正文，不做模糊匹配。
- 配置页不提供文件浏览、文件存在性检查或创建示例文件。
- DSH 的 `Cmd+/` 保留给宿主快捷键面板，片段搜索使用 `Cmd+Option+/`。

## 方案取舍

### 当前会话

旧方案依赖主视图的保留状态猜测 Session；修订版优先使用快捷键目标所在对话的 DOM 归属，并用 `sidebarRight.mounted` 兜底。代价是快捷键需要读取 DSH 已有的 `data-conversation-session` 标记，但该标记已经被 DSH 自身的对话快捷键使用，比自行猜测可靠。

### 搜索结果

旧方案按分类分组并搜索正文；修订版改为平面列表，只搜索名称、分类和描述。代价是牺牲正文关键词搜索，但结果更可预期，最相关的条目始终排在最前。

### 工作区优先级

旧方案让 DSH 优先 `.dsh`；修订版让工作区优先 `.vscode`、`.dsh` 回退。代价是 DSH 原生项目首次需要看到 `.vscode` 目录约定；收益是同一个项目在 VSCode 和 DSH 中不会偶然读取两份不同的片段。

### 配置入口

旧方案只声称 Host schema 可以展示字段；修订版明确注册 `plugins.row.config` 页面，用插件管理器提供的 `ConfigPageForm` 保存，并把设置字段声明为 volatile。代价是增加一个 Client 页面，但配置保存、版本保护和生效路径都变得可解释、可验证。

### 共享边界

共享核心只包含无宿主 UI 语义的代码；VSCode 继续使用 QuickPick 自带过滤，DSH 使用共享搜索。代价是搜索规则不完全相同，但两边都使用更适合各自平台的能力，避免为了“复用”强行统一 UI 行为。
