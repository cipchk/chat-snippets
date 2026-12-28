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
    showEntry: { get: () => values.showEntry ?? true },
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

test('读取配置路径，并在响应中应用换行设置', async (t) => {
  const root = workspace(t);
  const file = write(root, 'custom.yaml', manifest);
  const { ctx, routes } = context();

  apply(ctx, config({ filePath: file, appendNewline: true }));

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

test('根据 sessionId 读取工作区片段', async (t) => {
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

test('相对路径直接返回错误，不回退到其他文件', async () => {
  const { ctx, routes } = context();

  apply(ctx, config({ filePath: 'relative.yaml' }));
  const response = await routes[0].fetch(
    new Request('http://localhost/api/chat-snippets/snippets'),
  );
  const body = await response.json();

  assert.equal(body.snippets.length, 0);
  assert.match(body.errors[0].message, /absolute/i);
});

test('远端执行主机跳过本地工作区查找并返回提示', async (t) => {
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
