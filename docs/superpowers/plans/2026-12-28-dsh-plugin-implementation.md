# ChatSnippets DSH 插件实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reuse the ChatSnippets YAML data and rules in DeepSeek Harness through a shortcut-driven search palette, a composer button, and a minimal settings page, while keeping the existing VSCode extension behavior unchanged.

**Architecture:** Extract host-neutral YAML loading, formatting, grouping, and search into `@chat-snippets/core`. The VSCode extension stays at the repository root and consumes the core. A new `chat-snippets-dsh` workspace package provides a Host HTTP route, a Client shortcut/button/palette, and a `plugins.row.config` page. Core and other runtime code are bundled into the DSH package; React stays external and comes from the DSH module table.

**Tech Stack:** TypeScript, pnpm workspace, esbuild, js-yaml, schemastery, React, DSH Cordis services/slots.

**Spec:** [2026-12-28-dsh-plugin-design.md](../specs/2026-12-28-dsh-plugin-design.md)

## Global Constraints

- Target DSH version: current installed `0.4.0-rc.1`; do not upgrade DSH.
- No DSH sidebar, snippet management page, clipboard flow, delayed paste, automatic send, or YAML sample-file creation.
- VSCode behavior, command IDs, configuration IDs, TreeView, QuickPick, and clipboard/paste behavior must remain unchanged.
- Shared core must contain no `vscode`, DSH, React, or browser-only imports.
- YAML values: `name`, `content`, and `category` are required non-empty strings; `description` is an optional string.
- DSH file lookup order: `filePath` config → workspace `.vscode/chat-snippets.yaml` → workspace `.dsh/chat-snippets.yaml` → `~/.dsh/chat-snippets.yaml` → `~/.vscode/chat-snippets.yaml`. Defaults: `mergeStrategy: 'first'`, `appendNewline: false`.
- DSH config page edits exactly `filePath`, `mergeStrategy`, and `appendNewline`. All three Host fields are `.volatile()`.
- DSH search matches only name, category, and description; no content search, fuzzy match, or grouping in the palette.
- Insert at the captured caret/selection; fallback to append only when the captured span is stale or insertion is refused.
- The shortcut is `primary+alt+Slash` on desktop and Web macOS/Windows, and `primary+shift+Comma` on Web Linux. `primary+Slash` is reserved by DSH.
- The DSH palette is a real modal (`role="dialog"`, `aria-modal="true"`, `data-shortcut-modal="chat-snippets.palette"`), and the shortcut command allows that modal id.
- Do not import DSH Client packages such as `@deepseek-ai/dsh-client-ui-primitives` into the DSH bundle. Use local components and `--dsw-alias-*` theme tokens.
- The DSH package's `dist/index.js` and `dist/client.js` are bundled and committed only as build artifacts excluded by `.gitignore`; install after building.
- Do not write a mock HTML page or fake browser screenshot for verification. Use unit/build checks, live slot inspection, and report browser-control limits.
- Each task ends with `pnpm` checks and a commit. Do not skip the failing-test step in the TDD tasks.

## File Structure

| File | Responsibility |
|---|---|
| `pnpm-workspace.yaml` | Add `packages/*` to the workspace. |
| `package.json` | Root scripts for core/DSH; use core from the VSCode extension. |
| `tsconfig.json` | Add explicit Node module resolution for the core package import. |
| `.vscodeignore` | Exclude the new `packages/**` tree from the VSCode VSIX. |
| `packages/core/package.json` | Private `@chat-snippets/core` package with Node and browser exports. |
| `packages/core/src/*.ts` | Shared types, loader, content formatting, grouping, search. |
| `packages/core/test/core.test.cjs` | Node-test coverage for the shared core. |
| `src/storage/yamlLoader.ts` | Thin VSCode adapter over the shared core. |
| `src/commands/insert.ts` | Use shared content formatting; keep clipboard + delay. |
| `src/treeView/provider.ts` | Use shared category grouping. |
| `src/treeView/nodes.ts` | Use the shared `SnippetItem` type. |
| `packages/dsh-plugin/package.json` | DSH bundle manifest, scripts, dev dependencies, client metadata. |
| `packages/dsh-plugin/cordis.patch.yml` | Insert the `chat-snippets` Host row. |
| `packages/dsh-plugin/src/host.ts` | Host config schema, authenticated route, workspace resolution, response. |
| `packages/dsh-plugin/test/host.test.mjs` | Route/config test against built Host output. |
| `packages/dsh-plugin/src/*.ts(x)` | Client controller, shortcut, button, palette, config page, local types, styles, locales. |
| `packages/dsh-plugin/test/*.test.ts` | Controller/session-target/config-draft tests where logic is DOM-free. |
| `packages/dsh-plugin/scripts/build.mjs` | Bundle Host ESM and wrap the Client CJS factory for `window.__ModuleLoader__`. |
| `packages/dsh-plugin/locale/*.json` | Plugin Manager display metadata. |
| `packages/dsh-plugin/docs/DETAIL.*.md` | Localized plugin detail documents. |
| `packages/dsh-plugin/icon.png` | Existing ChatSnippets icon. |

---

### Task 1: Shared Core and Workspace Setup

**Files:**
- Modify: `pnpm-workspace.yaml`
- Modify: `package.json`
- Create: `packages/core/package.json`
- Create: `packages/core/tsconfig.json`
- Create: `packages/core/src/types.ts`
- Create: `packages/core/src/loader.ts`
- Create: `packages/core/src/content.ts`
- Create: `packages/core/src/group.ts`
- Create: `packages/core/src/search.ts`
- Create: `packages/core/src/index.ts`
- Create: `packages/core/src/browser.ts`
- Create: `packages/core/test/core.test.cjs`

**Interfaces:**
- Consumes: nothing.
- Produces: `SnippetItem`, `SnippetError`, `SnippetMergeStrategy`, `SnippetFileOptions`, `SnippetFileSearch`, `SnippetLoadResult`, `SnippetGroup`; `findSnippetFiles(options)`, `loadSnippetFiles(options)`, `formatSnippetContent(content, options)`, `groupSnippetsByCategory(snippets)`, `searchSnippets(snippets, query)`.

- [ ] **Step 1: Add the workspace and root core scripts**

Update `pnpm-workspace.yaml`:

```yaml
packages:
  - packages/*

onlyBuiltDependencies:
  - esbuild
```

Add these scripts to the root `package.json` `scripts` block (leave existing scripts intact):

```json
"build:core": "pnpm --filter @chat-snippets/core build",
"test:core": "pnpm --filter @chat-snippets/core test"
```

- [ ] **Step 2: Create the core package manifest and compiler config**

`packages/core/package.json`:

```json
{
  "name": "@chat-snippets/core",
  "version": "0.0.0",
  "private": true,
  "description": "Shared snippet data, loading, formatting, grouping, and search for ChatSnippets hosts.",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./browser": {
      "types": "./dist/browser.d.ts",
      "default": "./dist/browser.js"
    },
    "./package.json": "./package.json"
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "pnpm run build && node --test test/*.test.cjs"
  },
  "dependencies": {
    "js-yaml": "^4.1.0"
  },
  "devDependencies": {
    "@types/js-yaml": "^4.0.9",
    "@types/node": "^26.0.0",
    "typescript": "^5.5.0"
  }
}
```

`packages/core/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2021",
    "module": "commonjs",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src",
    "types": ["node"]
  },
  "include": ["src"]
}
```

- [ ] **Step 3: Write the failing core tests before implementation**

Create `packages/core/test/core.test.cjs`:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const {
  findSnippetFiles,
  loadSnippetFiles,
  formatSnippetContent,
  groupSnippetsByCategory,
  searchSnippets,
} = require('../dist/index.js');

function workspace(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'chat-snippets-core-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function write(root, relative, content) {
  const file = path.join(root, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  return file;
}

function options(root, extra = {}) {
  return {
    workspaceRoot: root,
    homeDir: path.join(root, 'home'),
    workspaceDirs: ['.vscode', '.dsh'],
    userDirs: ['.dsh', '.vscode'],
    mergeStrategy: 'first',
    ...extra,
  };
}

const firstYaml = `version: 1
snippets:
  - name: First
    content: |
      First body
    category: General
`;

const secondYaml = `version: 1
snippets:
  - name: Second
    content: |
      Second body
    category: Other
`;

test('finds workspace files before user files in the requested order', (t) => {
  const root = workspace(t);
  const wsVscode = write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const wsDsh = write(root, '.dsh/chat-snippets.yaml', secondYaml);
  const homeDsh = write(root, 'home/.dsh/chat-snippets.yaml', firstYaml);
  const homeVscode = write(root, 'home/.vscode/chat-snippets.yaml', secondYaml);

  const found = findSnippetFiles(options(root));

  assert.deepEqual(found.files, [wsVscode, wsDsh, homeDsh, homeVscode]);
  assert.deepEqual(found.searched, [wsVscode, wsDsh, homeDsh, homeVscode]);
});

test('uses only the configured file path when it is set', (t) => {
  const root = workspace(t);
  write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const custom = write(root, 'custom.yaml', secondYaml);

  const found = findSnippetFiles(options(root, { filePath: custom }));

  assert.deepEqual(found.files, [custom]);
  assert.deepEqual(found.searched, [custom]);
});

test('reports a missing configured file without falling back', (t) => {
  const root = workspace(t);
  write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const missing = path.join(root, 'does-not-exist.yaml');

  const result = loadSnippetFiles(options(root, { filePath: missing }));

  assert.deepEqual(result.snippets, []);
  assert.deepEqual(result.files, []);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].file, missing);
});

test('first strategy parses only the first found file', (t) => {
  const root = workspace(t);
  const first = write(root, '.vscode/chat-snippets.yaml', firstYaml);
  write(root, '.dsh/chat-snippets.yaml', secondYaml);

  const result = loadSnippetFiles(options(root));

  assert.deepEqual(result.snippets.map((item) => item.name), ['First']);
  assert.deepEqual(result.files, [first]);
});

test('merge strategy parses every found file', (t) => {
  const root = workspace(t);
  const first = write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const second = write(root, '.dsh/chat-snippets.yaml', secondYaml);

  const result = loadSnippetFiles(options(root, { mergeStrategy: 'merge' }));

  assert.deepEqual(result.snippets.map((item) => item.name), ['First', 'Second']);
  assert.deepEqual(result.files, [first, second]);
});

test('invalid YAML is reported and does not throw', (t) => {
  const root = workspace(t);
  const file = write(root, 'bad.yaml', 'snippets: [\n');

  const result = loadSnippetFiles(options(root, { filePath: file }));

  assert.deepEqual(result.snippets, []);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].file, file);
});

test('invalid snippet entries are dropped while valid entries survive', (t) => {
  const root = workspace(t);
  const file = write(root, 'mixed.yaml', `version: 1
snippets:
  - name: Valid
    content: |
      Hello
    category: General
  - name: ''
    content: nope
    category: General
  - name: Missing content
    category: General
  - name: Bad description
    content: nope
    category: General
    description: 42
`);

  const result = loadSnippetFiles(options(root, { filePath: file }));

  assert.deepEqual(result.snippets.map((item) => item.name), ['Valid']);
  assert.equal(result.errors.length, 3);
});

test('a missing snippets array is reported', (t) => {
  const root = workspace(t);
  const file = write(root, 'shape.yaml', 'version: 1\n');

  const result = loadSnippetFiles(options(root, { filePath: file }));

  assert.deepEqual(result.snippets, []);
  assert.equal(result.errors.length, 1);
});

test('formats one trailing newline and applies the configured newline', () => {
  assert.equal(formatSnippetContent('line\n'), 'line');
  assert.equal(formatSnippetContent('line\n\n'), 'line\n');
  assert.equal(formatSnippetContent('line\r\n'), 'line');
  assert.equal(formatSnippetContent('line\n', { appendNewline: true }), 'line\n');
  assert.equal(formatSnippetContent('line\n', { appendNewline: true, newline: '\r\n' }), 'line\r\n');
});

test('groups snippets in first-seen category order', () => {
  const grouped = groupSnippetsByCategory([
    { name: 'A', content: 'a', category: 'One' },
    { name: 'B', content: 'b', category: 'Two' },
    { name: 'C', content: 'c', category: 'One' },
  ]);

  assert.deepEqual(grouped.map((group) => [group.category, group.items.map((item) => item.name)]), [
    ['One', ['A', 'C']],
    ['Two', ['B']],
  ]);
});

