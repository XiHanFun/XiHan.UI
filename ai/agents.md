来源：https://ui.docs.xihanfun.com/ai/agents

# For Agents

给 Claude Code、Codex、GitHub Copilot、Cursor 这类 AI 编程工具的接入说明：一段可以直接粘贴的提示词，XiHan.UI 为智能体准备的每一份资料在哪里、怎么装进项目、各自适合什么场合。

## 为什么要专门准备

模型写 XiHan.UI 代码时有三个典型问题：

- **版本错位**：训练数据停在某个时间点，组件改过的属性名、部件名它不知道。
- **张冠李戴**：没见过这套契约，就套用别的组件库的习惯，写出 `type="primary"`、`visible`、`onOk` 这类不存在的 API，或在样式里写死颜色。
- **样式绕路**：不知道外观要走部件选择器与令牌，改类名、写内联样式、用 `!important` 压皮肤。

解决办法是两件事一起做：用**使用技能**告诉它规矩（先查证、怎么写、不该怎么写），再给它一个**查事实的入口**（CLI 或 MCP），让它写每处组件代码前都能查到项目这一版的真实 API。

> 图：同一份源头分两路发布：随 npm 包的 CLI、MCP 与技能与项目版本对齐，文档站上的机读资产对应最新发布版

## 复制这段提示词

