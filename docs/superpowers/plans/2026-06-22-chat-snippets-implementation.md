# ChatSnippets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a VSCode extension that manages text snippets and inserts them into AI chat inputs with one click.

**Architecture:** TreeDataProvider renders a sidebar tree view with categories → snippets. Clicking a snippet copies content to clipboard, waits `pasteDelay` ms, then dispatches the built-in paste command. YAML files are the storage backend with a priority-based lookup chain (config path > workspace > user home).

**Tech Stack:** TypeScript, VSCode Extension API, js-yaml, pnpm

## Global Constraints

- TypeScript strict mode (`strict: true`)
- No UI feedback on insert (no status bar, no toast, no notifications)
- YAML parse failure → return empty list, don't block extension activation
- All source code in `src/`, compiled to `out/`
- File/directory/function naming: camelCase; Classes: PascalCase
- Async operations use `async/await`; `const` preferred over `let`
- No git operations (no commit, no push in any step)
- `vsce package` uses `--no-dependencies` flag (pnpm compatibility)

---
## File Structure

### Files to Create

| File | Responsibility |
|------|---------------|
| `package.json` | Extension manifest: contributions, scripts, dependencies |
| `tsconfig.json` | TypeScript compiler configuration (strict, ES2021, commonjs) |
| `src/extension.ts` | activate/deactivate entry point, command registration |
| `src/treeView/nodes.ts` | CategoryNode / SnippetNode tree item classes |
| `src/treeView/provider.ts` | SnippetTreeProvider (TreeDataProvider implementation) |
| `src/storage/yamlLoader.ts` | YAML file discovery, parsing, merge logic + SnippetItem type |
| `src/commands/insert.ts` | Clipboard write → delay → paste command sequence |
| `.vscode/chat-snippets.yaml` | Default example snippets YAML file |
| `.vscode/launch.json` | F5 debug configuration for extension host |
| `.vscode/tasks.json` | pnpm:watch task for preLaunchTask in debug |

### Files Already Present (No Changes Needed)

| File | Status |
|------|--------|
| `resources/icon.svg` | ✅ Activity bar icon (24x24 SVG) |
| `package.nls.json` | ✅ Chinese static strings |
| `package.nls.en.json` | ✅ English static strings |
| `l10n/bundle.l10n.json` | ✅ Empty (no source i18n strings needed) |
| `l10n/bundle.l10n.en.json` | ✅ Empty |
| `.vscodeignore` | ✅ Correct exclusion patterns |
| `.gitignore` | ✅ Standard ignores |
| `README.md` | ✅ Already documents usage |
| `CLAUDE.md` | ✅ Project instructions |
| `LICENSE` | ✅ MIT license |

---
### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`

**Interfaces:**
- Produces: Project root with `package.json` declaring publisher `cipchk`, engine `^1.85.0`, contributions skeleton, all dependencies; `tsconfig.json` with strict mode.

- [ ] **Step 1: Create package.json**