test('searches name, category, and description, but not content', () => {
  const items = [
    { name: 'Code Review', content: 'unrelated', category: 'General', description: 'Prompt' },
    { name: 'Angular Component', content: 'unrelated', category: 'Code Review', description: 'Generate' },
    { name: 'Commit', content: 'unrelated', category: 'Git', description: 'Code Review prompt' },
    { name: 'Other', content: 'Code Review in content', category: 'General', description: 'Nothing' },
  ];

  assert.deepEqual(searchSnippets(items, 'code review').map((item) => item.name), [
    'Code Review',
    'Angular Component',
    'Commit',
  ]);
  assert.deepEqual(searchSnippets(items, 'commit').map((item) => item.name), ['Commit']);
  assert.deepEqual(searchSnippets(items, 'code missing'), []);
  assert.deepEqual(searchSnippets(items, '').map((item) => item.name), items.map((item) => item.name));
});
```

- [ ] **Step 4: Create an empty core stub and verify the tests fail for the right reason**

Create `packages/core/src/index.ts` with this stub:

```ts
export {};
```

Create `packages/core/src/browser.ts` with:

```ts
export {};
```

Install dependencies and run the test:

```bash
pnpm install
pnpm --filter @chat-snippets/core test
```

Expected: the build passes; the tests fail because `findSnippetFiles` is not a function.

- [ ] **Step 5: Implement the core source**

`packages/core/src/types.ts`:

```ts
export interface SnippetItem {
  name: string;
  content: string;
  category: string;
  description?: string;
}

export interface SnippetError {
  file?: string;
  message: string;
}

export type SnippetMergeStrategy = 'first' | 'merge';

export interface SnippetFileOptions {
  filePath?: string;
  workspaceRoot?: string;
  homeDir: string;
  workspaceDirs: readonly string[];
  userDirs: readonly string[];
  mergeStrategy: SnippetMergeStrategy;
}

export interface SnippetFileSearch {
  files: string[];
  searched: string[];
}

export interface SnippetLoadResult {
  snippets: SnippetItem[];
  files: string[];
  searched: string[];
  errors: SnippetError[];
}

export interface SnippetContentOptions {
  appendNewline?: boolean;
  newline?: string;
}

export interface SnippetGroup {
  category: string;
  items: SnippetItem[];
}
```

`packages/core/src/loader.ts`:

```ts
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import type {
  SnippetError,
  SnippetFileOptions,
  SnippetFileSearch,
  SnippetItem,
  SnippetLoadResult,
} from './types';

export const SNIPPET_FILE_NAME = 'chat-snippets.yaml';

function isFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

export function findSnippetFiles(options: SnippetFileOptions): SnippetFileSearch {
  const filePath = options.filePath?.trim() ?? '';

  if (filePath !== '') {
    return { files: isFile(filePath) ? [filePath] : [], searched: [filePath] };
  }

  const searched: string[] = [];
  const files: string[] = [];

  const add = (candidate: string): void => {
    if (searched.includes(candidate)) return;
    searched.push(candidate);
    if (isFile(candidate)) files.push(candidate);
  };

  if (options.workspaceRoot !== undefined) {
    for (const dir of options.workspaceDirs) {
      add(path.join(options.workspaceRoot, dir, SNIPPET_FILE_NAME));
    }
  }
  for (const dir of options.userDirs) {
    add(path.join(options.homeDir, dir, SNIPPET_FILE_NAME));
  }

  return { files, searched };
}

function parseSnippetFile(filePath: string): { snippets: SnippetItem[]; errors: SnippetError[] } {
  const errors: SnippetError[] = [];
  let document: unknown;

  try {
    document = yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    errors.push({
      file: filePath,
      message: error instanceof Error ? error.message : String(error),
    });
    return { snippets: [], errors };
  }

  if (
    document === null ||
    typeof document !== 'object' ||
    Array.isArray(document) ||
    !Array.isArray((document as { snippets?: unknown }).snippets)
  ) {
    errors.push({
      file: filePath,
      message: 'Expected a YAML mapping with a snippets array.',
    });
    return { snippets: [], errors };
  }

  const snippets: SnippetItem[] = [];
  const rawSnippets = (document as { snippets: unknown[] }).snippets;

  rawSnippets.forEach((raw, index) => {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push({ file: filePath, message: `Snippet #${index + 1} must be an object.` });
      return;
    }

    const item = raw as Record<string, unknown>;
    if (typeof item.name !== 'string' || item.name.trim() === '') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has an invalid name.` });
      return;
    }
    if (typeof item.content !== 'string' || item.content.trim() === '') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has invalid content.` });
      return;
    }
    if (typeof item.category !== 'string' || item.category.trim() === '') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has an invalid category.` });
      return;
    }
    if (item.description !== undefined && typeof item.description !== 'string') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has an invalid description.` });
      return;
    }

    snippets.push({
      name: item.name,
      content: item.content,
      category: item.category,
      ...(item.description === undefined ? {} : { description: item.description }),
    });
  });

  return { snippets, errors };
}

export function loadSnippetFiles(options: SnippetFileOptions): SnippetLoadResult {
  const { files: found, searched } = findSnippetFiles(options);
  const configured = options.filePath?.trim() ?? '';
  const errors: SnippetError[] = [];

  if (configured !== '' && found.length === 0) {
    errors.push({ file: configured, message: 'The configured snippet file was not found.' });
  }

  const selected = options.mergeStrategy === 'merge' ? found : found.slice(0, 1);
  const files: string[] = [];
  const snippets: SnippetItem[] = [];

  for (const file of selected) {
    files.push(file);
    const parsed = parseSnippetFile(file);
    snippets.push(...parsed.snippets);
    errors.push(...parsed.errors);
  }

  return { snippets, files, searched, errors };
}
```

`packages/core/src/content.ts`:

```ts
import type { SnippetContentOptions } from './types';

export function formatSnippetContent(content: string, options: SnippetContentOptions = {}): string {
  const trimmed = content.replace(/\r?\n$/u, '');
  return options.appendNewline === true
    ? `${trimmed}${options.newline ?? '\n'}`
    : trimmed;
}
```

`packages/core/src/group.ts`:

```ts
import type { SnippetGroup, SnippetItem } from './types';

export function groupSnippetsByCategory(snippets: readonly SnippetItem[]): SnippetGroup[] {
  const groups = new Map<string, SnippetItem[]>();

  for (const snippet of snippets) {
    const group = groups.get(snippet.category);
    if (group === undefined) groups.set(snippet.category, [snippet]);
    else group.push(snippet);
  }

  return [...groups].map(([category, items]) => ({ category, items }));
}
```

`packages/core/src/search.ts`:

```ts
import type { SnippetItem } from './types';

function matchScore(field: string, token: string): number {
  const normalized = field.toLocaleLowerCase();
  if (normalized === token) return 100;
  if (normalized.startsWith(token)) return 60;
  return normalized.includes(token) ? 30 : 0;
}

function tokenScore(item: SnippetItem, token: string): number {
  const name = matchScore(item.name, token);
  const category = matchScore(item.category, token);
  const description = matchScore(item.description ?? '', token);

  return Math.max(
    name === 0 ? 0 : 1000 + name,
    category === 0 ? 0 : 100 + category,
    description,
  );
}

export function searchSnippets(snippets: readonly SnippetItem[], query: string): SnippetItem[] {
  const tokens = query.toLocaleLowerCase().trim().split(/\s+/u).filter(Boolean);

  if (tokens.length === 0) return [...snippets];

  return snippets
    .map((item, index) => ({
      item,
      index,
      score: tokens.reduce((total, token) => {
        const score = tokenScore(item, token);
        return score === 0 ? -1 : total + score;
      }, 0),
    }))
    .filter((entry) => entry.score >= 0)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map((entry) => entry.item);
}
```

`packages/core/src/index.ts`:

```ts
export * from './types';
export {
  SNIPPET_FILE_NAME,
  findSnippetFiles,
  loadSnippetFiles,
} from './loader';
export { formatSnippetContent } from './content';
export { groupSnippetsByCategory } from './group';
export { searchSnippets } from './search';
```

`packages/core/src/browser.ts`:

```ts
export type {
  SnippetContentOptions,
  SnippetError,
  SnippetGroup,
  SnippetItem,
  SnippetMergeStrategy,
} from './types';
export { formatSnippetContent } from './content';
export { groupSnippetsByCategory } from './group';
export { searchSnippets } from './search';
```

- [ ] **Step 6: Run the core tests and build**

```bash
pnpm install
pnpm --filter @chat-snippets/core test
```

Expected: all core tests pass.

- [ ] **Step 7: Commit**

```bash
git add pnpm-workspace.yaml package.json packages/core
git commit -m "feat: add shared snippet core"
```

---

### Task 2: VSCode Extension Adapter

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.json`
- Modify: `.vscodeignore`
- Modify: `src/storage/yamlLoader.ts`
- Modify: `src/commands/insert.ts`
- Modify: `src/treeView/provider.ts`
- Modify: `src/treeView/nodes.ts`

**Interfaces:**
- Consumes: core exports from Task 1.
- Produces: same VSCode `activate` flow and commands; `loadSnippets()`/`findYamlFiles()` keep their existing signatures.

- [ ] **Step 1: Add the root dependency and build orchestration**

Update the root `package.json`:

- Add `"@chat-snippets/core": "workspace:*"` to `dependencies`.
- Remove `"js-yaml"` from `dependencies`.
- Remove `"@types/js-yaml"` from `devDependencies`.
- Replace scripts with:

```json
"vscode:prepublish": "pnpm run compile",
"build:core": "pnpm --filter @chat-snippets/core build",
"compile": "pnpm run build:core && node esbuild.js",
"watch": "pnpm run build:core && node esbuild.js --watch",
"package": "vsce package --no-dependencies",
"typecheck": "pnpm run build:core && tsc --noEmit",
"pretest": "pnpm run compile",
"test:core": "pnpm --filter @chat-snippets/core test",
"build:dsh": "pnpm run build:core && pnpm --filter chat-snippets-dsh build",
"typecheck:dsh": "pnpm run build:core && pnpm --filter chat-snippets-dsh typecheck"
```

Add `"moduleResolution": "node"` to `tsconfig.json` `compilerOptions`.

Add `packages/**` to `.vscodeignore`.

- [ ] **Step 2: Replace the YAML loader with the core adapter**

`src/storage/yamlLoader.ts`:

```ts
import * as os from 'os';
import * as vscode from 'vscode';
import {
  findSnippetFiles,
  loadSnippetFiles,
  type SnippetFileOptions,
  type SnippetItem,
} from '@chat-snippets/core';

export type { SnippetItem };

function options(): SnippetFileOptions {
  const config = vscode.workspace.getConfiguration('chatSnippets');
  return {
    filePath: config.get<string>('filePath', ''),
    workspaceRoot: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
    homeDir: os.homedir(),
    workspaceDirs: ['.vscode'],
    userDirs: ['.vscode'],
    mergeStrategy: config.get<'first' | 'merge'>('mergeStrategy', 'first'),
  };
}

export function loadSnippets(): SnippetItem[] {
  return loadSnippetFiles(options()).snippets;
}

export function findYamlFiles(): string[] {
  return findSnippetFiles(options()).files;
}
```

- [ ] **Step 3: Use shared content formatting in insert**

In `src/commands/insert.ts`, import the core helper and replace the manual trim/newline logic:

```ts
import * as os from 'os';
import * as vscode from 'vscode';
import { formatSnippetContent } from '@chat-snippets/core';
import type { SnippetItem } from '../storage/yamlLoader';

export function insertSnippet(node: { snippet: SnippetItem }): void {
  executeInsert(node.snippet);
}

export function executeInsert(item: SnippetItem): void {
  const config = vscode.workspace.getConfiguration('chatSnippets');
  const delay = config.get<number>('pasteDelay', 1500);
  const appendNewline = config.get<boolean>('appendNewline', false);
  const content = formatSnippetContent(item.content, {
    appendNewline,
    newline: os.EOL,
  });

  vscode.env.clipboard.writeText(content);
  setTimeout(() => {
    vscode.commands.executeCommand('editor.action.clipboardPasteAction');
  }, delay);
}
```

- [ ] **Step 4: Group snippets through the shared core**

In `src/treeView/provider.ts`, replace the manual `Map` grouping with:

```ts
import { groupSnippetsByCategory } from '@chat-snippets/core';
import { loadSnippets } from '../storage/yamlLoader';

private reload(): void {
  const groups = groupSnippetsByCategory(loadSnippets());
  this.categories = groups.map(
    (group) => new CategoryNode(
      group.category,
      group.items.map((item) => new SnippetNode(item.name, item)),
    ),
  );
}
```

In `src/treeView/nodes.ts`, import `SnippetItem` from `@chat-snippets/core` instead of the storage adapter.

