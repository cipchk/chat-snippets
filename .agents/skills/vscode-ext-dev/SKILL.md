---
name: vscode-ext-dev
description: Use when implementing or modifying VSCode extension source code for this project - covers package.json contribution points, TreeView API, activation events, debugging, and packaging.
---

# VSCode Extension Development Reference

本项目的 VSCode 扩展位于 `packages/vscode-extension/`，以下相对路径均以该包目录为基准；根目录 `package.json` 是 pnpm workspace，不是扩展清单。

## package.json Contribution Points

### Configuration

```jsonc
"configuration": {
  "title": "ChatSnippets",
  "properties": {
    "chatSnippets.showEntry": {
      "type": "boolean", "default": true,
      "description": "%config.showEntry.description%",
      "scope": "window"
    },
    "chatSnippets.filePath": {
      "type": "string", "default": "",
      "description": "%config.filePath.description%",
      "scope": "machine"        // machine=机器级，window=窗口级
    },
    "chatSnippets.mergeStrategy": {
      "type": "string", "default": "first",
      "enum": ["first", "merge"],
      "description": "%config.mergeStrategy.description%",
      "scope": "window"
    },
    "chatSnippets.pasteDelay": {
      "type": "number", "default": 1500, "minimum": 100,
      "description": "%config.pasteDelay.description%",
      "scope": "window"
    },
    "chatSnippets.appendNewline": {
      "type": "boolean", "default": false,
      "description": "%config.appendNewline.description%",
      "scope": "window"
    }
  }
}
```

### Commands

```jsonc
"commands": [
  {
    "command": "chatSnippets.insert",
    "title": "Insert Snippet",
    "category": "ChatSnippets"    // category 使命令在命令面板中分组显示
  }
]
```

### Views & Activity Bar

```jsonc
// 1. 注册活动栏容器（icon 为必填，24x24 SVG 单色）
"viewsContainers": {
  "activitybar": [
    {
      "id": "chatSnippets",
      "title": "ChatSnippets",
      "icon": "resources/icon.svg"
    }
  ]
}

// 2. 注册视图（id 与 TreeDataProvider 注册时一致）
"views": {
  "chatSnippets": [  // 与 activitybar 的 id 对应
    {
      "id": "chatSnippets.tree",
      "name": "%view.tree.name%",
      "icon": "resources/icon.svg",
      "when": "config.chatSnippets.showEntry",
      "type": "tree"
    }
  ]
}

// 3. 视图标题栏按钮
"menus": {
  "view/title": [
    {
      "command": "chatSnippets.refresh",
      "when": "view == chatSnippets.tree",
      "group": "navigation"
    }
  ]
}
```

侧边栏容器下只有一个视图；视图的 `when` 为 false 时，活动栏入口会随视图一起自动隐藏。

## Activation Events

VSCode 1.74.0+ **无需声明激活事件**：
- 通过 `contributes.views` 声明的视图，用户打开侧边栏时自动激活
- 通过 `contributes.commands` 声明的命令，调用时自动激活
- 个别场景使用 `onStartupFinished`（VSCode 启动完成后触发，不影响启动性能）

## TreeDataProvider 核心模式

```typescript
import * as vscode from 'vscode';

// 树节点
class SnippetNode extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly snippetData?: SnippetData   // 自定义数据
  ) {
    super(label, collapsibleState);
  }
}

// Provider
class SnippetProvider implements vscode.TreeDataProvider<SnippetNode> {
  private _onDidChangeTreeData = new vscode.EventEmitter<SnippetNode | undefined | null | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  getTreeItem(element: SnippetNode): vscode.TreeItem {
    return element;
  }

  getChildren(element?: SnippetNode): SnippetNode[] {
    if (!element) return rootCategories;  // 根节点：分类
    return element.snippetData ?? [];     // 子节点：snippet
  }

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }
}

// 注册方式
vscode.window.registerTreeDataProvider('chatSnippets.tree', provider);
// 或使用 createTreeView 获取 TreeView 实例
const treeView = vscode.window.createTreeView('chatSnippets.tree', {
  treeDataProvider: provider,
});
```

## 剪贴板与粘贴

```typescript
// 写入剪贴板
await vscode.env.clipboard.writeText(content);

// 延迟后粘贴
setTimeout(() => {
  vscode.commands.executeCommand('editor.action.clipboardPasteAction');
}, pasteDelay);
```

`editor.action.clipboardPasteAction` 是 VSCode 内置的粘贴命令，在 VSCode 编辑器内有效。当焦点位于 AI 对话输入框（Webview）时也可触发粘贴。

## 调试配置 (launch.json)

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": ["--extensionDevelopmentPath=${workspaceFolder}/packages/vscode-extension"],
      "outFiles": ["${workspaceFolder}/packages/vscode-extension/out/**/*.js"],
      "preLaunchTask": "pnpm: watch"
    }
  ]
}
```

## 关键 API 速查

| API | 用途 |
|-----|------|
| `TreeDataProvider<T>` | 为 TreeView 提供数据 |
| `TreeItem` | 树节点基类 |
| `TreeItemCollapsibleState` | None / Collapsed / Expanded |
| `window.createTreeView()` | 创建 TreeView（返回实例，可监听选择） |
| `window.registerTreeDataProvider()` | 注册 Provider 到视图 |
| `env.clipboard.writeText()` | 写入系统剪贴板 |
| `commands.executeCommand()` | 执行命令 |
| `workspace.workspaceFolders` | 获取工作区根目录 |
| `ExtensionContext.globalStoragePath` | 全局存储路径 |
| `ExtensionContext.storagePath` | 工作区存储路径 |

## 打包与发布

### .vscodeignore

```gitignore
src/**
tsconfig.json
node_modules/**
.gitignore
.editorconfig
**/*.ts
**/*.map
```

### package.json 脚本

```json
"scripts": {
  "vscode:prepublish": "pnpm run compile",
  "build:core": "pnpm --filter @chat-snippets/core build",
  "compile": "pnpm run build:core && node esbuild.js",
  "watch": "pnpm run build:core && node esbuild.js --watch",
  "package": "vsce package --no-dependencies",
  "typecheck": "pnpm run build:core && tsc --noEmit",
  "pretest": "pnpm run compile"
}
```

`--no-dependencies` 对 pnpm 项目**必须**：pnpm 的 node_modules 结构与 vsce 预期不同，不加此标志会打包失败。

`vscode:prepublish` 在 `vsce package` 和 `vsce publish` 前自动执行。

### 依赖注意

- `vsce` CLI 已重命名为 `@vscode/vsce`（2024 年迁移），安装用 `pnpm add -D @vscode/vsce`
- 但 `package.json` scripts 中的命令名仍为 `vsce`（二进制名未变）

## 注意事项

- **异步操作**：`setTimeout` 用于延迟粘贴。注意所有 VSCode API 调用需在 extension 上下文有效期内
- **文件路径**：使用 `path.join()`，不要硬编码分隔符
- **文件监听**：如需要热重载 YAML 变更，使用 `workspace.createFileSystemWatcher`
