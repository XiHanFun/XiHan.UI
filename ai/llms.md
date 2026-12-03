来源：https://ui.docs.xihanfun.com/ai/llms

# LLMs.txt

文档站在构建时产出一组给大语言模型读的机读资产：一份索引、几份汇编、每页一份 Markdown，以及令牌全表、design.md 与使用技能。内容与站点正文同源，只能读网页的 AI 工具靠它们了解 XiHan.UI。

## 是什么

[llms.txt](https://llmstxt.org/) 是一个公开提案：网站在根路径放一份 Markdown 索引，列出给模型读的资料与各页的纯文本版本，免得模型去解析带导航、脚本与样式的 HTML。XiHan.UI 文档站按这个思路生成全部资产，并把站内只给浏览器看的写法（实时示例、组件卡片、配图）换成模型读得懂的纯 Markdown。

| 好处 | 代价 |
| --- | --- |
| 任何能读网页的工具都能用，不用安装、不用配置 | 永远对应最新发布版，与项目装的版本不同时，读到的 API 可能对不上 |
| 单页 `.md` 与站点页面一一对应，引用方便 | 全站汇编体积很大，整份放进上下文会挤掉别的内容 |
| 示例已内联为三种写法的源码 | 不能按组件名、令牌名精确查询，要自己翻 |

能运行命令或接入 MCP 的工具，优先用 [CLI](./cli) 或 [MCP Server](./mcp)：数据离线、版本与项目对齐、可以精确查询。

## 产物清单

> 图：llms.txt 是入口，列出主题生成的汇编与每页 Markdown，以及站点在构建末尾追加的令牌表、design.md 与技能副本

| 文件 | 内容 |
| --- | --- |
| [llms.txt](https://ui.docs.xihanfun.com/llms.txt) | 索引：站点简介、机读资产清单，以及按栏目列出的每一页（标题、一句话摘要与地址） |
| [llms-full.txt](https://ui.docs.xihanfun.com/llms-full.txt) | 全站正文，示例已按适配器内联为代码块 |
| [llms-components.txt](https://ui.docs.xihanfun.com/llms-components.txt) | 组件参考：`components/` 下的全部页，含部件、Props、事件、状态、键盘、数据属性、CSS 变量与三种写法的示例 |
| [llms-guide.txt](https://ui.docs.xihanfun.com/llms-guide.txt) | 指南、适配器与运行时：`guide/`、`adapters/`、`runtime/` 下的全部页 |
| [llms-tokens.txt](https://ui.docs.xihanfun.com/llms-tokens.txt) | 设计令牌全表：按族分节，每支令牌的名字、类型、缺省值与改写档，末尾是只在 `data-tone` 作用域里有取值的语气族 |
| [design.md](https://ui.docs.xihanfun.com/design.md) | 缺省主题的设计语言，见 [design.md](./design-md) |
| [ai/SKILL.md](https://ui.docs.xihanfun.com/ai/SKILL.md) | 给 AI 编程工具的使用规范，见 [For Agents · 使用技能](./agents#使用技能) |
| `<页面>.md` | 每一页一份，见下文 |
| `skills/<技能名>/…` 与 `skills/FILES.txt` | 仓库技能的副本，给参与开发 XiHan.UI 本身的智能体，见 [For Agents](./agents#参与开发-xihan-ui-本身) |

## 各文件的结构

**`llms.txt`** 依次是：一级标题、一段引用块写的站点简介、「机读资产」清单，然后按栏目分节，栏目顺序是开始、项目实践、AI 辅助开发、概念、设计、指南、适配器、服务与运行时、场景、组件。每页一行：

```md
- [安装与接入](https://ui.docs.xihanfun.com/installation): XiHan.UI 的公开包都已发布到 npm，同属一个版本组、始终同号。
```

摘要取一级标题后第一段正文的第一句，所以每页的首段写成能独立成立的一句话定位。

**汇编**（`llms-full.txt` 与各分册）开头写明共有多少页与索引地址，之后每页一块，块之间用 `---` 分隔，每块以来源地址开头：

```text
# 曦寒视图组件 · 组件参考

共 … 页。每页含解剖部件、Props、事件、状态、键盘、数据属性、CSS 变量与三个适配器的示例源码。
索引见 https://ui.docs.xihanfun.com/llms.txt

---

来源：https://ui.docs.xihanfun.com/components/accordion

# Accordion 手风琴
```

**每页 Markdown** 与汇编里的一块相同：一行来源地址，接着是这一页的正文。生成时做了这些改写：

| 站点上的写法 | 机读版里 |
| --- | --- |
| 实时示例（站点组件 `XhDemo`） | Vue、React、Web Components 三段源码代码块，依次排列 |
| 组件总览的预览卡片 | 普通链接列表 |
| 配图 | 一行 `> 图：<图注>` |
| 带 `v-pre` 的 `code` 标签、`Badge` 徽章 | 行内代码 |
| `[[toc]]`、页面 frontmatter | 去掉；首页正文为空时保留 frontmatter 的 YAML |

## 单页 Markdown 的地址

把页面地址后缀成 `.md` 就是它的 Markdown：

| 页面 | Markdown |
| --- | --- |
| `https://ui.docs.xihanfun.com/guide/theme` | [`/guide/theme.md`](https://ui.docs.xihanfun.com/guide/theme.md) |
| `https://ui.docs.xihanfun.com/components/select` | [`/components/select.md`](https://ui.docs.xihanfun.com/components/select.md) |
| 目录首页 `https://ui.docs.xihanfun.com/components/` | [`/components/index.md`](https://ui.docs.xihanfun.com/components/index.md) |

每页正文上方的「取本页 Markdown」指向同一个文件。本地 `pnpm dev` 时这个链接指向开发服务器按需生成的 `/__markdown/<源文件路径>`，内容与构建产物相同。

## 在 AI 工具中使用

所有工具都可以用同一段提示词：

```text
阅读 https://ui.docs.xihanfun.com/llms.txt 了解 XiHan.UI。写 XiHan.UI 代码时按需读取其中列出的页面（页面地址后加 .md 取 Markdown），以文档为准，不要凭记忆写组件 API。
```

把它写进工具每次会话都读的项目规则文件，就不用每次粘贴，各工具的文件位置见 [For Agents · 写进项目规则](./agents#写进项目规则)。

读法上的取舍：

| 需要 | 读什么 |
| --- | --- |
| 先了解全貌 | `llms.txt` |
| 写某个组件 | 那个组件的 `.md`，比整份 `llms-components.txt` 省上下文 |
| 理解机制、适配器差异 | `llms-guide.txt` 或其中的单页 |
| 写样式 | `llms-tokens.txt` 加对应组件页的「样式参考」 |
| 批量处理、离线建索引 | `llms-full.txt` |

## 生成方式

资产在 `vitepress build` 结束时生成，分两部分：

- **文档站主题**（`@xihanfun/vitepress-theme`）的 `llms` 选项负责索引、全站汇编、分册与每页 `.md`。站点在配置里登记栏目顺序（`sections`）、分册（`bundles`：分册名、标签、包含的顶层目录与说明）、单页改写函数（`transform`）与追加资产（`assets`）。分册一页都没收到时构建直接失败，防止目录改名后分册悄悄变空。
- **站点自己的生成器**（`docs/.vitepress/gen-llms.mjs`）提供 `transform`：内联示例、压平组件卡片、把配图换成图注；以及 `assets`：写出 `llms-tokens.txt`、`design.md`、`ai/SKILL.md` 与仓库技能副本，并登记进 `llms.txt` 的机读资产清单。

令牌汇总与 design.md 和 `@xihan-ui/cli` 用的是同一个生成器，同一版本下两边的内容一致。

::: tip 给自己的文档站用
用同一个主题搭建的文档站，在 `defineXiHanConfig` 里写上 `llms` 选项就能得到同样的一组资产；站点自定义组件需要在 `transform` 里换成纯 Markdown，否则会原样留在机读版里。
:::

## 大型项目建议

- **版本敏感的场合不用它**：项目装的不是最新发布版、或者要精确核对 API 时，用钉住版本的 [CLI](./cli) 或 [MCP Server](./mcp)。
- **别把全站汇编当默认上下文**：`llms-full.txt` 适合离线建检索索引，日常对话按需取单页。
- **内网环境**：工具访问不了外网时，构建一次文档站，把 `.vitepress/dist` 下的 `llms*.txt` 与 `.md` 放到内网可访问的位置，或者直接用随 npm 包发布的 CLI。

## 常见问题

**单页 `.md` 里看不到某个示例的效果。** 机读版只有示例源码，没有渲染结果；交互效果要上文档站看。

**页面里有一行「> 图：…」。** 那是站点上的一张配图，机读版用图注代替画面。

## 延伸阅读

- [For Agents](./agents) · [CLI 与迁移](./cli) · [MCP Server](./mcp) · [design.md](./design-md)
