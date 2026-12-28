import * as fs from 'node:fs';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import type {
  SnippetError,
  SnippetFileOptions,
  SnippetFileSearch,
  SnippetItem,
  SnippetLoadResult,
} from './types';

export const SNIPPET_FILE_NAME = 'chat-snippets.yaml';

function isFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

export function findSnippetFiles(options: SnippetFileOptions): SnippetFileSearch {
  const filePath = options.filePath?.trim() ?? '';

  // 显式配置路径时只认这个路径，不再静默回退到工作区或用户目录。
  if (filePath !== '') {
    return { files: isFile(filePath) ? [filePath] : [], searched: [filePath] };
  }

  const searched: string[] = [];
  const files: string[] = [];

  const add = (candidate: string): void => {
    if (searched.includes(candidate)) return;
    searched.push(candidate);
    if (isFile(candidate)) files.push(candidate);
  };

  // 工作区文件优先，保证同一项目在 VSCode 与 DSH 中尽量读取同一份数据。
  if (options.workspaceRoot !== undefined) {
    for (const dir of options.workspaceDirs) {
      add(path.join(options.workspaceRoot, dir, SNIPPET_FILE_NAME));
    }
  }
  for (const dir of options.userDirs) {
    add(path.join(options.homeDir, dir, SNIPPET_FILE_NAME));
  }

  return { files, searched };
}

function parseSnippetFile(filePath: string): { snippets: SnippetItem[]; errors: SnippetError[] } {
  const errors: SnippetError[] = [];
  let document: unknown;

  try {
    document = yaml.load(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    // 解析异常统一转成可展示的错误数据，避免阻塞宿主启动或请求。
    errors.push({
      file: filePath,
      message: error instanceof Error ? error.message : String(error),
    });
    return { snippets: [], errors };
  }

  if (
    document === null ||
    typeof document !== 'object' ||
    Array.isArray(document) ||
    !Array.isArray((document as { snippets?: unknown }).snippets)
  ) {
    errors.push({
      file: filePath,
      message: 'Expected a YAML mapping with a snippets array.',
    });
    return { snippets: [], errors };
  }

  const snippets: SnippetItem[] = [];
  const rawSnippets = (document as { snippets: unknown[] }).snippets;

  rawSnippets.forEach((raw, index) => {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
      errors.push({ file: filePath, message: `Snippet #${index + 1} must be an object.` });
      return;
    }

    const item = raw as Record<string, unknown>;
    // README 约定 name/content/category 必填；缺字段的条目不能进入执行路径。
    if (typeof item.name !== 'string' || item.name.trim() === '') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has an invalid name.` });
      return;
    }
    if (typeof item.content !== 'string' || item.content.trim() === '') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has invalid content.` });
      return;
    }
    if (typeof item.category !== 'string' || item.category.trim() === '') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has an invalid category.` });
      return;
    }
    if (item.description !== undefined && typeof item.description !== 'string') {
      errors.push({ file: filePath, message: `Snippet #${index + 1} has an invalid description.` });
      return;
    }

    snippets.push({
      name: item.name,
      content: item.content,
      category: item.category,
      ...(item.description === undefined ? {} : { description: item.description }),
    });
  });

  return { snippets, errors };
}

export function loadSnippetFiles(options: SnippetFileOptions): SnippetLoadResult {
  const { files: found, searched } = findSnippetFiles(options);
  const configured = options.filePath?.trim() ?? '';
  const errors: SnippetError[] = [];

  if (configured !== '' && found.length === 0) {
    errors.push({ file: configured, message: 'The configured snippet file was not found.' });
  }

  // first 只读第一个存在的文件；merge 按查找顺序合并全部文件。
  const selected = options.mergeStrategy === 'merge' ? found : found.slice(0, 1);
  const files: string[] = [];
  const snippets: SnippetItem[] = [];

  for (const file of selected) {
    files.push(file);
    const parsed = parseSnippetFile(file);
    snippets.push(...parsed.snippets);
    errors.push(...parsed.errors);
  }

  return { snippets, files, searched, errors };
}