- [ ] **Step 5: Verify the VSCode adapter**

```bash
pnpm install
pnpm run typecheck
pnpm run compile
pnpm run test:core
```

Expected: all commands pass; the extension bundle still outputs `out/extension.js`.

- [ ] **Step 6: Commit**

```bash
git add package.json tsconfig.json .vscodeignore src packages/core
git commit -m "refactor: reuse snippet core in the VSCode extension"
```

---

### Task 3: DSH Host Route and Volatile Settings

**Files:**
- Create: `packages/dsh-plugin/package.json`
- Create: `packages/dsh-plugin/tsconfig.json`
- Create: `packages/dsh-plugin/cordis.patch.yml`
- Create: `packages/dsh-plugin/scripts/build.mjs`
- Create: `packages/dsh-plugin/src/host.ts`
- Create: `packages/dsh-plugin/test/host.test.mjs`

**Interfaces:**
- Consumes: core `loadSnippetFiles`, `formatSnippetContent`, `SnippetError`; root `build:dsh` script.
- Produces: Host `apply(ctx, config)`, `Config` schema with three volatile fields, authenticated route `/api/chat-snippets/snippets?sessionId=<id>`; built `dist/index.js`.

- [ ] **Step 1: Create the DSH package scaffold and host build**

`packages/dsh-plugin/package.json`:

```json
{
  "name": "chat-snippets-dsh",
  "version": "0.1.0",
  "private": true,
  "description": "Search YAML snippets with a shortcut and insert them into DeepSeek Harness conversations.",
  "type": "module",
  "main": "./dist/index.js",
  "exports": {
    ".": "./dist/index.js",
    "./package.json": "./package.json"
  },
  "files": ["dist", "cordis.patch.yml"],
  "dsh": {
    "bundle": {
      "patch": "./cordis.patch.yml"
    }
  },
  "scripts": {
    "build": "node scripts/build.mjs",
    "typecheck": "tsc -p tsconfig.json",
    "test": "pnpm run build && node --test test/host.test.mjs"
  },
  "devDependencies": {
    "@chat-snippets/core": "workspace:*",
    "@deepseek-ai/schemastery": "~3.21.0",
    "@types/node": "^26.0.0",
    "esbuild": "^0.28.1",
    "typescript": "^5.5.0"
  }
}
```

`packages/dsh-plugin/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["node"]
  },
  "include": ["src"]
}
```

`packages/dsh-plugin/cordis.patch.yml`:

```yaml
- insert:
    - id: chat-snippets
      name: chat-snippets-dsh
```

`packages/dsh-plugin/scripts/build.mjs`:

```js
import { build } from 'esbuild';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(resolve(root, 'dist'), { recursive: true });

await build({
  entryPoints: [resolve(root, 'src/host.ts')],
  outfile: resolve(root, 'dist/index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: false,
  logLevel: 'silent',
});

console.log('built DSH Host');
```

- [ ] **Step 2: Write the failing Host test**

Create `packages/dsh-plugin/test/host.test.mjs`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { apply } from '../dist/index.js';

function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'chat-snippets-host-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function write(root, relative, content) {
  const file = join(root, relative);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, content, 'utf8');
  return file;
}

function config(values = {}) {
  return {
    filePath: { get: () => values.filePath ?? '' },
    mergeStrategy: { get: () => values.mergeStrategy ?? 'first' },
    appendNewline: { get: () => values.appendNewline ?? false },
  };
}

function context({ sessions = {}, directory = {} } = {}) {
  const routes = [];
  const ctx = {
    effect(callback) {
      callback();
    },
    connection: {
      fetch: {
        register(route) {
          routes.push(route);
          return async () => {};
        },
      },
    },
    sessions: {
      get(id) {
        return sessions[id];
      },
    },
    workingDirectory: {
      get(session) {
        return directory.get ? directory.get(session) : session.cwd;
      },
      host(session) {
        return directory.host ? directory.host(session) : undefined;
      },
    },
  };
  return { ctx, routes };
}

const manifest = `version: 1
snippets:
  - name: Review
    content: |
      Review this
    category: Code
`;

test('registers the route and reads the configured file', async (t) => {
  const root = workspace(t);
  const file = write(root, 'custom.yaml', manifest);
  const { ctx, routes } = context();

  apply(ctx, config({ filePath: file, appendNewline: true }));

  assert.equal(routes.length, 1);
  assert.equal(routes[0].path, '/api/chat-snippets/snippets');
  const response = await routes[0].fetch(
    new Request('http://localhost/api/chat-snippets/snippets'),
  );
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.deepEqual(body.snippets.map((item) => item.name), ['Review']);
  assert.equal(body.snippets[0].content, 'Review this\n');
  assert.deepEqual(body.files, [file]);
  assert.deepEqual(body.errors, []);
});

test('resolves the workspace from the requested session', async (t) => {
  const root = workspace(t);
  const file = write(root, '.vscode/chat-snippets.yaml', manifest);
  const previousHome = process.env.HOME;
  process.env.HOME = join(root, 'home');
  t.after(() => {
    process.env.HOME = previousHome;
  });
  const { ctx, routes } = context({
    sessions: {
      'session-1': { cwd: root },
    },
  });

  apply(ctx, config());
  const response = await routes[0].fetch(
    new Request('http://localhost/api/chat-snippets/snippets?sessionId=session-1'),
  );
  const body = await response.json();

  assert.deepEqual(body.files, [file]);
  assert.deepEqual(body.snippets.map((item) => item.name), ['Review']);
});

test('rejects a relative configured path', async (t) => {
  const { ctx, routes } = context();

  apply(ctx, config({ filePath: 'relative.yaml' }));
  const response = await routes[0].fetch(
    new Request('http://localhost/api/chat-snippets/snippets'),
  );
  const body = await response.json();

  assert.equal(body.snippets.length, 0);
  assert.match(body.errors[0].message, /absolute/i);
});

test('skips local workspace lookup for a remote execution host', async (t) => {
  const root = workspace(t);
  write(root, '.vscode/chat-snippets.yaml', manifest);
  const previousHome = process.env.HOME;
  process.env.HOME = join(root, 'home');
  t.after(() => {
    process.env.HOME = previousHome;
  });
  const { ctx, routes } = context({
    sessions: {
      'session-1': { cwd: root },
    },
    directory: {
      host: () => ({ id: 'ssh' }),
    },
  });

  apply(ctx, config());
  const response = await routes[0].fetch(
    new Request('http://localhost/api/chat-snippets/snippets?sessionId=session-1'),
  );
  const body = await response.json();

  assert.equal(body.snippets.length, 0);
  assert.match(body.errors[0].message, /remote/i);
});
```

- [ ] **Step 3: Create the Host stub and verify the test fails**

Create `packages/dsh-plugin/src/host.ts` with the config schema but no route:

```ts
import z from '@deepseek-ai/schemastery';

export type SnippetMergeStrategy = 'first' | 'merge';

interface VolatileValue<T> {
  get(): T;
}

export interface Config {
  filePath: VolatileValue<string>;
  mergeStrategy: VolatileValue<SnippetMergeStrategy>;
  appendNewline: VolatileValue<boolean>;
}

export const Config = z.object({
  filePath: z.string().default('').volatile(),
  mergeStrategy: z.union(['first', 'merge']).default('first').volatile(),
  appendNewline: z.boolean().default(false).volatile(),
});

export const inject = ['connection', 'sessions', 'workingDirectory'];

export function apply(_ctx: unknown, _config: Config): void {}
```

Run:

```bash
pnpm install
pnpm --filter chat-snippets-dsh test
```

Expected: the build passes; the Host tests fail because no route is registered.

- [ ] **Step 4: Implement the Host route**

Replace `packages/dsh-plugin/src/host.ts` with:

```ts
import { homedir } from 'node:os';
import { isAbsolute } from 'node:path';
import z from '@deepseek-ai/schemastery';
import {
  formatSnippetContent,
  loadSnippetFiles,
  type SnippetError,
  type SnippetItem,
  type SnippetMergeStrategy,
} from '@chat-snippets/core';

interface VolatileValue<T> {
  get(): T;
}

export interface Config {
  filePath: VolatileValue<string>;
  mergeStrategy: VolatileValue<SnippetMergeStrategy>;
  appendNewline: VolatileValue<boolean>;
}

export const Config = z.object({
  filePath: z.string().default('').volatile(),
  mergeStrategy: z.union(['first', 'merge']).default('first').volatile(),
  appendNewline: z.boolean().default(false).volatile(),
});

interface HostSession {
  readonly cwd?: string;
}

interface HostFetchRoute {
  readonly path: string;
  readonly methods: readonly ['GET'];
  readonly requestBody: 'buffered';
  readonly fetch: (request: Request) => Promise<Response>;
}

interface HostContext {
  effect(callback: () => unknown, label?: string): void;
  readonly connection: {
    readonly fetch: {
      register(route: HostFetchRoute): () => Promise<void>;
    };
  };
  readonly sessions: {
    get(id: string): HostSession | undefined;
  };
  readonly workingDirectory: {
    get(session: HostSession): string;
    host(session: HostSession): { readonly id: string } | undefined;
  };
}

const ROUTE = '/api/chat-snippets/snippets';
const WORKSPACE_DIRS = ['.vscode', '.dsh'] as const;
const USER_DIRS = ['.dsh', '.vscode'] as const;

export const inject = ['connection', 'sessions', 'workingDirectory'];

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

function respond(ctx: HostContext, config: Config, request: Request): Response {
  const filePath = config.filePath.get().trim();
  const mergeStrategy = config.mergeStrategy.get() === 'merge' ? 'merge' : 'first';
  const appendNewline = config.appendNewline.get();
  const errors: SnippetError[] = [];

  if (filePath !== '' && !isAbsolute(filePath)) {
    return json({
      snippets: [],
      files: [],
      searched: [filePath],
      errors: [{ file: filePath, message: 'The snippets file path must be absolute.' }],
    });
  }

  const sessionId = new URL(request.url).searchParams.get('sessionId') ?? undefined;
  const session = sessionId === undefined ? undefined : ctx.sessions.get(sessionId);
  let workspaceRoot: string | undefined;

  if (session !== undefined) {
    const remote = ctx.workingDirectory.host(session);
    if (remote === undefined) {
      workspaceRoot = ctx.workingDirectory.get(session);
    } else if (filePath === '') {
      errors.push({
        message: 'Workspace snippets are unavailable on this remote execution host.',
      });
    }
  }

  const loaded = loadSnippetFiles({
    filePath: filePath === '' ? undefined : filePath,
    workspaceRoot,
    homeDir: homedir(),
    workspaceDirs: WORKSPACE_DIRS,
    userDirs: USER_DIRS,
    mergeStrategy,
  });

  const snippets: SnippetItem[] = loaded.snippets.map((snippet) => ({
    ...snippet,
    content: formatSnippetContent(snippet.content, {
      appendNewline,
      newline: '\n',
    }),
  }));

  return json({
    snippets,
    files: loaded.files,
    searched: loaded.searched,
    errors: [...loaded.errors, ...errors],
  });
}

function safeRespond(ctx: HostContext, config: Config, request: Request): Response {
  try {
    return respond(ctx, config, request);
  } catch (error) {
    return json({
      snippets: [],
      files: [],
      searched: [],
      errors: [{ message: error instanceof Error ? error.message : String(error) }],
    });
  }
}