```json
{
  "name": "chat-snippets",
  "displayName": "%extension.displayName%",
  "description": "%extension.description%",
  "version": "0.0.1",
  "publisher": "cipchk",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/cipchk/chat-snippets"
  },
  "engines": {
    "vscode": "^1.85.0"
  },
  "l10n": "./l10n",
  "categories": [
    "Other"
  ],
  "main": "./out/extension.js",
  "scripts": {
    "vscode:prepublish": "pnpm run compile",
    "compile": "tsc -p ./",
    "watch": "tsc -watch -p ./",
    "package": "vsce package --no-dependencies",
    "typecheck": "tsc --noEmit"
  },
  "contributes": {
    "viewsContainers": {
      "activitybar": [
        {
          "id": "chatSnippets",
          "title": "ChatSnippets",
          "icon": "resources/icon.svg"
        }
      ]
    },
    "views": {
      "chatSnippets": [
        {
          "id": "chatSnippets.tree",
          "name": "%view.tree.name%"
        }
      ]
    },
    "commands": [
      {
        "command": "chatSnippets.insert",
        "title": "%command.insert.title%",
        "category": "ChatSnippets"
      },
      {
        "command": "chatSnippets.refresh",
        "title": "%command.refresh.title%",
        "category": "ChatSnippets"
      },
      {
        "command": "chatSnippets.openFile",
        "title": "%command.openFile.title%",
        "category": "ChatSnippets"
      }
    ],
    "menus": {
      "view/title": [
        {
          "command": "chatSnippets.refresh",
          "when": "view == chatSnippets.tree",
          "group": "navigation"
        }
      ]
    },
    "configuration": {
      "title": "ChatSnippets",
      "properties": {
        "chatSnippets.filePath": {
          "type": "string",
          "default": "",
          "description": "%config.filePath.description%",
          "scope": "machine"
        },
        "chatSnippets.mergeStrategy": {
          "type": "string",
          "default": "first",
          "enum": ["first", "merge"],
          "description": "%config.mergeStrategy.description%",
          "scope": "window"
        },
        "chatSnippets.pasteDelay": {
          "type": "number",
          "default": 1000,
          "minimum": 100,
          "description": "%config.pasteDelay.description%",
          "scope": "window"
        }
      }
    }
  },
  "devDependencies": {
    "@types/js-yaml": "^4.0.9",
    "@types/node": "^20.0.0",
    "@types/vscode": "^1.85.0",
    "@vscode/vsce": "^3.0.0",
    "typescript": "^5.5.0"
  },
  "dependencies": {
    "js-yaml": "^4.1.0"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2021",
    "outDir": "out",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "sourceMap": true,
    "declaration": false
  },
  "exclude": ["node_modules", "out"]
}
```

- [ ] **Step 3: Install dependencies**

Run: `pnpm install`

Expected: `node_modules/` populated, `pnpm-lock.yaml` created.

---
### Task 2: Default YAML Snippets File

**Files:**
- Create: `.vscode/chat-snippets.yaml`

**Interfaces:**
- Produces: Example YAML with `version: 1`, a few sample snippets across categories users can immediately see and test.

- [ ] **Step 1: Create .vscode/chat-snippets.yaml**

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
    description: 代码审查提示词

  - name: Commit Message
    content: |
      feat: 简要描述变更内容
    category: 通用
    description: Git 提交信息模板

  - name: Component
    content: |
      请使用 Angular 生成一个组件，包含模板和样式。
    category: Angular
    description: Angular 组件生成

  - name: Service
    content: |
      请使用 Angular 生成一个 Service，实现 HTTP 数据请求。
    category: Angular
    description: Angular 服务生成
```

---
### Task 3: YAML Loader

**Files:**
- Create: `src/storage/yamlLoader.ts`

**Interfaces:**
- Produces: `SnippetItem` interface, `loadSnippets()` function, `findYamlFiles()` function
- Consumes: vscode workspace configuration, fs, path, js-yaml

- [ ] **Step 1: Create yamlLoader.ts**

```typescript
import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import * as yaml from 'js-yaml';

export interface SnippetItem {
  name: string;
  content: string;
  category: string;
  description?: string;
}

interface SnippetData {
  version: number;
  snippets: SnippetItem[];
}

/**
 * Load snippets based on the current merge strategy.
 * Returns empty array on any parse failure — never throws or shows errors.
 */
export function loadSnippets(): SnippetItem[] {
  const files = findYamlFiles();
  if (files.length === 0) return [];

  const strategy = vscode.workspace.getConfiguration('chatSnippets')
    .get<'first' | 'merge'>('mergeStrategy', 'first');

  if (strategy === 'first') {
    return parseYamlFile(files[0])?.snippets ?? [];
  }

  // merge: concatenate all file contents
  const all: SnippetItem[] = [];
  for (const file of files) {
    const data = parseYamlFile(file);
    if (data) {
      all.push(...data.snippets);
    }
  }
  return all;
}

/**
 * Find YAML files by priority:
 * 1. chatSnippets.filePath config (absolute path)
 * 2. <workspace>/.vscode/chat-snippets.yaml
 * 3. ~/.vscode/chat-snippets.yaml
 */
