# ChatSnippets

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)
[![Visual Studio Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/cipchk.chat-snippets)](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets)

ChatSnippets keeps reusable text snippets in YAML and inserts them into AI chat inputs. It has integrations for VSCode and DeepSeek Harness (DSH), both reading the same `chat-snippets.yaml` format.

English | [简体中文](README.zh-CN.md)

## Install

- **VSCode** — install [ChatSnippets from Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=cipchk.chat-snippets).
- **DeepSeek Harness (DSH)** — open **Plugins → Add plugin** and enter `chat-snippets-dsh` ([npm](https://www.npmjs.com/package/chat-snippets-dsh)).

## Templates

Templates live in `chat-snippets.yaml`. Both integrations read the same schema:

```yaml
version: 1
snippets:
  - name: Code Review
    category: Review
    description: Review a code change
    content: |
      Please review this change for correctness, performance, and style.
```

- `name`, `category`, and `content` are required and must not be empty.
- `description` is optional.
- `content` supports plain text and Markdown.

For a shared workspace file, use `.vscode/chat-snippets.yaml`. Full file lookup and merge rules are documented by each host.

## Use

Use the snippet interface provided by your host to find a template by name, category, or description and insert it into the current AI chat input. Search does not inspect template bodies, and snippets are not sent automatically.

The controls, shortcuts, and settings that differ between hosts are documented separately:

- [VSCode extension](packages/vscode-extension/README.md)
- [DeepSeek Harness plugin](packages/dsh-plugin/README.md) · [details](packages/dsh-plugin/docs/DETAIL.en.md)

## License

[MIT](LICENSE) © 2026 cipchk
