import * as os from 'os';
import * as vscode from 'vscode';
import { formatSnippetContent } from '@chat-snippets/core';
import { SnippetNode } from '../treeView/nodes';
import type { SnippetItem } from '../storage/yamlLoader';

/**
 * Copy snippet content to clipboard, then paste after configured delay.
 * No UI feedback per spec (no notifications, no status bar messages).
 */
export function insertSnippet(node: SnippetNode): void {
  executeInsert(node.snippet);
}

/** Core insert logic, shared by tree view click and QuickPick. */
export function executeInsert(item: SnippetItem): void {
  const config = vscode.workspace.getConfiguration('chatSnippets');
  const delay = config.get<number>('pasteDelay', 1500);
  const appendNewline = config.get<boolean>('appendNewline', false);

  // 与 DSH 共用同一套“去掉一个结尾换行，再按配置追加”的规则。
  const content = formatSnippetContent(item.content, {
    appendNewline,
    newline: os.EOL,
  });
  vscode.env.clipboard.writeText(content);

  setTimeout(() => {
    vscode.commands.executeCommand('editor.action.clipboardPasteAction');
  }, delay);
}