export function findYamlFiles(): string[] {
  const configPath = vscode.workspace.getConfiguration('chatSnippets')
    .get<string>('filePath', '');

  if (configPath) {
    return fs.existsSync(configPath) ? [configPath] : [];
  }

  const files: string[] = [];

  // Workspace-level
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (workspaceFolders) {
    const wsFile = path.join(
      workspaceFolders[0].uri.fsPath,
      '.vscode',
      'chat-snippets.yaml',
    );
    if (fs.existsSync(wsFile)) {
      files.push(wsFile);
    }
  }

  // User home-level
  const homedir = os.homedir();
  const homeFile = path.join(homedir, '.vscode', 'chat-snippets.yaml');
  if (fs.existsSync(homeFile)) {
    files.push(homeFile);
  }

  return files;
}

function parseYamlFile(filePath: string): SnippetData | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = yaml.load(content) as SnippetData;
    if (!data || !Array.isArray(data.snippets)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}
```

- [ ] **Step 2: Verify compilation**

Run: `npx tsc --noEmit`
Expected: No TypeScript errors.

---
### Task 4: Tree View Nodes

**Files:**
- Create: `src/treeView/nodes.ts`

**Interfaces:**
- Produces: `CategoryNode` (collapsible, holds children), `SnippetNode` (leaf, holds snippet data + insert command binding)
- Consumes: `SnippetItem` from `../storage/yamlLoader`

- [ ] **Step 1: Create nodes.ts**

```typescript
import * as vscode from 'vscode';
import type { SnippetItem } from '../storage/yamlLoader';

/**
 * A category node that expands to show its snippet children.
 */
export class CategoryNode extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly children: SnippetNode[],
  ) {
    super(label, vscode.TreeItemCollapsibleState.Collapsed);
  }
}

/**
 * A leaf snippet node. Clicking triggers the chatSnippets.insert command.
 */
export class SnippetNode extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly snippet: SnippetItem,
  ) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.tooltip = snippet.description ?? '';
    this.command = {
      command: 'chatSnippets.insert',
      title: '',
      arguments: [this],
    };
  }
}
```

- [ ] **Step 2: Verify compilation**

Run: `npx tsc --noEmit`
Expected: No TypeScript errors.

---
### Task 5: Tree View Provider

**Files:**
- Create: `src/treeView/provider.ts`

**Interfaces:**
- Produces: `SnippetTreeProvider` class (implements `TreeDataProvider<CategoryNode | SnippetNode>`)
- Consumes: `loadSnippets()` from `../storage/yamlLoader`, `CategoryNode`/`SnippetNode` from `./nodes`

- [ ] **Step 1: Create provider.ts**

```typescript
import * as vscode from 'vscode';
import { CategoryNode, SnippetNode } from './nodes';
import { loadSnippets } from '../storage/yamlLoader';

/**
 * TreeDataProvider that renders category → snippet hierarchy.
 * Categories are top-level nodes; snippets are their children.
 */
export class SnippetTreeProvider
  implements vscode.TreeDataProvider<CategoryNode | SnippetNode>
{
  private _onDidChangeTreeData = new vscode.EventEmitter<
    CategoryNode | SnippetNode | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private categories: CategoryNode[] = [];

  constructor() {
    this.reload();
  }

  getTreeItem(element: CategoryNode | SnippetNode): vscode.TreeItem {
    return element;
  }

  getChildren(
    element?: CategoryNode | SnippetNode,
  ): (CategoryNode | SnippetNode)[] {
    if (!element) return this.categories;
    if (element instanceof CategoryNode) return element.children;
    return [];
  }

  /** Reload YAML data from disk and rebuild the tree. */
  refresh(): void {
    this.reload();
    this._onDidChangeTreeData.fire();
  }

  private reload(): void {
    const items = loadSnippets();
    const map = new Map<string, SnippetNode[]>();

    for (const item of items) {
      const list = map.get(item.category) ?? [];
      list.push(new SnippetNode(item.name, item));
      map.set(item.category, list);
    }

    this.categories = Array.from(map.entries()).map(
      ([category, children]) => new CategoryNode(category, children),
    );
  }
}
```

- [ ] **Step 2: Verify compilation**

Run: `npx tsc --noEmit`
Expected: No TypeScript errors.

---
### Task 6: Insert Command

**Files:**
- Create: `src/commands/insert.ts`

**Interfaces:**
- Produces: `insertSnippet(node: SnippetNode): void` — copies content to clipboard, waits `pasteDelay`, executes paste.
- Consumes: `SnippetNode` from `../treeView/nodes`, vscode clipboard API, vscode configuration

- [ ] **Step 1: Create insert.ts**

```typescript
import * as vscode from 'vscode';
import { SnippetNode } from '../treeView/nodes';

