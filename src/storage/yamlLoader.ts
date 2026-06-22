import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import * as yaml from 'js-yaml';

export interface SnippetItem {
  name: string;
  content: string;
  category: string;
  description?: string;
}

interface SnippetData {
  version: number;
  snippets: SnippetItem[];
}

/**
 * Load snippets based on the current merge strategy.
 * Returns empty array on any parse failure — never throws or shows errors.
 */
export function loadSnippets(): SnippetItem[] {
  const files = findYamlFiles();
  if (files.length === 0) return [];

  const strategy = vscode.workspace.getConfiguration('chatSnippets')
    .get<'first' | 'merge'>('mergeStrategy', 'first');

  if (strategy === 'first') {
    return parseYamlFile(files[0])?.snippets ?? [];
  }

  // merge: concatenate all file contents
  const all: SnippetItem[] = [];
  for (const file of files) {
    const data = parseYamlFile(file);
    if (data) {
      all.push(...data.snippets);
    }
  }
  return all;
}

/**
 * Find YAML files by priority:
 * 1. chatSnippets.filePath config (absolute path)
 * 2. <workspace>/.vscode/chat-snippets.yaml
 * 3. ~/.vscode/chat-snippets.yaml
 */
export function findYamlFiles(): string[] {
  const configPath = vscode.workspace.getConfiguration('chatSnippets')
    .get<string>('filePath', '');

  if (configPath) {
    return fs.existsSync(configPath) ? [configPath] : [];
  }

  const files: string[] = [];

  // Workspace-level
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (workspaceFolders) {
    const wsFile = path.join(
      workspaceFolders[0].uri.fsPath,
      '.vscode',
      'chat-snippets.yaml',
    );
    if (fs.existsSync(wsFile)) {
      files.push(wsFile);
    }
  }

  // User home-level
  const homedir = os.homedir();
  const homeFile = path.join(homedir, '.vscode', 'chat-snippets.yaml');
  if (fs.existsSync(homeFile)) {
    files.push(homeFile);
  }

  return files;
}

function parseYamlFile(filePath: string): SnippetData | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = yaml.load(content) as SnippetData;
    if (!data || !Array.isArray(data.snippets)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}