export function apply(ctx: HostContext, config: Config): void {
  ctx.effect(
    () => ctx.connection.fetch.register({
      path: ROUTE,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: (request) => Promise.resolve(safeRespond(ctx, config, request)),
    }),
    'chat-snippets: snippets route',
  );
}
```

- [ ] **Step 5: Run the Host tests**

```bash
pnpm --filter chat-snippets-dsh test
pnpm run typecheck:dsh
```

Expected: all Host tests pass and TypeScript reports no errors.

- [ ] **Step 6: Commit**

```bash
git add packages/dsh-plugin
git commit -m "feat: add DSH snippet host route"
```

---

### Task 4: DSH Client Shortcut, Button, and Search Palette

**Files:**
- Modify: `packages/dsh-plugin/package.json`
- Modify: `packages/dsh-plugin/tsconfig.json`
- Modify: `packages/dsh-plugin/scripts/build.mjs`
- Create: `packages/dsh-plugin/src/client-types.ts`
- Create: `packages/dsh-plugin/src/constants.ts`
- Create: `packages/dsh-plugin/src/locales.ts`
- Create: `packages/dsh-plugin/src/style.ts`
- Create: `packages/dsh-plugin/src/session-target.ts`
- Create: `packages/dsh-plugin/src/palette-controller.ts`
- Create: `packages/dsh-plugin/src/palette-view.tsx`
- Create: `packages/dsh-plugin/src/button.tsx`
- Create: `packages/dsh-plugin/src/client.tsx`
- Create: `packages/dsh-plugin/test/palette-controller.test.ts`
- Create: `packages/dsh-plugin/test/session-target.test.ts`

**Interfaces:**
- Consumes: `PaletteController` state and actions; core `searchSnippets`; DSH runtime services `slots`, `locale`, `shortcuts`, `sessions`, `sidebarRight`.
- Produces: Client module id `chat-snippets-dsh`; shortcut `chat-snippets.search`; overlay occupant `chat-snippets.palette`; composer button occupant `chat-snippets.button`.

- [ ] **Step 1: Extend the DSH package manifest, compiler config, and build script**

Update `packages/dsh-plugin/package.json`:

```json
{
  "name": "chat-snippets-dsh",
  "version": "0.1.0",
  "private": true,
  "description": "Search YAML snippets with a shortcut and insert them into DeepSeek Harness conversations.",
  "type": "module",
  "main": "./dist/index.js",
  "exports": {
    ".": "./dist/index.js",
    "./client": "./dist/client.js",
    "./package.json": "./package.json"
  },
  "files": ["dist", "cordis.patch.yml"],
  "dsh": {
    "bundle": {
      "patch": "./cordis.patch.yml"
    },
    "client": {
      "platform": "web",
      "inject": [
        "@deepseek-ai/dsh-client-locale",
        "@deepseek-ai/dsh-client-ui-slots",
        "@deepseek-ai/dsh-client-shortcuts",
        "@deepseek-ai/dsh-client-ui-conversation",
        "@deepseek-ai/dsh-client-ui-plugin-manager",
        "@deepseek-ai/dsh-client-ui-sidebar-right"
      ]
    }
  },
  "scripts": {
    "build": "node scripts/build.mjs",
    "typecheck": "tsc -p tsconfig.json",
    "test": "node --import tsx --test test/palette-controller.test.ts test/session-target.test.ts && pnpm run build && node --test test/host.test.mjs"
  },
  "devDependencies": {
    "@chat-snippets/core": "workspace:*",
    "@deepseek-ai/schemastery": "~3.21.0",
    "@types/node": "^26.0.0",
    "@types/react": "^19.0.0",
    "esbuild": "^0.28.1",
    "react": "^19.0.0",
    "tsx": "^4.20.0",
    "typescript": "^5.5.0"
  }
}
```

Update `packages/dsh-plugin/tsconfig.json` `compilerOptions`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "types": ["node"],
    "jsx": "react",
    "jsxFactory": "React.createElement",
    "jsxFragment": "React.Fragment"
  },
  "include": ["src", "test"]
}
```

Update `packages/dsh-plugin/scripts/build.mjs`:

```js
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
mkdirSync(dist, { recursive: true });

await build({
  entryPoints: [resolve(root, 'src/host.ts')],
  outfile: resolve(dist, 'index.js'),
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  sourcemap: false,
  logLevel: 'silent',
});

const client = await build({
  entryPoints: [resolve(root, 'src/client.tsx')],
  bundle: true,
  platform: 'browser',
  format: 'cjs',
  target: 'es2022',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  external: ['react'],
  write: false,
  sourcemap: false,
  logLevel: 'silent',
});

const code = client.outputFiles[0].text;
const indented = code.split('\n').map((line) => `    ${line}`).join('\n');
const wrapper = `window.__ModuleLoader__.load({
  id: "chat-snippets-dsh",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
${indented}
    return module.exports;
  }
});
`;

writeFileSync(resolve(dist, 'client.js'), wrapper);
console.log('built DSH Host and Client');
```

- [ ] **Step 2: Write the failing Client tests**

Create `packages/dsh-plugin/test/session-target.test.ts`:

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { sessionIdFromTarget } from '../src/session-target';

function target(sessionId: string | undefined) {
  return {
    closest(selector: string) {
      if (selector !== '[data-conversation-session]') return null;
      return {
        getAttribute(name: string) {
          return name === 'data-conversation-session' ? sessionId ?? null : null;
        },
      };
    },
  };
}

test('reads the conversation session from the closest marker', () => {
  assert.equal(sessionIdFromTarget(target('session-1')), 'session-1');
  assert.equal(sessionIdFromTarget(target(undefined)), undefined);
  assert.equal(sessionIdFromTarget(null), undefined);
  assert.equal(sessionIdFromTarget({ closest: () => null }), undefined);
});
```

Create `packages/dsh-plugin/test/palette-controller.test.ts`:

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { PaletteController } from '../src/palette-controller';
import type {
  ClientSessions,
  FocusTarget,
  SessionInput,
  SessionScope,
  TokenSpan,
} from '../src/client-types';

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function settle(controller: PaletteController): Promise<void> {
  for (let index = 0; index < 20; index += 1) {
    if (!controller.state.getSnapshot().loading) return;
    await tick();
  }
  throw new Error('palette did not finish loading');
}

function environment(options: { fallback?: boolean; blockFallback?: boolean } = {}) {
  const token: TokenSpan = { start: 3, end: 3, draftRev: 7 };
  const inserted: string[] = [];
  let focused = 0;
  let fallbackCalls = 0;
  let restored = 0;

  const input: SessionInput = {
    actions: {
      captureInsertion: () => token,
      insertText: (text, span) => {
        if (span.draftRev !== token.draftRev) return false;
        if (options.fallback) return false;
        inserted.push(text);
        return true;
      },
    },
    focus: () => {
      focused += 1;
    },
    requestDraftInitialization: () => {
      fallbackCalls += 1;
      return options.blockFallback ? 'blocked' : 'applied';
    },
  };

  const conversation = {
    input: {
      for: (_scope: SessionScope) => input,
    },
  };
  const scope: SessionScope = {
    get: (name) => name === 'conversation' ? conversation : undefined,
  };
  const sessions = {
    scope: (id: string) => id === 'session-1' ? scope : undefined,
  } as unknown as ClientSessions;
  const active: FocusTarget = {
    focus: () => {
      restored += 1;
    },
    isConnected: true,
  };

  const controller = new PaletteController({
    sessions,
    fetch: async () => new Response(JSON.stringify({
      snippets: [{
        name: 'Review',
        content: 'Review this',
        category: 'Code',
        description: 'A review prompt',
      }],
      files: ['/tmp/chat-snippets.yaml'],
      searched: ['/tmp/chat-snippets.yaml'],
      errors: [],
    }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
    getActiveElement: () => active,
  });

  return {
    controller,
    inserted,
    focused: () => focused,
    fallbackCalls: () => fallbackCalls,
    restored: () => restored,
  };
}

test('opens, loads snippets, and inserts at the captured span', async () => {
  const env = environment();

  env.controller.open('session-1');
  assert.equal(env.controller.isOpen(), true);
  await settle(env.controller);

  const state = env.controller.state.getSnapshot();
  assert.equal(state.loading, false);
  assert.equal(state.snippets.length, 1);
  assert.equal(env.controller.insert(state.snippets[0]!), true);
  assert.deepEqual(env.inserted, ['Review this']);
  assert.equal(env.focused(), 1);
  assert.equal(env.controller.isOpen(), false);
});

test('falls back to append when the captured span is stale', async () => {
  const env = environment({ fallback: true });

  env.controller.open('session-1');
  await settle(env.controller);
  const snippet = env.controller.state.getSnapshot().snippets[0]!;

  assert.equal(env.controller.insert(snippet), true);
  assert.equal(env.fallbackCalls(), 1);
  assert.equal(env.focused(), 1);
});

test('reports a blocked composer and stays open', async () => {
  const env = environment({ fallback: true, blockFallback: true });

  env.controller.open('session-1');
  await settle(env.controller);
  const snippet = env.controller.state.getSnapshot().snippets[0]!;

  assert.equal(env.controller.insert(snippet), false);
  assert.equal(env.controller.state.getSnapshot().failure, 'blocked');
  assert.equal(env.controller.isOpen(), true);
});

test('requires an active session before loading', () => {
  const env = environment();

  env.controller.open(undefined);

  assert.equal(env.controller.state.getSnapshot().failure, 'no-session');
});

test('restores previous focus when closing without an insert', async () => {
  const env = environment();

  env.controller.open('session-1');
  await settle(env.controller);
  env.controller.close({ restoreFocus: true });
  await tick();

  assert.equal(env.restored(), 1);
});

test('toggle closes an open palette', async () => {
  const env = environment();

  env.controller.toggle('session-1');
  await settle(env.controller);
  env.controller.toggle('session-1');

  assert.equal(env.controller.isOpen(), false);
});
```

Run:

```bash
pnpm install
pnpm --filter chat-snippets-dsh exec node --import tsx --test test/palette-controller.test.ts test/session-target.test.ts
```

Expected: the tests fail because the controller/helper modules do not exist yet.

- [ ] **Step 3: Add Client local types and constants**

`packages/dsh-plugin/src/client-types.ts`:

```ts
import type { ReactNode } from 'react';

export type Translate = (key: string) => string;

export interface TokenSpan {
  start: number;
  end: number;
  draftRev: number;
}

export interface SessionInput {
  readonly actions: {
    captureInsertion(): TokenSpan;
    insertText(text: string, span: TokenSpan): boolean;
  };
  focus(): void;
  requestDraftInitialization(options: {
    prompt?: string;
    whenDraftExists?: 'replace' | 'append' | 'keep';
    clearPreviousDraft?: boolean;
  }): 'applied' | 'preserved' | 'blocked';
}

export interface ConversationService {
  readonly input: { for(scope: SessionScope): SessionInput };
}

export interface SessionScope {
  get(name: 'conversation'): ConversationService | undefined;
}

export interface ClientSessions {
  scope(sessionId: string): SessionScope | undefined;
}

export interface FocusTarget {
  focus(): void;
  isConnected?: boolean;
}

export interface ClientSidebarRight {
  readonly mounted: { getSnapshot(): string | undefined };
}

export interface ShortcutBinding {
  code: string;
  modifiers: readonly ('primary' | 'control' | 'alt' | 'shift' | 'meta')[];
}

export type ShortcutProfile =
  | 'desktop:macos'
  | 'desktop:windows'
  | 'desktop:linux'
  | 'web:macos'
  | 'web:windows'
  | 'web:linux';

export interface ShortcutContext {
  readonly region: 'page' | 'editable' | 'terminal';
  readonly modal: string | null;
  readonly target: unknown;
}

export type ShortcutResolution =
  | { readonly status: 'handled'; run(): void }
  | { readonly status: 'blocked'; readonly reason: string }
  | { readonly status: 'pass' };

export interface ShortcutCommand {
  readonly id: string;
  readonly label: () => string;
  readonly aliases: readonly string[];
  readonly defaults: Readonly<Partial<Record<ShortcutProfile, ShortcutBinding>>>;
  readonly regions: readonly ('page' | 'editable' | 'terminal')[];
  readonly modals: readonly string[];
  resolve(context: ShortcutContext): ShortcutResolution;
}

export interface SlotRegistration {
  readonly name: string;
  readonly id?: string;
  readonly key?: string;
  readonly order?: number;
  readonly label?: string | (() => string);
  readonly locale?: string;
}

export type SlotComponent = (props: any) => ReactNode;

export interface ClientSlots {
  inject(name: string, callback: () => () => void): () => void;
  register(options: SlotRegistration, component: SlotComponent): () => void;
}

export interface ClientLocale {
  register(namespace: string, dictionaries: Record<string, Record<string, string>>): () => void;
  bind(namespace: string): Translate;
}

export interface ClientContext {
  effect(callback: () => void | (() => void), label?: string): void;
  locale: ClientLocale;
  shortcuts: { register(command: ShortcutCommand): () => void };
  sessions: ClientSessions;
  sidebarRight: ClientSidebarRight;
  slots: ClientSlots;
}
```

`packages/dsh-plugin/src/constants.ts`:

```ts
export const PLUGIN_ID = 'chat-snippets-dsh';
export const SHORTCUT_ID = 'chat-snippets.search';
export const PALETTE_MODAL_ID = 'chat-snippets.palette';
export const CONFIG_PAGE_KEY = 'chat-snippets-dsh#chat-snippets';
```

- [ ] **Step 4: Add Client locale dictionaries**

`packages/dsh-plugin/src/locales.ts`:

