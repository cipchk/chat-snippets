import * as vscode from 'vscode';
import { searchSnippets, type SnippetItem } from '@chat-snippets/core';
import { loadSnippets } from '../storage/yamlLoader';
import { executeInsert } from './insert';

interface SnippetPickItem extends vscode.QuickPickItem {
  snippet: SnippetItem;
}

/**
 * Show a QuickPick listing snippets.
 * 搜索规则与 DSH 共用 core；列表项始终显示，由查询结果替换列表，避免 VSCode 再按原生规则过滤一次。
 */
export async function quickPickSnippet(): Promise<void> {
  const items = loadSnippets();
  if (items.length === 0) {
    return;
  }

  const quickPick = vscode.window.createQuickPick<SnippetPickItem>();
  quickPick.title = 'ChatSnippets';
  quickPick.placeholder = vscode.l10n.t('搜索 Snippet…');
  quickPick.matchOnDescription = false;
  quickPick.matchOnDetail = false;
  quickPick.ignoreFocusOut = true;

  const toPickItems = (snippets: readonly SnippetItem[]): SnippetPickItem[] =>
    snippets.map((snippet) => ({
      label: snippet.name,
      description: snippet.category,
      detail: snippet.description ?? '',
      alwaysShow: true,
      snippet,
    }));

  quickPick.items = toPickItems(items);
  quickPick.onDidChangeValue((value) => {
    // 输入时用共享搜索替换列表；结果顺序由 core 的评分决定。
    quickPick.items = toPickItems(searchSnippets(items, value));
  });

  const picked = await new Promise<SnippetItem | undefined>(
    (resolve) => {
      quickPick.onDidAccept(() => {
        const selected = quickPick.selectedItems[0];
        if (selected) {
          resolve(selected.snippet);
        }
        quickPick.hide();
      });

      quickPick.onDidHide(() => {
        resolve(undefined);
      });

      quickPick.show();
    },
  );

  quickPick.dispose();

  if (!picked) return;
  executeInsert(picked);
}
