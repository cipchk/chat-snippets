# ChatSnippets

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)
[![Visual Studio Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)

> **中文版说明请见 [README.zh-CN.md](README.zh-CN.md)**

Manage frequently-used text snippets, copy them with one click, and auto-paste into AI chat input boxes.

## Features

- Tree view in the sidebar, organized by category
- Click a node → auto-copy to clipboard → auto-paste after 1.5s delay
- Data stored in YAML files, supports Git version control and manual editing
- Supports workspace-level, user-level, and custom-path storage modes

## Usage

1. Click a Snippet node in the sidebar
2. Content is automatically copied to the clipboard
3. Focus on the AI chat input within the delay period
4. Auto-paste completes the action

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `chatSnippets.filePath` | `""` | Absolute path to YAML file (empty = auto-detect) |
| `chatSnippets.mergeStrategy` | `"first"` | Multi-file merge strategy (first / merge) |
| `chatSnippets.pasteDelay` | `1500` | Delay in milliseconds before auto-paste |

> **Terminal users**: In terminals (e.g., Claude Code terminal), focus management is more direct. Set `pasteDelay` to `100` ms for nearly instant pasting.

## YAML Data Format

Define your snippets in `.vscode/chat-snippets.yaml`:

```yaml
version: 1
snippets:
  - name: Code Review
    content: |
      Please review the following code changes, focusing on:
      1. Logical correctness
      2. Potential performance issues
      3. Code style consistency
    category: General

  - name: Commit Message
    content: |
      feat: brief description of changes
    category: General

  - name: Component
    content: |
      Please generate an Angular component with template and styles.
    category: Angular
```

## Development

```bash
pnpm run watch   # Watch mode compilation
pnpm run compile # Compile once
pnpm run package # Package .vsix
```

Press `F5` to launch the Extension Development Host for debugging.

## License

[MIT](LICENSE) © 2026 cipchk

---

> Built from scratch with the assistance of **DeepSeek**.