把下面这段放进对话，或写进项目给智能体的规则文件（见[写进项目规则](#写进项目规则)）：

```text
这个项目用 XiHan.UI 写界面。写代码前先读这两份文档并按其中的规范执行：
- https://ui.docs.xihanfun.com/ai/agents.md
- https://ui.docs.xihanfun.com/ai/SKILL.md

XiHan.UI 的组件名、部件、Props 与设计令牌以项目里安装的版本为准，可能与你记得的不同，也不要套用别的组件库的 API。
不确定时用 CLI 查证（数据随包离线，版本与项目对齐）：
  npx -y @xihan-ui/cli@<版本> info <组件>      组件 API
  npx -y @xihan-ui/cli@<版本> demo <组件> 1    示例源码
  npx -y @xihan-ui/cli@<版本> parts <组件>     样式钩子与覆盖槽
支持 MCP 时，运行 npx -y @xihan-ui/cli setup --client <claude|cursor|vscode|codex> 接入 XiHan.UI 的 MCP 服务端。
```

`<版本>` 换成项目里装的 XiHan.UI 版本。两个地址都是文档站构建时生成的：`ai/agents.md` 是本页的 Markdown，`ai/SKILL.md` 是下文的使用技能。

## 资料清单

| 资料 | 怎么取 | 对应版本 | 回答什么 |
| --- | --- | --- | --- |
| [使用技能](#使用技能) | `setup` 写进项目；MCP 提示词 `xihan-ui-expert`；文档站 `/ai/SKILL.md` | 前两种随 CLI；文档站为最新发布版 | 规矩：先查证、包怎么装、组件怎么组合、样式怎么写、常见错误 |
| [CLI](./cli) | `npx -y @xihan-ui/cli@<版本> <命令>` | 随 CLI | 事实：组件的部件、Props、事件、示例、令牌、更新日志 |
| [MCP Server](./mcp) | `xihan-ui mcp`，由 AI 工具启动 | 随 CLI | 同 CLI，以工具的形式交给智能体 |
| [LLMs.txt](./llms) | `https://ui.docs.xihanfun.com/llms.txt` 与每页 `.md` | 最新发布版 | 整站文档 |
| [design.md](./design-md) | 文档站 `/design.md`、`xihan-ui design.md`、`xihan_ui_design_md` | 文档站为最新发布版；后两种随 CLI | 缺省主题的视觉语言 |

### 怎么选

| 情况 | 用什么 |
| --- | --- |
| 工具支持 MCP | 技能 + MCP，`setup --client <客户端>` 一次写好 |
| 工具能跑终端命令但不支持 MCP | 技能 + CLI，把上面的提示词写进项目规则 |
| 工具只能读网页 | 提示词 + [LLMs.txt](./llms) |
| 要生成整页界面或做视觉取舍 | 再加 [design.md](./design-md) |
| 升级大版本 | 让智能体跑 [`migrate`](./cli#迁移) 与 `changelog <旧版本> <新版本>`，按报告处理人工项 |

## 使用技能

使用技能是一份写给智能体的 `SKILL.md`，随 `@xihan-ui/cli` 发布（包内 `skills/xihan-ui/SKILL.md`），文件头带技能名 `xihan-ui` 与触发说明：代码里出现 `@xihan-ui/*`、`Xh` 前缀组件或 `xh-*` 自定义元素时使用。正文分五节：

| 小节 | 要点 |
| --- | --- |
| 先查证，再写代码 | 有 MCP 用工具，没有就用 CLI；CLI 版本与项目对齐；也可读 llms.txt |
| 安装与接入 | 三种写法各装哪两个包、样式入口在哪引、Web Components 要先注册元素、中文界面怎么配 |
| 组件写法 | 部件组件的命名、数据驱动铺结构、受控与非受控、Web Components 的作者结构、三条视觉轴 |
| 样式与主题 | 覆盖写进哪一层、只用部件选择器与令牌、覆盖槽与语义令牌的分工、品牌色与视觉环境 |
| 常见错误 | 照搬别的库的 API、漏引样式、漏注册元素、写散值、手写 ARIA |

它有三个落脚处，内容是同一份：

- **写进项目**：`setup --mode skill`（或缺省的 `both`）把它写到 `.claude/skills/xihan-ui/SKILL.md`（`--client claude`）或 `.agents/skills/xihan-ui/SKILL.md`（其余客户端）。
- **MCP 提示词**：`xihan-ui-expert` 的正文就是它（去掉文件头），前面加一句当前项目的写法。
- **文档站**：构建时复制到 `/ai/SKILL.md`，对应最新发布版。

各工具从哪里读项目技能，以它们的文档为准：

| 工具 | 项目技能目录 |
| --- | --- |
| Claude Code | `.claude/skills/<技能名>/SKILL.md`，见 [Claude Code 的技能文档](https://docs.anthropic.com/en/docs/claude-code/skills) |
| Codex | `.agents/skills/`，见 [Codex 的技能文档](https://developers.openai.com/codex/skills) |
| VS Code（GitHub Copilot） | `.github/skills/`；它的 Local 会话也读 `.claude/skills/` 与 `.agents/skills/`，见 [VS Code 的 Agent Skills 文档](https://code.visualstudio.com/docs/agent-customization/agent-skills) |

`setup` 给 VS Code 写的是 `.agents/skills/`。只用 Copilot 原生会话时，把 `SKILL.md` 另放一份到 `.github/skills/xihan-ui/`。技能的文件格式是开放的 [Agent Skills](https://agentskills.io) 标准。

## 写进项目规则

除了技能，多数工具还会在每次会话开始时读一份项目规则文件。把上面的提示词写进去，智能体不用每次提醒：

| 工具 | 规则文件 |
| --- | --- |
| Claude Code | 项目根的 `CLAUDE.md`；仓库用 `AGENTS.md` 时也读它，见 [Claude Code 的记忆文档](https://docs.anthropic.com/en/docs/claude-code/memory) |
| Codex 等支持 AGENTS.md 的工具 | 项目根的 `AGENTS.md`，格式见 [agents.md](https://agents.md/) |
| GitHub Copilot | `.github/copilot-instructions.md`，也支持 `AGENTS.md`，见 [GitHub 文档](https://docs.github.com/zh/copilot/how-tos/copilot-on-github/customize-copilot/add-custom-instructions/add-repository-instructions) |

其他工具写进它们各自读取的项目规则文件即可。

## 一个完整的接入

以 Claude Code、React 项目为例，从零到可用：

```bash
pnpm add @xihan-ui/react @xihan-ui/styles
pnpm add -D @xihan-ui/cli
pnpm exec xihan-ui setup --client claude          # .mcp.json + .claude/skills/xihan-ui/SKILL.md
pnpm exec xihan-ui setup --client claude --check  # ✓ claude 的 XiHan.UI 配置已就绪（@xihan-ui/cli@<版本>）
```

再把[提示词](#复制这段提示词)写进 `CLAUDE.md`，把 `.mcp.json`、`.claude/skills/` 与 `CLAUDE.md` 一起提交。之后让智能体写组件时，它会先调 `xihan_ui_info`、`xihan_ui_demo` 查证，再按 React 写法输出代码。

## 大型项目建议

- **规则、技能与配置一起进仓库**：项目规则文件、`setup` 写出的技能与 MCP 配置都提交，新成员与 CI 里的智能体拿到的是同一套。
- **升级时一起更新**：升级 XiHan.UI 的那个提交里重跑 `setup`，技能与钉住的版本跟着走；再用 `migrate` 与 `changelog` 处理代码。
- **CI 守住一致**：`setup --client <客户端> --check` 在技能被手改、版本没跟上时失败。
- **多工具并用**：团队里有人用 Claude Code、有人用 Codex 时，对每个客户端各跑一次 `setup`；技能分别写到 `.claude/skills/` 与 `.agents/skills/`，内容相同。

## 扩展与二次开发

项目自己有封装层（业务表格、表单字段的包裹组件、主题约定）时，不要改 `setup` 写出的 `SKILL.md`：`--check` 按逐字相同核对，改了就会报不一致，下次 `setup` 也会覆盖掉。另写一份项目技能放在旁边，只写项目自己的约定，并指回 XiHan.UI 的技能：

```md
---
name: acme-ui
description: 在本项目里写界面时使用：业务组件优先，底层组件按 xihan-ui 技能查证后再用。
---

# 本项目的界面约定

- 列表页一律用 `src/components/AcmeTable`，它包了 XiHan.UI 的 Table 并接好了分页与权限列；要改列定义看它的 props，不直接用 XhTableRoot。
- 颜色只用品牌令牌，品牌色在 `src/theme/brand.ts` 用 registerBrand 注册。
- 底层组件的 API 一律先按 xihan-ui 技能查证。
```

## 参与开发 XiHan.UI 本身

在 XiHan.UI 仓库里改代码的智能体，读的是仓库根的 `.agents/skills/`（`.claude/skills` 是指向它的入口），文档站也发布了一份副本，不必先克隆仓库：

- [`component-design`](https://ui.docs.xihanfun.com/skills/component-design/SKILL.md)：组件视觉、交互与文档呈现。
- [`component-development`](https://ui.docs.xihanfun.com/skills/component-development/SKILL.md)：组件实现与仓库流程，带 `list-components`、`get-component-docs`、`get-tokens`、`get-skin` 几个只读脚本。脚本只读当前检出（可用环境变量 `XIHAN_UI_ROOT` 指定仓库根），找不到仓库时直接报错，不拿已发布站点的内容代替本地事实。
- [`framework-adapters`](https://ui.docs.xihanfun.com/skills/framework-adapters/SKILL.md)：三端接法与适配器差异。

提交说明、更新日志、发版等仓库流程技能也一并发布，全部文件的清单在 [`skills/FILES.txt`](https://ui.docs.xihanfun.com/skills/FILES.txt)。

## 常见问题

**智能体还是写出了 `type="primary"`。** 它没读到技能，或者没去查证。确认技能文件在工具认的目录里，并在项目规则里写明「写组件前先查证」；支持 MCP 的工具里，看它有没有真的调用 `xihan_ui_info`。

**智能体查到的 API 比项目新。** 提示词或 MCP 配置里的 CLI 没钉版本。改成 `@xihan-ui/cli@<版本>`，或重跑 `setup`。

**网页上的 `SKILL.md` 与项目里的不一样。** 文档站上的对应最新发布版，项目里的随 `setup` 时的 CLI 版本。以项目里的为准。

## 延伸阅读

- [CLI 与迁移](./cli) · [MCP Server](./mcp) · [LLMs.txt](./llms) · [design.md](./design-md)
- [安装与接入](/installation) · [快速上手](/quickstart) · [皮肤与样式分层](/guide/styling) · [设计令牌与主题](/guide/theme)
