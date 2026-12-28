export interface SnippetItem {
  name: string;
  content: string;
  category: string;
  description?: string;
}

export interface SnippetError {
  file?: string;
  message: string;
}

export type SnippetMergeStrategy = 'first' | 'merge';

export interface SnippetFileOptions {
  filePath?: string;
  workspaceRoot?: string;
  homeDir: string;
  workspaceDirs: readonly string[];
  userDirs: readonly string[];
  mergeStrategy: SnippetMergeStrategy;
}

export interface SnippetFileSearch {
  files: string[];
  searched: string[];
}

export interface SnippetLoadResult {
  snippets: SnippetItem[];
  files: string[];
  searched: string[];
  errors: SnippetError[];
}

export interface SnippetContentOptions {
  appendNewline?: boolean;
  newline?: string;
}

export interface SnippetGroup {
  category: string;
  items: SnippetItem[];
}
