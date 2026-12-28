# Chat Snippets for DeepSeek Harness

Search YAML snippets from the composer and insert them into the current conversation.

## Install

Open **Plugins → Add plugin** in DSH and enter:

```text
chat-snippets-dsh
```

The package is published at [chat-snippets-dsh on npm](https://www.npmjs.com/package/chat-snippets-dsh). This is the recommended install. If a newly published version is not listed yet, enter it explicitly, for example `chat-snippets-dsh@0.1.0`.

To install from this monorepo instead, paste:

```text
github:cipchk/chat-snippets#path:/packages/dsh-plugin
```

The `#path:` parameter selects this package inside the monorepo.

## Use

Press `Cmd+Option+/` (macOS) or `Ctrl+Alt+/` (Windows/Linux), or click the snippet button in the composer toolbar. The shortcut is listed and editable in DSH's Keyboard shortcuts settings.

Pressing `/` in the composer opens DSH's command menu. Choose **Snippets** in the **Commands** group to open the same snippet search palette.

To hide the composer toolbar button, turn off **Show the snippets button in the composer toolbar** in the plugin settings. The shortcut, the **Snippets** command, and the search palette remain available.

## Data

The plugin reads `chat-snippets.yaml` from the workspace, the DSH home, or the configured absolute path. See the plugin detail page for the exact lookup order.

## Development

```bash
pnpm --filter chat-snippets-dsh test
pnpm --filter chat-snippets-dsh typecheck
pnpm --filter chat-snippets-dsh build
```

Both the npm package and the GitHub fallback ship prebuilt files, so `dist/` and `icon.png` are included in the package and committed to this repository. Run the build after changing the source, and bump the version before publishing a new npm release.