```ts
export const NS = 'chatSnippets';

export const en: Record<string, string> = {
  'shortcut.label': 'Search snippets',
  'button.label': 'Snippets',
  'button.title': 'Search snippets',
  'palette.title': 'Search snippets',
  'palette.searchLabel': 'Search snippets',
  'palette.placeholder': 'Search by name, category, or description',
  'palette.results': 'Snippets',
  'palette.loading': 'Loading snippets…',
  'palette.empty': 'No snippets match this search.',
  'palette.noFiles': 'No snippets YAML file was found.',
  'palette.source': 'Source',
  'palette.refresh': 'Reload snippets',
  'palette.retry': 'Retry',
  'palette.close': 'Close',
  'palette.hint': '↑↓ navigate · Enter insert · Esc close',
  'palette.failure.noSession': 'Open a conversation to insert snippets.',
  'palette.failure.noInput': 'The conversation input is unavailable.',
  'palette.failure.load': 'Could not load snippets.',
  'palette.failure.insert': 'Could not insert the snippet.',
  'palette.failure.blocked': 'The composer is busy or unavailable.',
  'config.summary': 'Search, merge, and newline settings for Chat Snippets',
  'config.intro': 'Snippet content stays in YAML. This page only changes where it is loaded from and how it is inserted.',
  'config.filePath.label': 'Snippets YAML path',
  'config.filePath.hint': 'Absolute path. Leave empty to search the workspace and home directories automatically.',
  'config.filePath.placeholder': '/absolute/path/to/chat-snippets.yaml',
  'config.filePath.invalid': 'Enter an absolute path, or leave the field empty.',
  'config.lookupOrder': 'Automatic lookup order: workspace .vscode/chat-snippets.yaml → workspace .dsh/chat-snippets.yaml → ~/.dsh/chat-snippets.yaml → ~/.vscode/chat-snippets.yaml',
  'config.mergeStrategy.label': 'Multiple YAML files',
  'config.mergeStrategy.hint': 'Used when more than one file is found.',
  'config.mergeStrategy.first': 'Use the first file',
  'config.mergeStrategy.merge': 'Merge all files',
  'config.appendNewline.label': 'Append a newline after inserted snippets',
  'config.appendNewline.hint': 'The existing YAML trailing newline is removed first.',
  'config.save': 'Save',
  'config.saving': 'Saving…',
  'config.saved': 'Saved. Reopen the snippet palette to use the new settings.',
  'config.saveFailed': 'Could not save settings.',
  'config.discard': 'Discard',
  'config.readOnly': 'These settings are read-only in this profile.',
  'config.unavailable': 'Configuration is unavailable.',
  'config.loading': 'Loading settings…',
  'config.unsaved': 'Unsaved changes',
};

export const zh: Record<string, string> = {
  'shortcut.label': '搜索片段',
  'button.label': '片段',
  'button.title': '搜索片段',
  'palette.title': '搜索片段',
  'palette.searchLabel': '搜索片段',
  'palette.placeholder': '按名称、分类或描述搜索',
  'palette.results': '片段',
  'palette.loading': '正在加载片段…',
  'palette.empty': '没有匹配的片段。',
  'palette.noFiles': '未找到片段 YAML 文件。',
  'palette.source': '来源',
  'palette.refresh': '重新加载片段',
  'palette.retry': '重试',
  'palette.close': '关闭',
  'palette.hint': '↑↓ 选择 · Enter 插入 · Esc 关闭',
  'palette.failure.noSession': '请先打开一个对话，再插入片段。',
  'palette.failure.noInput': '当前对话输入框不可用。',
  'palette.failure.load': '无法加载片段。',
  'palette.failure.insert': '无法插入片段。',
  'palette.failure.blocked': '输入框正在提交或当前不可用。',
  'config.summary': 'Chat Snippets 的查找、合并和换行设置',
  'config.intro': '片段内容仍保存在 YAML 中；这里只配置文件从哪里读取以及如何插入。',
  'config.filePath.label': '片段 YAML 路径',
  'config.filePath.hint': '绝对路径；留空时自动查找工作区和用户目录。',
  'config.filePath.placeholder': '/absolute/path/to/chat-snippets.yaml',
  'config.filePath.invalid': '请输入绝对路径，或留空。',
  'config.lookupOrder': '自动查找顺序：工作区 .vscode/chat-snippets.yaml → 工作区 .dsh/chat-snippets.yaml → ~/.dsh/chat-snippets.yaml → ~/.vscode/chat-snippets.yaml',
  'config.mergeStrategy.label': '多个 YAML 文件',
  'config.mergeStrategy.hint': '找到多个文件时生效。',
  'config.mergeStrategy.first': '只使用第一个文件',
  'config.mergeStrategy.merge': '合并所有文件',
  'config.appendNewline.label': '插入后在片段末尾追加换行',
  'config.appendNewline.hint': '原有 YAML 末尾换行会先被去掉。',
  'config.save': '保存',
  'config.saving': '正在保存…',
  'config.saved': '已保存。重新打开片段面板即可使用新设置。',
  'config.saveFailed': '保存设置失败。',
  'config.discard': '放弃更改',
  'config.readOnly': '当前配置为只读。',
  'config.unavailable': '配置不可用。',
  'config.loading': '正在加载设置…',
  'config.unsaved': '有未保存的更改',
};
```

- [ ] **Step 5: Add the Client styles**

`packages/dsh-plugin/src/style.ts`:

