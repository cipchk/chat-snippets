import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';

// 直接加载构建后的 Client bundle，用最小 DSH 上下文验证客户端入口逻辑。
const pluginDir = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(join(pluginDir, 'package.json'));
const React = require('react');

let client;
globalThis.window = {
  __ModuleLoader__: {
    load({ factory }) {
      client = factory((name) => {
        if (name === 'react') return React;
        throw new Error(`unexpected client module: ${name}`);
      });
    },
  },
};
globalThis.HTMLElement = class HTMLElement {};
globalThis.document = { activeElement: null };

await import(pathToFileURL(join(pluginDir, 'dist/client.js')).href);
if (client === undefined) throw new Error('chat-snippets-dsh Client module did not load');

function setup() {
  const state = {
    locale: new Map(),
    commands: [],
    shortcuts: [],
    slots: [],
    scopes: [],
    configRequests: [],
    settings: { showEntry: true, filePath: '', mergeStrategy: 'first', appendNewline: false },
    listeners: new Set(),
  };
  const configForm = {
    getSnapshot() {
      return { status: 'ready', value: state.settings, writable: true, revision: 1 };
    },
    subscribe(listener) {
      state.listeners.add(listener);
      return () => {
        state.listeners.delete(listener);
      };
    },
  };
  const ctx = {
    effect(callback) {
      callback();
    },
    inject(services, callback) {
      if (services.includes('commandUi')) callback(ctx);
    },
    locale: {
      register(namespace, dictionaries) {
        state.locale.set(namespace, dictionaries);
        return () => {};
      },
      bind(namespace) {
        return (key) => state.locale.get(namespace)?.en?.[key] ?? key;
      },
    },
    configForms: {
      get(namespace) {
        state.configRequests.push(namespace);
        return configForm;
      },
    },
    commandUi: {
      register(contribution) {
        state.commands.push(contribution);
        return () => {};
      },
    },
    shortcuts: {
      register(command) {
        state.shortcuts.push(command);
        return () => {};
      },
    },
    sessions: {
      scope(sessionId) {
        state.scopes.push(sessionId);
        return undefined;
      },
    },
    sidebarRight: { mounted: { getSnapshot: () => undefined } },
    slots: {
      inject(_name, callback) {
        callback();
      },
      register(options, component) {
        state.slots.push({ options, component });
        return () => {};
      },
    },
  };
  client.apply(ctx);
  return state;
}

test('注册 / 菜单片段命令和客户端入口', () => {
  const state = setup();

  assert.equal(state.commands.length, 1);
  const [command] = state.commands;
  assert.equal(command.name, 'snippets');
  assert.equal(command.label(), 'Snippets');
  assert.equal(command.description(), 'Open the snippet search palette');
  assert.equal(command.available({ sessionId: 'session-1' }), true);
  assert.equal(command.ui.kind, 'action');

  assert.deepEqual(state.shortcuts.map((shortcut) => shortcut.id), ['chat-snippets.search']);
  assert.deepEqual(
    state.slots.map(({ options }) => options.name).sort(),
    ['conversation.input.left', 'plugins.row.config', 'shell.overlay'].sort(),
  );
  assert.deepEqual(state.configRequests, ['chat-snippets']);
});

test('showEntry 关闭时隐藏输入框按钮', () => {
  const state = setup();
  const button = state.slots.find(({ options }) => options.name === 'conversation.input.left');
  assert.ok(button);
  const injection = button.options.inject?.();
  assert.ok(injection?.hooks?.showEntry);

  const source = injection.hooks.showEntry;
  assert.equal(source.getSnapshot(), true);
  let changes = 0;
  const unsubscribe = source.subscribe(() => {
    changes += 1;
  });

  state.settings.showEntry = false;
  state.listeners.forEach((listener) => listener());
  assert.equal(source.getSnapshot(), false);
  assert.equal(changes, 1);
  unsubscribe();

  const props = {
    sessionId: 'session-1',
    t: (key) => key,
    useShowEntry: (selector) => selector(source.getSnapshot()),
  };
  assert.equal(button.component(props), null);

  state.settings.showEntry = true;
  state.listeners.forEach((listener) => listener());
  assert.notEqual(button.component(props), null);
});

test('片段命令动作打开当前会话的搜索面板', () => {
  const state = setup();
  state.commands[0].ui.run({ sessionId: 'session-1' });
  assert.deepEqual(state.scopes, ['session-1']);
});
