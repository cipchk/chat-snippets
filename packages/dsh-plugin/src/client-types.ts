import type { ComponentType, ReactNode } from 'react';

export interface ObservableSnapshot<T> {
  getSnapshot(): T;
  subscribe(listener: () => void): () => void;
}

export interface ConfigFormSnapshot {
  readonly status: 'loading' | 'ready' | 'unavailable';
  readonly value: Record<string, unknown> | undefined;
  readonly writable: boolean;
  readonly revision: number | undefined;
}

export type ConfigForm = ObservableSnapshot<ConfigFormSnapshot>;

export interface ClientConfigForms {
  get(entryId: string): ConfigForm;
}

export interface ClientSessionContext {
  readonly sessionId: string;
}

export interface ClientCommandAction {
  readonly kind: 'action';
  run(session: ClientSessionContext): void;
}

// DSH 客户端命令：这里只使用 action 类型。
export interface ClientCommandContribution {
  readonly name: string;
  label?(): string;
  description?(): string;
  readonly icon?: ComponentType<{ readonly size?: number }>;
  available(session: ClientSessionContext): boolean;
  readonly ui: ClientCommandAction;
}

export interface ClientCommandUi {
  register(contribution: ClientCommandContribution): () => void;
}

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

export interface SlotInjection {
  readonly hooks?: Readonly<Record<string, ObservableSnapshot<unknown>>>;
}

export interface SlotRegistration {
  readonly name: string;
  readonly id?: string;
  readonly key?: string;
  readonly order?: number;
  readonly label?: string | (() => string);
  readonly locale?: string;
  readonly inject?: () => SlotInjection;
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
  inject(services: readonly string[], callback: (scope: ClientContext) => void): void;
  locale: ClientLocale;
  configForms: ClientConfigForms;
  /** 通过 `ctx.inject(['commandUi'], …)` 按需注入。 */
  commandUi: ClientCommandUi;
  shortcuts: { register(command: ShortcutCommand): () => void };
  sessions: ClientSessions;
  sidebarRight: ClientSidebarRight;
  slots: ClientSlots;
}
