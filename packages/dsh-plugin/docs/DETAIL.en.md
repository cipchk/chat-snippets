# Chat Snippets

Search a YAML snippet and insert it into the current conversation without leaving the keyboard.

## Use

- Press `Cmd+Option+/` on macOS or `Ctrl+Alt+/` on Windows/Linux.
- Or click the snippet button in the composer toolbar.
- Or type `/` and choose **Snippets** in the **Commands** group.
- Type in the palette to filter by name, category, or description.
- Use `↑`/`↓` to choose and `Enter` to insert. `Esc` closes the palette.

The shortcut is listed in DSH's Keyboard shortcuts settings and can be changed there.

## YAML files

The plugin reads `chat-snippets.yaml` in this order:

1. The absolute path configured on the Plugins row.
2. The workspace `.vscode/chat-snippets.yaml`.
3. The workspace `.dsh/chat-snippets.yaml`.
4. `~/.dsh/chat-snippets.yaml`.
5. `~/.vscode/chat-snippets.yaml`.

The default strategy uses the first file found. Enable merging in the plugin settings to combine files. The palette footer shows the actual source.

## Settings

Open **Plugins → Chat Snippets → Configure** to edit:

- the YAML path;
- the visibility of the composer toolbar button;
- first-file vs merge-all mode;
- whether inserted snippets append a newline.

The composer toolbar button toggles immediately. The remaining settings apply to the next palette open. The YAML content itself is not edited from DSH.

## Limits

- Workspace snippets are not read from remote execution hosts.
- The palette searches names, categories, and descriptions, not snippet bodies.
- The plugin does not send messages; inserted text remains in the composer for review.
