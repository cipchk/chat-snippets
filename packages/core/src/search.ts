import type { SnippetItem } from './types';

function matchScore(field: string, token: string): number {
  const normalized = field.toLocaleLowerCase();
  if (normalized === token) return 100;
  if (normalized.startsWith(token)) return 60;
  return normalized.includes(token) ? 30 : 0;
}

function tokenScore(item: SnippetItem, token: string): number {
  const name = matchScore(item.name, token);
  const category = matchScore(item.category, token);
  const description = matchScore(item.description ?? '', token);

  // 名称命中最重要，其次分类，最后描述；正文不参与搜索，避免出现“看不见的命中”。
  return Math.max(
    name === 0 ? 0 : 1000 + name,
    category === 0 ? 0 : 100 + category,
    description,
  );
}

export function searchSnippets(snippets: readonly SnippetItem[], query: string): SnippetItem[] {
  const tokens = query.toLocaleLowerCase().trim().split(/\s+/u).filter(Boolean);
  if (tokens.length === 0) return [...snippets];

  return snippets
    .map((item, index) => ({
      item,
      index,
      score: tokens.reduce((total, token) => {
        const score = tokenScore(item, token);
        return score === 0 ? -1 : total + score;
      }, 0),
    }))
    .filter((entry) => entry.score >= 0)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map((entry) => entry.item);
}
