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

test('按工作区优先、用户目录兜底的顺序查找文件', (t) => {
  const root = workspace(t);
  const wsVscode = write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const wsDsh = write(root, '.dsh/chat-snippets.yaml', secondYaml);
  const homeDsh = write(root, 'home/.dsh/chat-snippets.yaml', firstYaml);
  const homeVscode = write(root, 'home/.vscode/chat-snippets.yaml', secondYaml);

  const found = findSnippetFiles(options(root));

  assert.deepEqual(found.files, [wsVscode, wsDsh, homeDsh, homeVscode]);
  assert.deepEqual(found.searched, [wsVscode, wsDsh, homeDsh, homeVscode]);
});

test('显式配置路径时不回退', (t) => {
  const root = workspace(t);
  write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const custom = write(root, 'custom.yaml', secondYaml);

  const found = findSnippetFiles(options(root, { filePath: custom }));

  assert.deepEqual(found.files, [custom]);
  assert.deepEqual(found.searched, [custom]);
});

test('配置的文件不存在时返回错误且不读取其他文件', (t) => {
  const root = workspace(t);
  write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const missing = path.join(root, 'does-not-exist.yaml');

  const result = loadSnippetFiles(options(root, { filePath: missing }));

  assert.deepEqual(result.snippets, []);
  assert.deepEqual(result.files, []);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].file, missing);
});

test('first 只解析第一个文件，merge 按顺序合并', (t) => {
  const root = workspace(t);
  const first = write(root, '.vscode/chat-snippets.yaml', firstYaml);
  const second = write(root, '.dsh/chat-snippets.yaml', secondYaml);

  const firstResult = loadSnippetFiles(options(root));
  assert.deepEqual(firstResult.snippets.map((item) => item.name), ['First']);
  assert.deepEqual(firstResult.files, [first]);

  const mergeResult = loadSnippetFiles(options(root, { mergeStrategy: 'merge' }));
  assert.deepEqual(mergeResult.snippets.map((item) => item.name), ['First', 'Second']);
  assert.deepEqual(mergeResult.files, [first, second]);
});

test('非法 YAML 被记录为错误且不会抛出', (t) => {
  const root = workspace(t);
  const file = write(root, 'bad.yaml', 'snippets: [\n');

  const result = loadSnippetFiles(options(root, { filePath: file }));

  assert.deepEqual(result.snippets, []);
  assert.equal(result.errors.length, 1);
});

test('非法条目被丢弃，合法条目继续保留', (t) => {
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

test('片段列表缺失 snippets 数组时被记录为错误', (t) => {
  const root = workspace(t);
  const file = write(root, 'shape.yaml', 'version: 1\n');

  const result = loadSnippetFiles(options(root, { filePath: file }));

  assert.deepEqual(result.snippets, []);
  assert.equal(result.errors.length, 1);
});

test('换行处理只去掉一个结尾换行并按配置追加', () => {
  assert.equal(formatSnippetContent('line\n'), 'line');
  assert.equal(formatSnippetContent('line\n\n'), 'line\n');
  assert.equal(formatSnippetContent('line\r\n'), 'line');
  assert.equal(formatSnippetContent('line\n', { appendNewline: true }), 'line\n');
  assert.equal(formatSnippetContent('line\n', { appendNewline: true, newline: '\r\n' }), 'line\r\n');
});

test('按首次出现顺序分组', () => {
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

test('搜索名称、分类和描述，不搜索正文', () => {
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
