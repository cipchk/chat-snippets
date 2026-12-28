---
name: vscode-publish
description: Use when publishing or packaging this VSCode extension to Marketplace.
---

# VSCode Extension 发布流程

> ⚠️ **重要：禁止主动发布** — 仅在用户明确要求（如"发布"、"publish"、"发版"等字眼）时才执行发布或打包操作。不得自行修改版本号。

本项目扩展包位于 `packages/vscode-extension/`；根目录 `package.json` 的 `package` 脚本会转调该包。

## 发布到 Marketplace

```bash
pnpm run package                                      # 在根目录生成 VSIX
cd packages/vscode-extension
pnpm exec vsce publish --no-dependencies              # 发布
```

修改 `packages/vscode-extension/package.json` 中的 `version` 字段后重复以上步骤。不要在仓库根目录直接执行 `vsce publish`，根目录没有扩展清单。

## package.json 关键字段

```jsonc
{
  "publisher": "<publisher-id>",
  "license": "MIT",
  "repository": {
    "type": "git",
    "url": "https://github.com/cipchk/chat-snippets.git"
  }
}
```

## 命令速查

| 操作 | 命令 |
|------|------|
| 打包（根目录） | `pnpm run package` |
| 发布（`packages/vscode-extension`） | `pnpm exec vsce publish --no-dependencies` |

## 发布规则

- **禁止主动发布**到 Marketplace，除非用户明确要求（如"发布"、"publish"、"发版"等字眼）。
- 打包 `.vsix` 同样需要用户明确要求。
- 版本号更新由用户决定，不自行 bump 版本。