```ts
export const TOOLBAR_CSS = `
.cs-toolbar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.cs-toolbar:hover {
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.cs-toolbar:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
`;

export const PALETTE_CSS = `
.cs-overlay {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-mask-1);
}
.cs-dialog {
  box-sizing: border-box;
  width: min(640px, 100%);
  max-height: min(72vh, 680px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-panel);
  background: var(--dsw-alias-bg-layer-2);
  box-shadow: var(--dsw-elevation-prominent);
  color: var(--dsw-alias-label-primary);
}
.cs-dialog:focus {
  outline: none;
}
.cs-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.cs-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 12px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.cs-search-icon {
  flex: none;
  color: var(--dsw-alias-label-secondary);
}
.cs-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  font-family: inherit;
}
.cs-input::placeholder {
  color: var(--dsw-alias-label-secondary);
}
.cs-icon-button {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.cs-icon-button:hover {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
}
.cs-icon-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.cs-body {
  min-height: 96px;
  overflow: auto;
  padding: 8px;
}
.cs-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.cs-option {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 9px 10px;
  border-radius: 8px;
  cursor: pointer;
}
.cs-option-selected {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
}
.cs-option-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}
.cs-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.cs-category {
  flex: none;
  padding: 1px 6px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 4px;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-description {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
.cs-message {
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.cs-message-error {
  color: var(--dsw-alias-state-error-primary);
}
.cs-running {
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.cs-warning {
  margin: 0 0 8px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-state-warn-primary);
  border-radius: 8px;
  font-size: 12px;
  color: var(--dsw-alias-state-warn-primary);
}
.cs-warning-detail {
  margin-top: 4px;
  color: var(--dsw-alias-label-secondary);
  white-space: pre-wrap;
}
.cs-error {
  margin: 0 0 8px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-state-error-primary);
  border-radius: 8px;
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary);
}
.cs-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 24px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--dsw-alias-label-secondary);
}
.cs-paths {
  max-width: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-paths li {
  overflow-wrap: anywhere;
  padding: 2px 0;
}
.cs-paths code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.cs-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 12px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-source {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cs-footer-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}
.cs-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  cursor: pointer;
}
.cs-link:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.cs-hint {
  white-space: nowrap;
}
`;

export const CONFIG_CSS = `
.cs-config {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 680px;
  padding: 8px 0 24px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
.cs-config-intro {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  line-height: 20px;
}
.cs-config-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cs-config-label {
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.cs-config-hint {
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.cs-config-input,
.cs-config-select {
  box-sizing: border-box;
  width: 100%;
  height: 32px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.cs-config-input:focus-visible,
.cs-config-select:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 0;
}
.cs-config-input:disabled,
.cs-config-select:disabled {
  opacity: 0.6;
}
.cs-config-check {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cs-config-check input {
  accent-color: var(--dsw-alias-brand-primary);
}
.cs-config-lookup {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
}
.cs-config-lookup li {
  padding: 2px 0;
}
.cs-config-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cs-config-button {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  cursor: pointer;
}
.cs-config-button:hover {
  background: var(--dsw-alias-bg-layer-1);
}
.cs-config-button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.cs-config-button:disabled {
  opacity: 0.5;
  cursor: default;
}
.cs-config-button-primary {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-bg-base);
}
.cs-config-button-primary:hover {
  background: var(--dsw-alias-brand-primary);
  opacity: 0.9;
}
.cs-config-error {
  margin: 0;
  font-size: 12px;
  color: var(--dsw-alias-state-error-primary);
}
.cs-config-success {
  margin: 0;
  font-size: 12px;
  color: var(--dsw-alias-state-success-primary);
}
.cs-config-readonly {
  margin: 0;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary);
}
`;
```

- [ ] **Step 6: Add session-target and palette-controller modules**

`packages/dsh-plugin/src/session-target.ts`:

```ts
interface ClosestElement {
  getAttribute(name: string): string | null;
}

interface ClosestTarget {
  closest(selector: string): ClosestElement | null;
}

export function sessionIdFromTarget(target: unknown): string | undefined {
  if (target === null || typeof target !== 'object') return undefined;
  const closest = (target as Partial<ClosestTarget>).closest;
  if (typeof closest !== 'function') return undefined;
  const host = closest.call(target, '[data-conversation-session]');
  const id = host?.getAttribute('data-conversation-session');
  return id === null || id === '' ? undefined : (id ?? undefined);
}
```

`packages/dsh-plugin/src/palette-controller.ts`:

```ts
import type { SnippetError, SnippetItem } from '@chat-snippets/core/browser';
import type {
  ClientSessions,
  ConversationService,
  FocusTarget,
  SessionScope,
  SessionInput,
  TokenSpan,
} from './client-types';

export type PaletteFailure = 'no-session' | 'no-input' | 'load' | 'insert' | 'blocked';

export interface PaletteState {
  readonly open: boolean;
  readonly loading: boolean;
  readonly snippets: readonly SnippetItem[];
  readonly files: readonly string[];
  readonly searched: readonly string[];
  readonly errors: readonly SnippetError[];
  readonly failure: PaletteFailure | null;
}

export interface PaletteStore {
  getSnapshot(): PaletteState;
  subscribe(listener: () => void): () => void;
  update(update: (state: PaletteState) => PaletteState): void;
}

const EMPTY: PaletteState = {
  open: false,
  loading: false,
  snippets: [],
  files: [],
  searched: [],
  errors: [],
  failure: null,
};

function createStore(): PaletteStore {
  let state = EMPTY;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    update: (update) => {
      const next = update(state);
      if (next === state) return;
      state = next;
      for (const listener of listeners) listener();
    },
  };
}

export interface PaletteControllerDeps {
  readonly sessions: ClientSessions;
  readonly fetch?: (url: string, init?: { signal?: AbortSignal }) => Promise<Response>;
  readonly getActiveElement?: () => FocusTarget | null;
}

export class PaletteController {
  readonly state: PaletteStore = createStore();
  private input: SessionInput | undefined;
  private span: TokenSpan | undefined;
  private sessionId: string | undefined;
  private previousFocus: FocusTarget | null = null;
  private abort: AbortController | undefined;

  constructor(private readonly deps: PaletteControllerDeps) {}

  isOpen(): boolean {
    return this.state.getSnapshot().open;
  }

  toggle(sessionId: string | undefined): void {
    if (this.isOpen()) this.close({ restoreFocus: true });
    else this.open(sessionId);
  }

  open(sessionId: string | undefined): void {
    this.abort?.abort();
    this.abort = undefined;
    this.input = undefined;
    this.span = undefined;
    this.sessionId = sessionId;
    this.previousFocus = this.deps.getActiveElement?.() ?? null;

    if (sessionId === undefined) {
      this.state.update(() => ({ ...EMPTY, open: true, failure: 'no-session' }));
      return;
    }

    const scope = this.deps.sessions.scope(sessionId);
    const conversation = conversationOf(scope);
    let input: SessionInput | undefined;
    let failure: PaletteFailure | null = null;

    try {
      input = conversation?.input.for(scope as SessionScope);
      if (input === undefined) failure = 'no-input';
    } catch {
      failure = 'no-input';
    }

    if (input === undefined) {
      this.state.update(() => ({ ...EMPTY, open: true, failure }));
      return;
    }

    this.input = input;
    try {
      this.span = input.actions.captureInsertion();
    } catch {
      this.input = undefined;
      this.span = undefined;
      this.state.update(() => ({ ...EMPTY, open: true, failure: 'no-input' }));
      return;
    }

    this.state.update(() => ({ ...EMPTY, open: true, loading: true }));
    void this.load(sessionId);
  }

  close(options: { restoreFocus?: boolean } = {}): void {
    this.abort?.abort();
    this.abort = undefined;
    this.input = undefined;
    this.span = undefined;
    this.sessionId = undefined;
    this.state.update((state) => ({ ...state, open: false, loading: false, failure: null }));

    if (options.restoreFocus === true) {
      const target = this.previousFocus;
      this.previousFocus = null;
      if (target !== null) {
        queueMicrotask(() => {
          if (target.isConnected !== false) target.focus();
        });
      }
    } else {
      this.previousFocus = null;
    }
  }

  refresh(): void {
    if (!this.isOpen() || this.sessionId === undefined) return;
    this.state.update((state) => ({ ...state, loading: true, failure: null }));
    void this.load(this.sessionId);
  }

  insert(item: SnippetItem): boolean {
    const input = this.input;
    const span = this.span;

    if (input === undefined || span === undefined) {
      this.state.update((state) => ({ ...state, failure: 'no-input' }));
      return false;
    }

    let accepted = false;
    let blocked = false;
    try {
      accepted = input.actions.insertText(item.content, span);
      if (!accepted) {
        const result = input.requestDraftInitialization({
          prompt: item.content,
          whenDraftExists: 'append',
        });
        accepted = result === 'applied';
        blocked = result === 'blocked';
      }
    } catch {
      accepted = false;
    }

    if (!accepted) {
      this.state.update((state) => ({ ...state, failure: blocked ? 'blocked' : 'insert' }));
      return false;
    }

    this.close();
    input.focus();
    return true;
  }

  dispose(): void {
    this.abort?.abort();
    this.abort = undefined;
    this.input = undefined;
    this.span = undefined;
    this.sessionId = undefined;
    this.previousFocus = null;
    this.state.update((state) => ({ ...state, open: false, loading: false, failure: null }));
  }

  private async load(sessionId: string): Promise<void> {
    this.abort?.abort();
    const abort = new AbortController();
    this.abort = abort;
    const fetcher = this.deps.fetch ?? globalThis.fetch.bind(globalThis);
    const url = `/api/chat-snippets/snippets?sessionId=${encodeURIComponent(sessionId)}`;

    try {
      const response = await fetcher(url, { signal: abort.signal });
      if (!response.ok) throw new Error(`snippets request failed: ${response.status}`);
      const body = await response.json() as {
        snippets?: unknown;
        files?: unknown;
        searched?: unknown;
        errors?: unknown;
      };
      if (abort.signal.aborted) return;
      this.state.update((state) => ({
        ...state,
        loading: false,
        snippets: Array.isArray(body.snippets) ? body.snippets as SnippetItem[] : [],
        files: stringList(body.files),
        searched: stringList(body.searched),
        errors: errorList(body.errors),
        failure: null,
      }));
    } catch {
      if (abort.signal.aborted) return;
      this.state.update((state) => ({ ...state, loading: false, failure: 'load' }));
    }
  }
}

function conversationOf(scope: SessionScope | undefined): ConversationService | undefined {
  return scope?.get('conversation');
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function errorList(value: unknown): SnippetError[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (entry === null || typeof entry !== 'object') return [];
    const error = entry as { file?: unknown; message?: unknown };
    if (typeof error.message !== 'string') return [];
    return [{
      ...(typeof error.file === 'string' ? { file: error.file } : {}),
      message: error.message,
    }];
  });
}
```

- [ ] **Step 7: Add the palette view and composer button**

`packages/dsh-plugin/src/palette-view.tsx`:

```tsx
import * as React from 'react';
import { searchSnippets } from '@chat-snippets/core/browser';
import type { SnippetError } from '@chat-snippets/core/browser';
import { PALETTE_MODAL_ID } from './constants';
import type { Translate } from './client-types';
import type { PaletteController, PaletteFailure } from './palette-controller';
import { PALETTE_CSS } from './style';

function SearchGlyph(): React.ReactElement {
  return (
    <svg className="cs-search-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.4" />
      <path d="m10.5 10.5 3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function CloseGlyph(): React.ReactElement {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function trapTab(event: React.KeyboardEvent<HTMLDivElement>, dialog: HTMLDivElement | null): void {
  if (dialog === null) return;
  const focusable = [...dialog.querySelectorAll<HTMLElement>(
    'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
  )];
  if (focusable.length === 0) {
    event.preventDefault();
    dialog.focus();
    return;
  }
  const first = focusable[0]!;
  const last = focusable.at(-1)!;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function failureText(failure: PaletteFailure, t: Translate): string {
  switch (failure) {
    case 'no-session': return t('palette.failure.noSession');
    case 'no-input': return t('palette.failure.noInput');
    case 'load': return t('palette.failure.load');
    case 'insert': return t('palette.failure.insert');
    case 'blocked': return t('palette.failure.blocked');
  }
}

function ErrorList({ errors }: { errors: readonly SnippetError[] }): React.ReactElement {
  return (
    <div className="cs-warning" role="status">
      {errors.map((error, index) => (
        <div key={`${error.file ?? ''}:${index}`}>
          {error.message}
          {error.file === undefined ? null : <div className="cs-warning-detail">{error.file}</div>}
        </div>
      ))}
    </div>
  );
}

export function Palette({ controller, t }: {
  controller: PaletteController;
  t: Translate;
}): React.ReactElement | null {
  const state = React.useSyncExternalStore(
    controller.state.subscribe,
    controller.state.getSnapshot,
    controller.state.getSnapshot,
  );
  const [query, setQuery] = React.useState('');
  const [selected, setSelected] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const wasOpen = React.useRef(false);
  const results = React.useMemo(
    () => searchSnippets(state.snippets, query),
    [state.snippets, query],
  );
  const blocked = state.failure === 'no-session' || state.failure === 'no-input';
  const close = React.useCallback(() => {
    controller.close({ restoreFocus: true });
  }, [controller]);

  React.useEffect(() => {
    if (state.open && !wasOpen.current) {
      setQuery('');
      setSelected(0);
      const target = blocked ? dialogRef.current : inputRef.current;
      target?.focus();
    }
    wasOpen.current = state.open;
  }, [state.open, blocked]);

  React.useEffect(() => {
    setSelected(0);
  }, [query, state.snippets]);

  React.useEffect(() => {
    if (!state.open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-option-index="${selected}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selected, state.open]);

  if (!state.open) return null;

  const onDialogKeyDown = (event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      trapTab(event, dialogRef.current);
      return;
    }
    if (event.target !== inputRef.current) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (results.length > 0) setSelected((value) => (value + 1) % results.length);
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length > 0) setSelected((value) => (value - 1 + results.length) % results.length);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const item = results[selected];
      if (item !== undefined) controller.insert(item);
    }
  };

  const banners: React.ReactNode[] = [];
  if (state.failure === 'insert' || state.failure === 'blocked') {
    banners.push(
      <div key="insert-failure" className="cs-error" role="alert">
        {failureText(state.failure, t)}
      </div>,
    );
  }
  if (state.errors.length > 0) {
    banners.push(<ErrorList key="read-errors" errors={state.errors} />);
  }

  let body: React.ReactNode;
  if (blocked) {
    body = <div className="cs-message">{failureText(state.failure, t)}</div>;
  } else if (state.loading) {
    body = <div className="cs-running" role="status">{t('palette.loading')}</div>;
  } else if (state.failure === 'load') {
    body = (
      <div className="cs-empty">
        <div className="cs-message cs-message-error" role="alert">
          {failureText('load', t)}
        </div>
        <button type="button" className="cs-link" onClick={() => { controller.refresh(); }}>
          {t('palette.retry')}
        </button>
      </div>
    );
  } else if (results.length > 0) {
    body = (
      <>
        {banners}
        <div
          id="cs-results"
          ref={listRef}
          role="listbox"
          aria-label={t('palette.results')}
          className="cs-list"
        >
          {results.map((item, index) => (
            <div
              key={`${item.category}:${item.name}:${index}`}
              id={`cs-option-${index}`}
              role="option"
              aria-selected={index === selected}
              data-option-index={index}
              className={index === selected ? 'cs-option cs-option-selected' : 'cs-option'}
              onMouseMove={() => { setSelected(index); }}
              onClick={() => { controller.insert(item); }}
            >
              <div className="cs-option-head">
                <span className="cs-name">{item.name}</span>
                <span className="cs-category">{item.category}</span>
              </div>
              {item.description === undefined
                ? null
                : <div className="cs-description">{item.description}</div>}
            </div>
          ))}
        </div>
      </>
    );
  } else {
    const paths = state.searched.length > 0
      ? (
        <ul className="cs-paths">
          {state.searched.map((path) => (
            <li key={path}><code>{path}</code></li>
          ))}
        </ul>
      )
      : null;
    body = (
      <div className="cs-empty">
        {banners}
        {state.files.length === 0
          ? <div>{t('palette.noFiles')}</div>
          : <div>{t('palette.empty')}</div>}
        {state.files.length === 0 ? paths : null}
      </div>
    );
  }

  return (
    <div
      className="cs-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <style>{PALETTE_CSS}</style>
      <div
        ref={dialogRef}
        className="cs-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cs-palette-title"
        data-shortcut-modal={PALETTE_MODAL_ID}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
      >
        <h2 id="cs-palette-title" className="cs-sr">{t('palette.title')}</h2>
        <div className="cs-search">
          <SearchGlyph />
          <input
            ref={inputRef}
            className="cs-input"
            value={query}
            onChange={(event) => { setQuery(event.target.value); }}
            placeholder={t('palette.placeholder')}
            aria-label={t('palette.searchLabel')}
            role="combobox"
            aria-autocomplete="list"
            aria-controls="cs-results"
            aria-expanded={results.length > 0}
            aria-activedescendant={results.length > 0 ? `cs-option-${selected}` : undefined}
            disabled={blocked}
          />
          <button
            type="button"
            className="cs-icon-button"
            aria-label={t('palette.close')}
            onClick={close}
          >
            <CloseGlyph />
          </button>
        </div>
        <div className="cs-body">{body}</div>
        <div className="cs-footer">
          <span className="cs-source" title={state.files.join('\n')}>
            {state.files.length > 0
              ? `${t('palette.source')}: ${state.files[0]}${state.files.length > 1 ? ` +${state.files.length - 1}` : ''}`
              : ''}
          </span>
          <div className="cs-footer-actions">
            {!blocked
              ? (
                <button type="button" className="cs-link" onClick={() => { controller.refresh(); }}>
                  {t('palette.refresh')}
                </button>
              )
              : null}
            <span className="cs-hint">{t('palette.hint')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function makePalette(controller: PaletteController) {
  return function PaletteEntry({ t }: { t: Translate }): React.ReactElement | null {
    return <Palette controller={controller} t={t} />;
  };
}
```

`packages/dsh-plugin/src/button.tsx`:

```tsx
import * as React from 'react';
import type { Translate } from './client-types';
import type { PaletteController } from './palette-controller';
import { TOOLBAR_CSS } from './style';

function ClipboardGlyph(): React.ReactElement {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3.5" y="3" width="17" height="18" rx="3" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
      <path d="M7.5 2.5h9a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z" fill="currentColor" opacity="0.45" />
      <rect x="6.5" y="15.5" width="8" height="1.2" rx="0.6" fill="currentColor" opacity="0.25" />
      <rect x="6.5" y="17.8" width="11" height="1.2" rx="0.6" fill="currentColor" opacity="0.25" />
      <path
        d="M12.4 7C9.8 10.5 7.5 13 7 14.5c1.5.5 3-.3 3.5-1-.999 2.5-2 5-1.5 6.5 3-3.5 5.5-6.5 7-8-1.5-.5-3-.5-3.5.5 1-2 1-4-.1-5.5Z"
        fill="var(--dsw-alias-state-warn-primary)"
      />
    </svg>
  );
}

export function makeButton(controller: PaletteController) {
  return function SnippetButton({ sessionId, t }: {
    sessionId?: string;
    t: Translate;
  }): React.ReactElement {
    return (
      <>
        <style>{TOOLBAR_CSS}</style>
        <button
          type="button"
          className="cs-toolbar"
          aria-label={t('button.label')}
          title={t('button.title')}
          onMouseDown={(event) => { event.preventDefault(); }}
          onClick={() => { controller.open(sessionId); }}
        >
          <ClipboardGlyph />
        </button>
      </>
    );
  };
}
```

- [ ] **Step 8: Add the Client entry and shortcut**

`packages/dsh-plugin/src/client.tsx`:

```tsx
import type {
  ClientContext,
  ShortcutContext,
  ShortcutResolution,
} from './client-types';
import { makeButton } from './button';
import { PALETTE_MODAL_ID, SHORTCUT_ID } from './constants';
import { en, NS, zh } from './locales';
import { PaletteController } from './palette-controller';
import { makePalette } from './palette-view';
import { sessionIdFromTarget } from './session-target';

export const inject = ['slots', 'locale', 'shortcuts', 'sessions', 'sidebarRight'];

export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'chat-snippets: locale');
  const t = ctx.locale.bind(NS);
  const controller = new PaletteController({
    sessions: ctx.sessions,
    getActiveElement: () => (
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    ),
  });

  ctx.effect(() => () => controller.dispose(), 'chat-snippets: palette controller');

  const resolveShortcut = (context: ShortcutContext): ShortcutResolution => {
    if (context.modal !== null && context.modal !== PALETTE_MODAL_ID) {
      return { status: 'pass' };
    }
    if (controller.isOpen()) {
      return {
        status: 'handled',
        run: () => { controller.close({ restoreFocus: true }); },
      };
    }
    const sessionId = sessionIdFromTarget(context.target)
      ?? ctx.sidebarRight.mounted.getSnapshot();
    return {
      status: 'handled',
      run: () => { controller.open(sessionId); },
    };
  };

  ctx.effect(
    () => ctx.shortcuts.register({
      id: SHORTCUT_ID,
      label: () => t('shortcut.label'),
      aliases: ['snippets', 'snippet search'],
      defaults: {
        'desktop:macos': { code: 'Slash', modifiers: ['primary', 'alt'] },
        'desktop:windows': { code: 'Slash', modifiers: ['primary', 'alt'] },
        'desktop:linux': { code: 'Slash', modifiers: ['primary', 'alt'] },
        'web:macos': { code: 'Slash', modifiers: ['primary', 'alt'] },
        'web:windows': { code: 'Slash', modifiers: ['primary', 'alt'] },
        'web:linux': { code: 'Comma', modifiers: ['primary', 'shift'] },
      },
      regions: ['page', 'editable'],
      modals: [PALETTE_MODAL_ID],
      resolve: resolveShortcut,
    }),
    'chat-snippets: shortcut',
  );

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'chat-snippets.palette',
    order: 100,
    locale: NS,
  }, makePalette(controller)));

  ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: 'chat-snippets.button',
    order: 10,
    locale: NS,
    label: () => t('button.label'),
  }, makeButton(controller)));
}
```

- [ ] **Step 9: Run Client tests, typecheck, and build**

```bash
pnpm install
pnpm --filter chat-snippets-dsh exec node --import tsx --test test/palette-controller.test.ts test/session-target.test.ts
pnpm --filter chat-snippets-dsh typecheck
pnpm --filter chat-snippets-dsh build
```

Expected: all tests pass; `dist/index.js` and wrapped `dist/client.js` exist.

- [ ] **Step 10: Commit**

```bash
git add packages/dsh-plugin
git commit -m "feat: add DSH snippet shortcut and search palette"
```

---

### Task 5: DSH Minimal Configuration Page

**Files:**
- Modify: `packages/dsh-plugin/package.json`
- Modify: `packages/dsh-plugin/src/client.tsx`
- Create: `packages/dsh-plugin/src/config-draft.ts`
- Create: `packages/dsh-plugin/src/config-page.tsx`
- Create: `packages/dsh-plugin/test/config-draft.test.ts`

**Interfaces:**
- Consumes: Host Config schema with volatile `filePath`, `mergeStrategy`, `appendNewline` from Task 3; `plugins.row.config` form supplied by the DSH plugin manager; `CONFIG_PAGE_KEY`.
- Produces: `ConfigPage` component; registration under `plugins.row.config` with key `chat-snippets-dsh#chat-snippets`; atomic save of the three settings.

- [ ] **Step 1: Write the failing config logic tests**

Create `packages/dsh-plugin/test/config-draft.test.ts`:

```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acceptedConfig,
  isAbsoluteConfigPath,
  sameConfigDraft,
} from '../src/config-draft';

test('normalizes accepted config values', () => {
  assert.deepEqual(acceptedConfig({
    filePath: '/tmp/chat-snippets.yaml',
    mergeStrategy: 'merge',
    appendNewline: true,
  }), {
    filePath: '/tmp/chat-snippets.yaml',
    mergeStrategy: 'merge',
    appendNewline: true,
  });

  assert.deepEqual(acceptedConfig({
    mergeStrategy: 'unexpected',
    appendNewline: 'true',
  }), {
    filePath: '',
    mergeStrategy: 'first',
    appendNewline: false,
  });
});

test('accepts empty and absolute paths only', () => {
  assert.equal(isAbsoluteConfigPath(''), true);
  assert.equal(isAbsoluteConfigPath('/tmp/chat-snippets.yaml'), true);
  assert.equal(isAbsoluteConfigPath('C:\\Users\\me\\chat-snippets.yaml'), true);
  assert.equal(isAbsoluteConfigPath('\\\\server\\share\\chat-snippets.yaml'), true);
  assert.equal(isAbsoluteConfigPath('chat-snippets.yaml'), false);
  assert.equal(isAbsoluteConfigPath('..\\chat-snippets.yaml'), false);
});

test('compares the three editable fields', () => {
  const base = { filePath: '', mergeStrategy: 'first' as const, appendNewline: false };
  assert.equal(sameConfigDraft(base, { ...base }), true);
  assert.equal(sameConfigDraft(base, { ...base, appendNewline: true }), false);
  assert.equal(sameConfigDraft(base, { ...base, mergeStrategy: 'merge' }), false);
  assert.equal(sameConfigDraft(base, { ...base, filePath: '/x' }), false);
});
```

Run:

```bash
pnpm --filter chat-snippets-dsh exec node --import tsx --test test/config-draft.test.ts
```

Expected: the tests fail because `config-draft.ts` is missing.

- [ ] **Step 2: Add config draft helpers**

`packages/dsh-plugin/src/config-draft.ts`:

```ts
export interface ConfigDraft {
  filePath: string;
  mergeStrategy: 'first' | 'merge';
  appendNewline: boolean;
}

export function acceptedConfig(value: Record<string, unknown> | undefined): ConfigDraft {
  return {
    filePath: typeof value?.filePath === 'string' ? value.filePath : '',
    mergeStrategy: value?.mergeStrategy === 'merge' ? 'merge' : 'first',
    appendNewline: value?.appendNewline === true,
  };
}

export function isAbsoluteConfigPath(value: string): boolean {
  const filePath = value.trim();
  return filePath === ''
    || filePath.startsWith('/')
    || /^[A-Za-z]:[\\/]/u.test(filePath)
    || filePath.startsWith('\\\\');
}

export function sameConfigDraft(left: ConfigDraft, right: ConfigDraft): boolean {
  return left.filePath === right.filePath
    && left.mergeStrategy === right.mergeStrategy
    && left.appendNewline === right.appendNewline;
}
```

Run the new test again:

```bash
pnpm --filter chat-snippets-dsh exec node --import tsx --test test/config-draft.test.ts
```

Expected: the tests pass.

- [ ] **Step 3: Implement the config page**

`packages/dsh-plugin/src/config-page.tsx`:

```tsx
import * as React from 'react';
import type { Translate } from './client-types';
import {
  acceptedConfig,
  isAbsoluteConfigPath,
  sameConfigDraft,
  type ConfigDraft,
} from './config-draft';
import { CONFIG_CSS } from './style';

interface ConfigSnapshot {
  readonly status: 'loading' | 'ready' | 'unavailable';
  readonly value: Record<string, unknown> | undefined;
  readonly writable: boolean;
  readonly revision: number | undefined;
}

interface ConfigMutation {
  readonly op: 'set' | 'unset';
  readonly path: readonly string[];
  readonly value?: unknown;
}

export interface ConfigPageProps {
  readonly t: Translate;
  readonly view: 'summary' | 'page';
  readonly form?: {
    readonly state: ConfigSnapshot;
    mutate(ops: readonly ConfigMutation[], expectedRevision?: number): Promise<boolean>;
  } | undefined;
}

export function ConfigPage({ t, view, form }: ConfigPageProps): React.ReactElement {
  const pathId = React.useId();
  const mergeId = React.useId();
  const newlineId = React.useId();
  const accepted = React.useMemo(
    () => acceptedConfig(form?.state.value),
    [form?.state.value],
  );
  const [draft, setDraft] = React.useState<ConfigDraft | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState(false);
  const edited = React.useRef(false);
  const ready = form?.state.status === 'ready';
  const writable = form?.state.writable === true;

  React.useEffect(() => {
    if (!ready || edited.current) return;
    setDraft(accepted);
  }, [ready, form?.state.revision, accepted]);

  if (view === 'summary') {
    return <span>{t('config.summary')}</span>;
  }

  if (form === undefined) {
    return (
      <div className="cs-config">
        <style>{CONFIG_CSS}</style>
        <p className="cs-config-readonly">{t('config.unavailable')}</p>
      </div>
    );
  }

  if (form.state.status === 'loading') {
    return (
      <div className="cs-config">
        <style>{CONFIG_CSS}</style>
        <p className="cs-config-readonly">{t('config.loading')}</p>
      </div>
    );
  }

  if (form.state.status === 'unavailable') {
    return (
      <div className="cs-config">
        <style>{CONFIG_CSS}</style>
        <p className="cs-config-readonly">{t('config.unavailable')}</p>
      </div>
    );
  }

  if (draft === null) {
    return (
      <div className="cs-config">
        <style>{CONFIG_CSS}</style>
        <p className="cs-config-readonly">{t('config.loading')}</p>
      </div>
    );
  }

  const dirty = !sameConfigDraft(draft, accepted);
  const pathValid = isAbsoluteConfigPath(draft.filePath);
  const canSave = ready
    && writable
    && form.state.revision !== undefined
    && dirty
    && pathValid
    && !saving;

  const markEdited = (next: ConfigDraft): void => {
    edited.current = true;
    setDraft(next);
    setSaved(false);
    setError(false);
  };

  const discard = (): void => {
    edited.current = false;
    setDraft(accepted);
    setSaved(false);
    setError(false);
  };

  const save = async (): Promise<void> => {
    if (!canSave) return;
    setSaving(true);
    setError(false);
    setSaved(false);
    try {
      const ok = await form.mutate([
        { op: 'set', path: ['filePath'], value: draft.filePath.trim() },
        { op: 'set', path: ['mergeStrategy'], value: draft.mergeStrategy },
        { op: 'set', path: ['appendNewline'], value: draft.appendNewline },
      ], form.state.revision);
      if (!ok) {
        setError(true);
        return;
      }
      edited.current = false;
      setSaved(true);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const disabled = !writable || saving;

  return (
    <div className="cs-config">
      <style>{CONFIG_CSS}</style>
      <p className="cs-config-intro">{t('config.intro')}</p>

      <div className="cs-config-field">
        <label className="cs-config-label" htmlFor={pathId}>{t('config.filePath.label')}</label>
        <input
          id={pathId}
          className="cs-config-input"
          type="text"
          value={draft.filePath}
          placeholder={t('config.filePath.placeholder')}
          disabled={disabled}
          aria-describedby={`${pathId}-hint`}
          aria-invalid={!pathValid}
          onChange={(event) => { markEdited({ ...draft, filePath: event.target.value }); }}
        />
        <p id={`${pathId}-hint`} className="cs-config-hint">{t('config.filePath.hint')}</p>
        {!pathValid
          ? <p className="cs-config-error" role="alert">{t('config.filePath.invalid')}</p>
          : null}
        <p className="cs-config-hint">{t('config.lookupOrder')}</p>
      </div>

      <div className="cs-config-field">
        <label className="cs-config-label" htmlFor={mergeId}>{t('config.mergeStrategy.label')}</label>
        <select
          id={mergeId}
          className="cs-config-select"
          value={draft.mergeStrategy}
          disabled={disabled}
          aria-describedby={`${mergeId}-hint`}
          onChange={(event) => {
            markEdited({
              ...draft,
              mergeStrategy: event.target.value === 'merge' ? 'merge' : 'first',
            });
          }}
        >
          <option value="first">{t('config.mergeStrategy.first')}</option>
          <option value="merge">{t('config.mergeStrategy.merge')}</option>
        </select>
        <p id={`${mergeId}-hint`} className="cs-config-hint">{t('config.mergeStrategy.hint')}</p>
      </div>

      <div className="cs-config-field">
        <div className="cs-config-check">
          <input
            id={newlineId}
            type="checkbox"
            checked={draft.appendNewline}
            disabled={disabled}
            aria-describedby={`${newlineId}-hint`}
            onChange={(event) => {
              markEdited({ ...draft, appendNewline: event.target.checked });
            }}
          />
          <label className="cs-config-label" htmlFor={newlineId}>
            {t('config.appendNewline.label')}
          </label>
        </div>
        <p id={`${newlineId}-hint`} className="cs-config-hint">
          {t('config.appendNewline.hint')}
        </p>
      </div>

      {!writable
        ? <p className="cs-config-readonly">{t('config.readOnly')}</p>
        : null}
      {dirty ? <p className="cs-config-hint">{t('config.unsaved')}</p> : null}
      {error ? <p className="cs-config-error" role="alert">{t('config.saveFailed')}</p> : null}
      {saved ? <p className="cs-config-success" role="status">{t('config.saved')}</p> : null}

      <div className="cs-config-actions">
        <button
          type="button"
          className="cs-config-button cs-config-button-primary"
          disabled={!canSave}
          onClick={() => { void save(); }}
        >
          {saving ? t('config.saving') : t('config.save')}
        </button>
        <button
          type="button"
          className="cs-config-button"
          disabled={!dirty || saving}
          onClick={discard}
        >
          {t('config.discard')}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Register the config page in the Client entry**

In `packages/dsh-plugin/src/client.tsx`:

- Add `ConfigPage` import from `./config-page`.
- Add `CONFIG_PAGE_KEY` to the constants import.
- Add this registration after the button registration:

```tsx
  ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config',
    key: CONFIG_PAGE_KEY,
    locale: NS,
  }, ConfigPage));
