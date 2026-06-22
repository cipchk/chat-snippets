import * as vscode from 'vscode';
import type { SnippetItem } from '../storage/yamlLoader';

/**
 * A category node that expands to show its snippet children.
 */
export class CategoryNode extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly children: SnippetNode[],
  ) {
    super(label, vscode.TreeItemCollapsibleState.Collapsed);
  }
}

/**
 * A leaf snippet node. Clicking triggers the chatSnippets.insert command.
 */
export class SnippetNode extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly snippet: SnippetItem,
  ) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.tooltip = snippet.description ?? '';
    this.command = {
      command: 'chatSnippets.insert',
      title: '',
      arguments: [this],
    };
  }
}
