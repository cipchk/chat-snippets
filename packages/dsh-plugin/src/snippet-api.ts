import type { SnippetError, SnippetItem } from '@chat-snippets/core/browser';

export interface SnippetPayload {
  readonly snippets: readonly SnippetItem[];
  readonly files: readonly string[];
  readonly searched: readonly string[];
  readonly errors: readonly SnippetError[];
}

/** 客户端统一读取片段数据；原生补全源与快捷键弹窗共用同一个 Host 路由。 */
export async function fetchSnippetPayload(sessionId: string, signal?: AbortSignal): Promise<SnippetPayload> {
  const response = await fetch(`/api/chat-snippets/snippets?sessionId=${encodeURIComponent(sessionId)}`, { signal });
  if (!response.ok) throw new Error(`snippets request failed: ${response.status}`);
  const body = await response.json() as {
    snippets?: unknown;
    files?: unknown;
    searched?: unknown;
    errors?: unknown;
  };

  return {
    snippets: Array.isArray(body.snippets) ? body.snippets as SnippetItem[] : [],
    files: stringList(body.files),
    searched: stringList(body.searched),
    errors: errorList(body.errors),
  };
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
