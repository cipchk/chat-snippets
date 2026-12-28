import * as os from 'os';
import * as vscode from 'vscode';
import {
  findSnippetFiles,
  loadSnippetFiles,
  type SnippetFileOptions,
  type SnippetItem,
} from '@chat-snippets/core';

export type { SnippetItem };

function options(): SnippetFileOptions {
  const config = vscode.workspace.getConfiguration('chatSnippets');
  return {
    filePath: config.get<string>('filePath', ''),
    workspaceRoot: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
    homeDir: os.homedir(),
    // VSCode 保持原有查找约定：工作区与用户目录都只读 .vscode。
    workspaceDirs: ['.vscode'],
    userDirs: ['.vscode'],
    mergeStrategy: config.get<'first' | 'merge'>('mergeStrategy', 'first'),
  };
}

export function loadSnippets(): SnippetItem[] {
  // 解析错误对 VSCode 用户保持静默，由 Core 统一返回错误数据。
  return loadSnippetFiles(options()).snippets;
}

export function findYamlFiles(): string[] {
  return findSnippetFiles(options()).files;
}
