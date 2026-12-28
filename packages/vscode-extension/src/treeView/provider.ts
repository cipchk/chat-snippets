import * as vscode from 'vscode';
import { groupSnippetsByCategory } from '@chat-snippets/core';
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
    // 分类顺序沿用片段在 YAML 中首次出现的顺序。
    this.categories = groupSnippetsByCategory(items).map(
      (group) =>
        new CategoryNode(
          group.category,
          group.items.map((item) => new SnippetNode(item.name, item)),
        ),
    );
  }
}
