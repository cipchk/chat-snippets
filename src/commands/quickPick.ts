import * as vscode from 'vscode';
import { loadSnippets } from '../storage/yamlLoader';
import { executeInsert } from './insert';

/**
 * Show a QuickPick listing all snippets.
 * User can type to filter by name or category,
 * press Enter to select and auto-insert.
 *
 * Uses `createQuickPick` with `ignoreFocusOut = true`
 * so the panel stays open if the user clicks elsewhere
 * (e.g. to check the chat input) and can click back.
 */
export async function quickPickSnippet(): Promise<void> {
  const items = loadSnippets();
  if (items.length === 0) {
    return;
  }

  const quickPick = vscode.window.createQuickPick<vscode.QuickPickItem>();
  quickPick.title = 'ChatSnippets';
  quickPick.placeholder = vscode.l10n.t('搜索 Snippet…');
  quickPick.matchOnDescription = true;
  quickPick.matchOnDetail = true;
  quickPick.ignoreFocusOut = true;

  quickPick.items = items.map((item) => ({
    label: item.name,
    description: item.category,
    detail: item.description ?? '',
  }));

  const picked = await new Promise<vscode.QuickPickItem | undefined>(
    (resolve) => {
      quickPick.onDidAccept(() => {
        const selected = quickPick.selectedItems[0];
        if (selected) {
          resolve(selected);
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

  const index = quickPick.items.indexOf(picked);
  if (index === -1) return;

  executeInsert(items[index]);
}
