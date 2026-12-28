import type {
  ClientContext,
  ShortcutContext,
  ShortcutResolution,
} from './client-types';
import { makeButton, SnippetIcon } from './button';
import { ConfigPage } from './config-page';
import { CONFIG_NAMESPACE, CONFIG_PAGE_KEY, PALETTE_MODAL_ID, SHORTCUT_ID } from './constants';
import { en, NS, zh } from './locales';
import { PaletteController } from './palette-controller';
import { makePalette } from './palette-view';

export const inject = ['slots', 'locale', 'configForms', 'shortcuts', 'sessions', 'sidebarRight'];

function sessionIdFromTarget(target: unknown): string | undefined {
  if (target === null || typeof target !== 'object') return undefined;
  const closest = (target as {
    closest?: (selector: string) => { getAttribute(name: string): string | null } | null;
  }).closest;
  if (typeof closest !== 'function') return undefined;
  const container = closest.call(target, '[data-conversation-session]');
  const id = container?.getAttribute('data-conversation-session');
  return id === null || id === '' ? undefined : (id ?? undefined);
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'chat-snippets: locale');
  const t = ctx.locale.bind(NS);
  const controller = new PaletteController(ctx.sessions);

  ctx.effect(() => () => controller.dispose(), 'chat-snippets: palette controller');

  const resolveShortcut = (context: ShortcutContext): ShortcutResolution => {
    // 其他 modal 打开时不叠加；桌面端原生快捷键会绕过 modal 限制，所以这里也要显式拦截。
    if (context.modal !== null && context.modal !== PALETTE_MODAL_ID) {
      return { status: 'pass' };
    }
    if (controller.isOpen()) {
      return {
        status: 'handled',
        run: () => { controller.close({ restoreFocus: true }); },
      };
    }
    // 优先使用快捷键目标所在的对话（主对话或侧边对话）；目标不在对话内时退回主栏当前会话。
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

  // DSH 原生“添加”分组不可由插件扩展，命令入口会落在“指令”分组；
  // 命令服务按需注入，缺少命令菜单时按钮和快捷键仍可用。
  ctx.inject(['commandUi'], (scope) => {
    scope.effect(() => scope.commandUi.register({
      name: 'snippets',
      label: () => t('command.label'),
      description: () => t('command.description'),
      icon: SnippetIcon,
      available: () => true,
      ui: {
        kind: 'action',
        run: (session) => { controller.open(session.sessionId); },
      },
    }), 'chat-snippets: slash command');
  });

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'chat-snippets.palette',
    order: 100,
    locale: NS,
  }, makePalette(controller)));

  const configForm = ctx.configForms.get(CONFIG_NAMESPACE);
  // 只有显式关闭时才隐藏入口；配置尚未加载或旧配置没有该字段时保持显示。
  const showEntrySource = {
    getSnapshot: (): boolean => configForm.getSnapshot().value?.showEntry !== false,
    subscribe: (listener: () => void): (() => void) => configForm.subscribe(listener),
  };

  ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
    name: 'conversation.input.left',
    id: 'chat-snippets.button',
    order: 10,
    locale: NS,
    label: () => t('button.label'),
    inject: () => ({ hooks: { showEntry: showEntrySource } }),
  }, makeButton(controller)));

  // 配置页复用插件管理器提供的 ConfigPageForm，不再自己实现设置读写。
  ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config',
    key: CONFIG_PAGE_KEY,
    locale: NS,
  }, ConfigPage));
}
