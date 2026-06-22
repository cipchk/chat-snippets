import * as vscode from 'vscode';
import { CategoryNode, SnippetNode } from './nodes';
import { loadSnippets } from '../storage/yamlLoader';

/**
 * TreeDataProvider that renders category → snippet hierarchy.
 * Categories are top-level nodes; snippets are their children.
 */
export class SnippetTreeProvider
  implements vscode.TreeDataProvider<CategoryNode | SnippetNode>
{
  private _onDidChangeTreeData = new vscode.EventEmitter<
    CategoryNode | SnippetNode | undefined | null | void
  >();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private categories: CategoryNode[] = [];

  constructor() {
    this.reload();
  }

  getTreeItem(element: CategoryNode | SnippetNode): vscode.TreeItem {
    return element;
  }

  getChildren(
    element?: CategoryNode | SnippetNode,
  ): (CategoryNode | SnippetNode)[] {
    if (!element) return this.categories;
    if (element instanceof CategoryNode) return element.children;
    return [];
  }

  /** Reload YAML data from disk and rebuild the tree. */
  refresh(): void {
    this.reload();
    this._onDidChangeTreeData.fire();
  }

  private reload(): void {
    const items = loadSnippets();
    const map = new Map<string, SnippetNode[]>();

    for (const item of items) {
      const list = map.get(item.category) ?? [];
      list.push(new SnippetNode(item.name, item));
      map.set(item.category, list);
    }

    this.categories = Array.from(map.entries()).map(
      ([category, children]) => new CategoryNode(category, children),
    );
  }
}
