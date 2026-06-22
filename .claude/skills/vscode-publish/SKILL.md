---
name: vscode-publish
description: Use when publishing or packaging this VSCode extension to Marketplace.
---

# VSCode Extension 发布流程

> ⚠️ **重要：禁止主动发布** — 仅在用户明确要求（如"发布"、"publish"、"发版"等字眼）时才执行发布或打包操作。不得自行修改版本号。

## 发布到 Marketplace

```bash
pnpm run package                 # 生成 .vsix
vsce publish --no-dependencies   # 发布
```

修改 `package.json` 中的 `version` 字段后重复以上步骤。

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
| 打包 | `vsce package --no-dependencies` |
| 发布 | `vsce publish --no-dependencies` |

## 发布规则

- **禁止主动发布**到 Marketplace，除非用户明确要求（如"发布"、"publish"、"发版"等字眼）。
- 打包 `.vsix` 同样需要用户明确要求。
- 版本号更新由用户决定，不自行 bump 版本。
