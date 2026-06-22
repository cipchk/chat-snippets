import * as os from 'os';
import * as vscode from 'vscode';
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

  // YAML literal block scalar (|) always appends one trailing \n.
  // Strip it first, then conditionally add a platform-EOL back.
  const trimmed = item.content.replace(/\n$/, '');
  const content = appendNewline ? trimmed + os.EOL : trimmed;
  vscode.env.clipboard.writeText(content);

  setTimeout(() => {
    vscode.commands.executeCommand('editor.action.clipboardPasteAction');
  }, delay);
}
