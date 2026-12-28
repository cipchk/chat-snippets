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
  showEntry: VolatileValue<boolean>;
  filePath: VolatileValue<string>;
  mergeStrategy: VolatileValue<SnippetMergeStrategy>;
  appendNewline: VolatileValue<boolean>;
}

// showEntry 仅用于客户端隐藏输入框入口；各字段标记为 volatile，保存后无需重启插件。
export const Config = z.object({
  showEntry: z.boolean().default(true).volatile(),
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
      // 远端主机上的工作区文件在 Host 本机不可读，只回退到本机用户级片段并明确提示。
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
    // 路由边界统一下转为错误数据，避免把异常抛到 HTTP 层。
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
