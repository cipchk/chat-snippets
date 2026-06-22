import * as vscode from 'vscode';
import { SnippetTreeProvider } from './treeView/provider';
import { insertSnippet } from './commands/insert';
import { quickPickSnippet } from './commands/quickPick';
import { SnippetNode } from './treeView/nodes';
import { findYamlFiles } from './storage/yamlLoader';

let treeProvider: SnippetTreeProvider;

export function activate(context: vscode.ExtensionContext): void {
  treeProvider = new SnippetTreeProvider();

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('chatSnippets.tree', treeProvider),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.insert', (node?: SnippetNode) => {
      if (!node || !('snippet' in node)) return;
      insertSnippet(node);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.quickPick', quickPickSnippet),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.refresh', () => {
      treeProvider.refresh();
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('chatSnippets.openFile', async () => {
      const files = findYamlFiles();
      if (files.length === 0) return;
      try {
        const doc = await vscode.workspace.openTextDocument(files[0]);
        vscode.window.showTextDocument(doc);
      } catch {
        // File vanished between discovery and open — silently ignore
      }
    }),
  );
}

export function deactivate(): void {
  // Nothing to clean up — all disposables are in context.subscriptions
}