```

Update the `test` script in `packages/dsh-plugin/package.json` to include `test/config-draft.test.ts`:

```json
"test": "node --import tsx --test test/palette-controller.test.ts test/session-target.test.ts test/config-draft.test.ts && pnpm run build && node --test test/host.test.mjs"
```

- [ ] **Step 5: Run config tests, typecheck, and build**

```bash
pnpm install
pnpm --filter chat-snippets-dsh test
pnpm --filter chat-snippets-dsh typecheck
pnpm --filter chat-snippets-dsh build
```

Expected: config-draft, controller, session-target, and Host tests pass; Client and Host bundles build.

- [ ] **Step 6: Commit**

```bash
git add packages/dsh-plugin
git commit -m "feat: add DSH snippet settings page"
```

---

### Task 6: Plugin Display Metadata, Docs, Build, Install, and Verification

**Files:**
- Create: `packages/dsh-plugin/locale/en.json`
- Create: `packages/dsh-plugin/locale/zh.json`
- Create: `packages/dsh-plugin/docs/DETAIL.en.md`
- Create: `packages/dsh-plugin/docs/DETAIL.zh.md`
- Create: `packages/dsh-plugin/README.md`
- Create: `packages/dsh-plugin/icon.png`
- Modify: `packages/dsh-plugin/package.json`
- Modify: `README.md`
- Modify: `README.zh-CN.md`
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: built Host/Client bundles; existing ChatSnippets icon; plugin manager install/display metadata.
- Produces: installable local bundle with localized title/description/detail/icon; verified live registrations and manual acceptance steps.

- [ ] **Step 1: Add display metadata and detail documents**

`packages/dsh-plugin/locale/en.json`:

```json
{
  "meta": {
    "title": "Chat Snippets",
    "description": "Search YAML snippets from a shortcut or the composer and insert them into the current conversation.",
    "detail": "docs/DETAIL.en.md"
  }
}
```

`packages/dsh-plugin/locale/zh.json`:

```json
{
  "meta": {
    "title": "Chat Snippets",
    "description": "通过快捷键或输入框按钮搜索 YAML 片段，并插入当前对话。",
    "detail": "docs/DETAIL.zh.md"
  }
}
```

`packages/dsh-plugin/docs/DETAIL.en.md`:

```markdown
# Chat Snippets

