# dsh-side-advisor — 侧边栏「现场顾问」

给 [DeepSeek Harness (DSH)](https://github.com/) 用的本地插件：主对话跑长任务时，在右侧栏开一个「顾问」页签——看它在忙什么、问问到哪一步了、把聊明白的结论转达回去，不让主对话干等。

> 个人自用项目，在 DSH `0.4.0-rc.1`（桌面版）上实测通过。DSH 的插件/槽位/子代理接口还在快速变化，升级后可能需要跟着改。

## 能做什么

- **实时进度**：页签顶部显示主对话第几轮第几步、已用时间、最近动作/工具；模型自己报的进度也会显示。
- **两种顾问**
  - **快速问答顾问**：在「顾问」页签输入框直接提问。服务端用一台轻量模型（可选）做一次性调用，带一份「主对话最新进度简报」；可查主对话历史消息（`read_main_messages`）、可联网（`web_search` / `web_fetch`，来自宿主）。不改文件、不动主对话。
  - **子代理顾问**（「拉起顾问」）：用 `spawn` 方式派生一个全新会话的子代理，只带一份进度简报当开场白（不继承主对话历史，上下文很小），在右侧栏用官方子代理会话界面打开——可以继续聊、可以换模型、有完整工具。
- **折叠面板**：顾问时间线（子代理顾问用 `advisor_progress` 上报的任务清单）、留言信箱、子代理顾问启动器、快速问答顾问模型。
- **双向留言**：主对话 ↔ 顾问子代理可互发简短消息（`advisor_tell`）；顾问有只读工具 `advisor_read_reasoning` 可查主对话某一步的思考原文。
- **转达给主对话**：每条顾问回答下有「转达给主对话」按钮，带记录编号转达；主对话可按需调 `advisor_read` 回查顾问完整聊天记录。
- **语音朗读**（可选）：如果宿主装有小米 TTS 插件（提供 `xiaomiMimoTts` 服务），可按条朗读顾问回答，可开「自动朗读」；有守卫：主对话在跑/在念时先等它念完再开口。
- **模型可选**：两个顾问各自的下拉框（全量模型目录 + 思考档位），选择会保存到本机，换模型立即生效。

## 安装（手工，DSH 0.4.0-rc.1 桌面版实测）

DSH 的插件挂载方式随版本可能变化，这里是当时本机可用的做法：

1. 把本仓库放到 `~/.dsh/plugins/dsh-side-advisor/`（或任意目录）。
2. 编辑 `~/.dsh/profiles/desktop/package.json` 的 `dependencies`，加一行：
   `"dsh-side-advisor": "link:/绝对路径/dsh-side-advisor"`
3. 在 `~/.dsh/profiles/desktop/node_modules/` 下建软链：`ln -s ../../../plugins/dsh-side-advisor dsh-side-advisor`
4. 编辑 `~/.dsh/profiles/desktop/cordis.patch.yml`，在文件末尾加：
   ```yaml
   - insert:
       - id: side-advisor
         name: 'dsh-side-advisor'
   ```
5. 重启桌面 App（或刷新界面）。

卸载就是删掉上面三处 + 删除数据目录 `~/.dsh/side-advisor/`。

## 数据与配置

全部在本机 `~/.dsh/side-advisor/`：

| 文件 | 内容 |
| --- | --- |
| `store.json` | 顾问聊天记录（按主会话 id 分）、时间线、留言信箱等 |
| `config.json` | 快速问答顾问的模型配置：`provider` / `model` / `reasoningEffort` / `maxTokens` / `temperature` / `timeoutMs` |
| `prefs.json` | 界面里选过的子代理顾问模型（`launchModel`）、自动朗读开关等 |
| `advisor.log` | 运行日志（排查用） |

界面里的模型下拉框会读写 `config.json` / `prefs.json`。可选模型列表来自宿主配置的模型目录；**换模型 = 换扣那家 provider 的额度**。快速问答的模型调用失败时会退回主对话当前模型再试一次。

## 依赖与边界

- 依赖 DSH 的内部接口（`llm` / `subagents` / `webServer` / 客户端 `sidebarRightTabs`、`slots` 等），**不是稳定的公开 API**，DSH 升级后可能失效。
- 子代理顾问用的是宿主内置的 `spawn` 子代理 provider（`@deepseek-ai/dsh-subagent-spawn-in-process`）。
- 朗读依赖小米 TTS 插件；没装就不影响其它功能。
- 顾问的回复都是模型生成的，转达给主对话前请自己判断。

## 许可

MIT
