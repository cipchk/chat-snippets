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