Search a YAML snippet and insert it into the current conversation without leaving the keyboard.

## Use

- Press `Cmd+Option+/` on macOS or `Ctrl+Alt+/` on Windows/Linux.
- Or click the snippet button in the composer toolbar.
- Type to filter by name, category, or description.
- Use `↑`/`↓` to choose and `Enter` to insert. `Esc` closes the palette.
- Search results with identical names preserve their YAML order.

The shortcut is listed in DSH's Keyboard shortcuts settings and can be changed there.

## YAML files

The plugin reads `chat-snippets.yaml` in this order:

1. The absolute path configured on the Plugins row.
2. The workspace `.vscode/chat-snippets.yaml`.
3. The workspace `.dsh/chat-snippets.yaml`.
4. `~/.dsh/chat-snippets.yaml`.
5. `~/.vscode/chat-snippets.yaml`.

The default strategy uses the first file found. Enable merging in the plugin settings to combine files. The palette footer shows the actual source.

## Settings

Open **Plugins → Chat Snippets → Configure** to edit:

- the YAML path;
- first-file vs merge-all mode;
- whether inserted snippets append a newline.

Settings apply to the next palette open. The YAML content itself is not edited from DSH.

## Limits

- Workspace snippets are not read from remote execution hosts.
- The palette searches names, categories, and descriptions, not snippet bodies.
- The plugin does not send messages; inserted text remains in the composer for review.
```

`packages/dsh-plugin/docs/DETAIL.zh.md`:

```markdown
# Chat Snippets

通过快捷键搜索 YAML 片段，并直接插入当前对话，不需要离开键盘。

## 使用

- macOS 按 `Cmd+Option+/`，Windows/Linux 按 `Ctrl+Alt+/`。
- 或点击输入框工具栏上的片段按钮。
- 按名称、分类或描述输入过滤。
- 用 `↑` / `↓` 选择，`Enter` 插入，`Esc` 关闭。
- 同名结果保持 YAML 原顺序。

快捷键会出现在 DSH 的“键盘快捷键”设置中，可在那里修改。

## YAML 文件

插件按以下顺序读取 `chat-snippets.yaml`：

1. Plugins 行配置的绝对路径。
2. 工作区 `.vscode/chat-snippets.yaml`。
3. 工作区 `.dsh/chat-snippets.yaml`。
4. `~/.dsh/chat-snippets.yaml`。
5. `~/.vscode/chat-snippets.yaml`。

默认只使用第一个找到的文件；在插件设置中开启合并后可组合多个文件。搜索面板底部会显示实际来源。

## 设置

打开 **Plugins → Chat Snippets → Configure** 可以修改：

- YAML 路径；
- 只使用第一个文件或合并所有文件；
- 插入片段后是否追加换行。

设置在下一次打开搜索面板时生效。DSH 中不修改 YAML 内容本身。

## 限制

- 远端执行主机的会话不会读取本地工作区片段。
- 搜索范围是名称、分类和描述，不包含片段正文。
- 插件不会自动发送消息；插入的内容仍留在输入框中供检查。
```

- [ ] **Step 2: Add the icon and package README**

```bash
cp resources/icon.png packages/dsh-plugin/icon.png
```

Create `packages/dsh-plugin/README.md` with:

````markdown
# Chat Snippets for DeepSeek Harness

Search YAML snippets from the composer and insert them into the current conversation.

## Install

From this repository:

```bash
pnpm install
pnpm run build:dsh
```

Then open **Plugins → Add plugin** in DSH and add the absolute path:

```text
<repository>/packages/dsh-plugin
```

## Use

Press `Cmd+Option+/` (macOS) or `Ctrl+Alt+/` (Windows/Linux), or click the snippet button in the composer toolbar. The shortcut is listed and editable in DSH's Keyboard shortcuts settings.

## Data

The plugin reads `chat-snippets.yaml` from the workspace, the DSH home, or the configured absolute path. See the plugin detail page for the exact lookup order.

## Development

```bash
pnpm --filter chat-snippets-dsh test
pnpm --filter chat-snippets-dsh typecheck
pnpm --filter chat-snippets-dsh build
```
````

- [ ] **Step 3: Extend the package exports and files**

Update `packages/dsh-plugin/package.json`:

- Add `"icon": "./icon.png"`.
- Add `"./icon": "./icon.png"`, `"./locale/*.json": "./locale/*.json"` to `exports`.
- Update `files` to:

```json
"files": ["dist", "locale", "docs", "icon.png", "cordis.patch.yml", "README.md"]
```

- [ ] **Step 4: Document the DSH plugin in the repository**

Add a short "DeepSeek Harness (DSH)" section to `README.md` and `README.zh-CN.md`:

```markdown
## DeepSeek Harness (DSH)

The DSH plugin lives in [`packages/dsh-plugin`](packages/dsh-plugin). It searches the same YAML format with a shortcut and inserts the selected snippet into the current conversation. See the plugin README for installation and usage.
```

Update `CLAUDE.md`'s file structure list with:

```text
packages/
├── core/                 # 共享 YAML / 搜索 / 格式化核心
└── dsh-plugin/           # DeepSeek Harness Host + Client 插件
```

and add `pnpm run test:core`, `pnpm run build:dsh`, and `pnpm run typecheck:dsh` to its development commands.

- [ ] **Step 5: Run the full verification matrix**

```bash
pnpm install
pnpm run test:core
pnpm run typecheck
pnpm run compile
pnpm run typecheck:dsh
pnpm --filter chat-snippets-dsh test
pnpm run build:dsh
```

Expected: every command exits 0. Confirm `packages/dsh-plugin/dist/index.js` and `packages/dsh-plugin/dist/client.js` exist and `dist/client.js` starts with `window.__ModuleLoader__.load`.

- [ ] **Step 6: Install the plugin into the current DSH profile**

Use the `plugin_manager` tool with:

```json
{
  "action": "install_bundle",
  "target": "/Users/cipchk/Desktop/work/chat-snippets/packages/dsh-plugin"
}
```

Expected: `application` is `applied`. If installation reports `already-installed`, use `set_plugin` with the plugin's saved row and `enabled: true` to recompose the linked directory.

Do not run pnpm inside the DSH profile yourself.

- [ ] **Step 7: Inspect live registration**

Use `cordis_inspect`:

1. `Slots.listSubTree` with `root: "shell.overlay"` — expect `chat-snippets.palette`.
2. `Slots.listSubTree` with `root: "conversation.input.left"` — expect `chat-snippets.button`.
3. `Slots.listSubTree` with `root: "plugins.row.config"` — expect key `chat-snippets-dsh#chat-snippets`.
4. `Config.listConfigs` filtered by `name: "chat-snippets-dsh"` — expect the `chat-snippets` entry with `filePath`, `mergeStrategy`, and `appendNewline`.

If a registration is missing, read the plugin's diagnostic and fix the bundle before reporting success. Do not claim shortcut or visual verification from slot registration alone.

- [ ] **Step 8: Report manual acceptance steps**

The following must be checked in the running GUI because this environment has no browser-control tool:

1. **Plugins page:** Chat Snippets shows the title, description, icon, and detail text; Configure opens the three fields.
2. **Settings save:** change `appendNewline`, save, reopen the palette, insert a snippet, and verify the newline behavior. Then restore the original value.
3. **Shortcut:** focus a conversation, press `Cmd+Option+/`, type a filter, select with arrows, press `Enter`; verify the snippet appears at the caret and focus returns to the composer.
4. **Button:** click the composer snippet button and verify the same palette opens.
5. **Current conversation:** verify the insertion lands in the focused main or side conversation.
6. **Escape and focus:** press `Esc`; verify the palette closes and focus returns to the previous control.
7. **Input method:** type Chinese with the palette open; confirm candidate selection with Enter does not insert a snippet.
8. **Empty state:** temporarily set an invalid or missing path, verify the source/error state, then restore the config.

Report what was verified and what remains unverified. Do not invent browser verification.

- [ ] **Step 9: Commit**

```bash
git add packages/dsh-plugin README.md README.zh-CN.md CLAUDE.md
git commit -m "docs: ship and document the DSH snippet plugin"
```

---

## Self-Review

- [ ] Every core behavior named in the spec has a task: file lookup and merge (Task 1), VSCode adapter (Task 2), Host route/session/remote handling (Task 3), shortcut/button/palette/IME/insertion (Task 4), config page (Task 5), metadata/install (Task 6).
- [ ] No placeholders remain: every step names files, commands, and expected results; code steps include actual source.
- [ ] Type names are consistent across tasks: `SnippetItem`, `SnippetError`, `PaletteState`, `PaletteController`, `ConfigDraft`, `ClientContext`.
- [ ] Verification does not claim browser behavior that cannot be checked in this environment.
