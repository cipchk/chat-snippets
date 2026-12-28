# Chat Snippets

通过快捷键搜索 YAML 片段，并直接插入当前对话，不需要离开键盘。

## 使用

- macOS 按 `Cmd+Option+/`，Windows/Linux 按 `Ctrl+Alt+/`。
- 或点击输入框工具栏上的片段按钮。
- 或输入 `/`，在“指令”分组中选择“片段”。
- 在搜索面板中按名称、分类或描述输入过滤。
- 用 `↑` / `↓` 选择，`Enter` 插入，`Esc` 关闭。

快捷键会出现在 DSH 的“键盘快捷键”设置中，可在那里修改。

## YAML 文件

插件按以下顺序读取 `chat-snippets.yaml`：

1. Plugins 行配置的绝对路径。
2. 工作区 `.vscode/chat-snippets.yaml`。
3. 工作区 `.dsh/chat-snippets.yaml`。
4. `~/.dsh/chat-snippets.yaml`。
5. `~/.vscode/chat-snippets.yaml`。

默认只使用第一个找到的文件；在插件设置中开启合并后可组合多个文件。搜索面板底部会显示实际来源。

## 设置

打开 **Plugins → Chat Snippets → Configure** 可以修改：

- YAML 路径；
- 是否显示输入框工具栏按钮；
- 只使用第一个文件或合并所有文件；
- 插入片段后是否追加换行。

输入框工具栏按钮的显示状态会立即生效，其余设置在下一次打开搜索面板时生效。DSH 中不修改 YAML 内容本身。

## 限制

- 远端执行主机的会话不会读取本地工作区片段。
- 搜索范围是名称、分类和描述，不包含片段正文。
- 插件不会自动发送消息；插入的内容仍留在输入框中供检查。
