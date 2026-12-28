import type { SnippetError, SnippetItem } from '@chat-snippets/core/browser';
import type {
  ClientSessions,
  ConversationService,
  SessionInput,
  SessionScope,
  TokenSpan,
} from './client-types';
import { fetchSnippetPayload } from './snippet-api';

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

/**
 * 搜索面板的跨组件状态。
 * 快捷键和输入框按钮都需要打开同一个面板，因此状态不能只放在 React 组件内部。
 */
export class PaletteController {
  readonly state: PaletteStore = createStore();
  private input: SessionInput | undefined;
  private span: TokenSpan | undefined;
  private sessionId: string | undefined;
  private previousFocus: HTMLElement | null = null;
  private abort: AbortController | undefined;

  constructor(private readonly sessions: ClientSessions) {}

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
    this.previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;

    if (sessionId === undefined) {
      this.state.update(() => ({ ...EMPTY, open: true, failure: 'no-session' }));
      return;
    }

    const scope = this.sessions.scope(sessionId);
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
      // 选区必须在焦点移入面板前捕获；打开后编辑器版本可能继续变化。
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
        // 等面板卸载后再还焦点，避免被 React 的同步更新抢回去。
        queueMicrotask(() => {
          if (target.isConnected) target.focus();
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
      // 优先按打开时的光标位置插入；草稿版本变化时退化为追加。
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

    try {
      const payload = await fetchSnippetPayload(sessionId, abort.signal);
      if (abort.signal.aborted) return;
      this.state.update((state) => ({
        ...state,
        loading: false,
        snippets: payload.snippets,
        files: payload.files,
        searched: payload.searched,
        errors: payload.errors,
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
