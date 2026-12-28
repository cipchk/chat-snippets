import type { SnippetContentOptions } from './types';

export function formatSnippetContent(content: string, options: SnippetContentOptions = {}): string {
  // YAML 的 | 块标量通常会带一个结尾换行，先去掉再按配置追加。
  const trimmed = content.replace(/\r?\n$/u, '');
  return options.appendNewline === true
    ? `${trimmed}${options.newline ?? '\n'}`
    : trimmed;
}