/**
 * Copy snippet content to clipboard, then paste after configured delay.
 * No UI feedback per spec (no notifications, no status bar messages).
 */
export function insertSnippet(node: SnippetNode): void {
  const delay = vscode.workspace
    .getConfiguration('chatSnippets')
    .get<number>('pasteDelay', 1000);

  vscode.env.clipboard.writeText(node.snippet.content);

  setTimeout(() => {
    vscode.commands.executeCommand('editor.action.clipboardPasteAction');
  }, delay);
}
```

- [ ] **Step 2: Verify compilation**

Run: `npx tsc --noEmit`
Expected: No TypeScript errors.

---
### Task 7: Extension Entry Point

**Files:**
- Create: `src/extension.ts`

**Interfaces:**
- Consumes: `SnippetTreeProvider` from `./treeView/provider`, `insertSnippet` from `./commands/insert`, `findYamlFiles` from `./storage/yamlLoader`
- Registration: `chatSnippets.tree` provider, `chatSnippets.insert` command, `chatSnippets.refresh` command, `chatSnippets.openFile` command

- [ ] **Step 1: Create extension.ts**

```typescript
import * as vscode from 'vscode';
import { SnippetTreeProvider } from './treeView/provider';
import { insertSnippet } from './commands/insert';
import { SnippetNode } from './treeView/nodes';
import { findYamlFiles } from './storage/yamlLoader';

let treeProvider: SnippetTreeProvider;

export function activate(context: vscode.ExtensionContext): void {
  treeProvider = new SnippetTreeProvider();

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('chatSnippets.tree', treeProvider),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.insert', (node?: SnippetNode) => {
      if (!node || !('snippet' in node)) return;
      insertSnippet(node);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.refresh', () => {
      treeProvider.refresh();
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.openFile', async () => {
      const files = findYamlFiles();
      if (files.length === 0) return;
      try {
        const doc = await vscode.workspace.openTextDocument(files[0]);
        vscode.window.showTextDocument(doc);
      } catch {
        // File vanished between discovery and open — silently ignore
      }
    }),
  );
}

export function deactivate(): void {
  // Nothing to clean up — all disposables are in context.subscriptions
}
```

- [ ] **Step 2: Verify compilation**

Run: `npx tsc --noEmit`
Expected: No TypeScript errors.

---
### Task 8: Debug Configuration & Tasks

**Files:**
- Create: `.vscode/launch.json`
- Create: `.vscode/tasks.json`

- [ ] **Step 1: Create .vscode/launch.json**

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Extension",
      "type": "extensionHost",
      "request": "launch",
      "args": ["--extensionDevelopmentPath=${workspaceFolder}"],
      "outFiles": ["${workspaceFolder}/out/**/*.js"],
      "preLaunchTask": "pnpm: watch"
    }
  ]
}
```

- [ ] **Step 2: Create .vscode/tasks.json**

```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "pnpm: watch",
      "type": "npm",
      "script": "watch",
      "path": "/",
      "problemMatcher": "$tsc-watch",
      "isBackground": true,
      "presentation": {
        "reveal": "never"
      },
      "group": {
        "kind": "build",
        "isDefault": true
      }
    }
  ]
}
```

---
### Task 9: Compile & Verify

- [ ] **Step 1: Full compilation**

Run: `pnpm run compile`

Expected: `out/extension.js`, `out/treeView/nodes.js`, `out/treeView/provider.js`, `out/storage/yamlLoader.js`, `out/commands/insert.js` created with matching `.js.map` files.

- [ ] **Step 2: Full type check**

Run: `pnpm run typecheck`

Expected: No TypeScript errors, exit code 0.

- [ ] **Step 3: Package verification (optional dry-run)**

Run: `pnpm run package`

Expected: `chat-snippets-0.0.1.vsix` created. Confirm with user before proceeding — packaging is optional.
