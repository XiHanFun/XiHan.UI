# CLI 与迁移

`@xihan-ui/cli` 是 XiHan.UI 的命令行工具：在终端里离线查组件 API、文档页、示例源码、设计令牌、design.md 与更新日志，跨大版本升级时用 `migrate` 改写项目源码，同时也是 [MCP Server](./mcp) 的载体。

## 它解决什么问题

写 XiHan.UI 代码时，人和 AI 编程工具最常犯的错误是「凭记忆写 API」：属性名、部件名、令牌名记成了上一个大版本的，或者干脆套用了别的组件库的习惯。文档站能查，但文档站永远对应最新发布的版本，项目里装的未必是这一版。

CLI 把查证这件事做成一条命令：

- **离线**：组件元数据、全部文档页、三种写法的示例源码、令牌、design.md 与更新日志在发版时生成，随 npm 包发布，查询时不联网。
- **与版本一致**：CLI 与其余 `@xihan-ui/*` 包同属一个版本组、始终同号。用和项目同号的 CLI，查到的就是项目实际在用的 API。
- **给人也给机器**：缺省输出 Markdown，`--format json` 输出结构化结果；查不到时给出拼写相近的候选。
- **会改代码**：`migrate` 按每个大版本的规则把旧写法改成新写法，改不了的报出文件与行号。

<AiCliCommandsDiagram caption="CLI 的命令分三组：查询读随包的离线数据，迁移读迁移规则，集成把查询能力接进 AI 工具" />

### 何时用，何时别用

| 场景 | 建议 |
| --- | --- |
| 写组件代码前核对属性、部件、事件 | 用 `info`、`parts`；AI 工具支持 MCP 时改用 [MCP Server](./mcp)，效果相同 |
| 想看某个组件怎么组合 | 用 `demo` 取示例源码，比读文档页更快 |
| 升级大版本 | 先用 `migrate --dry-run` 预演，再写回，最后跑项目的类型检查与测试 |
| 只想浏览文档、看实时示例 | 直接上文档站，CLI 的文档是纯 Markdown，没有可交互的示例 |
| 工具不能运行命令、只能读网页 | 用 [LLMs.txt](./llms) |

## 快速开始

不安装，直接用 `npx`。查询前钉住与项目相同的版本号：

```bash
npx -y @xihan-ui/cli@<版本> info switch
```

也可以装进项目的开发依赖，版本随项目一起升级：

```bash
pnpm add -D @xihan-ui/cli
pnpm exec xihan-ui info switch
```

需要 Node.js 18 或更高版本（包的 `engines` 写的是 `>=18`）。npm、pnpm 与 `npx` 的关系见 [npm、pnpm 与 monorepo](/concepts/package-manager)。

`info switch` 的输出开头是这样的：

```md
# Switch 开关

一项设置的开与关，切换后立即生效。

分类：数据录入（form）· 文档：https://ui.docs.xihanfun.com/components/switch

## 产物

| 层 | 值 |
| --- | --- |
| Vue / React 组件 | `XhSwitch` |
| Vue 组合式函数 | `useSwitch` |
| 自定义元素 | `<xh-switch>` |
| 状态机 | `switchMachine` |
| 皮肤 | `@xihan-ui/styles/switch.css` |

## 部件

`data-scope="switch"`：**`root`** · `thumb` · `hidden-input` · `label` · `text`（加粗为必需部件）
```

后面依次是 Props、事件、React 适配器 props、状态、connect API、键盘、何时使用、何时不用、反模式与示例清单。

## 命令一览

| 命令 | 参数与选项 | 作用 |
| --- | --- | --- |
| `list` | `--category <分类>` `--query <关键字>` | 按分类列出组件 |
| `info` | `<组件>` | 组件的完整 API |
| `doc` | `[<组件\|页面>]` | 组件页或文档页的完整 Markdown；不带参数时列出文档页 |
| `demo` | `<组件> [<示例>]` | 列出示例，或输出某个示例的源码 |
| `token` | `[<关键字>]` `--component <组件>` | 全局令牌、组件覆盖槽或令牌族 |
| `parts` | `<组件>` | 部件选择器、数据属性、ARIA 与覆盖槽 |
| `design.md` | — | 缺省主题的 [design.md](./design-md)，也可以写成 `design-md` |
| `changelog` | `[<版本> [<版本>]]` `--keyword <词>` | 某一版或两版之间的更新日志 |
| `migrate` | `<从版本> <到版本> [<路径>...]` `--dry-run` `--check` | 按迁移规则改写源码，见[迁移](#迁移) |
| `mcp` | — | 以 stdio 启动 MCP 服务端，见 [MCP Server](./mcp) |
| `setup` | `--client <客户端>` `--mode <模式>` `--pin <版本>` `--dry-run` `--check` | 把 MCP 配置与使用技能写进项目 |

不带命令运行或加 `-h` / `--help` 打印帮助并以 `0` 退出。

### 全局选项

| 选项 | 取值 | 缺省 | 作用 |
| --- | --- | --- | --- |
| `--framework` | `vue`、`react`、`web-components`；也认 `wc`、`webcomponents`、`html`（都当 Web Components）与 `tsx`（当 React） | 项目里装的适配器，识别不到时为 `vue` | 影响 `doc` 内联示例与 `demo` 输出的写法 |
| `--format` | `markdown`、`json` | `markdown` | 查询命令与 `migrate` 的输出格式；`setup` 与 `mcp` 不受它影响 |
| `-v`, `--version` | — | — | 打印 CLI 数据的版本号 |
| `-h`, `--help` | — | — | 打印帮助 |

选项名写错（如 `--nope`）时打印错误与帮助，以 `2` 退出。

### 组件名与页面路径

需要组件名的地方，下面几种写法都认，大小写与前缀会先统一再比对：

| 写法 | 例子 |
| --- | --- |
| 标识（`data-scope` 的值） | `date-picker` |
| PascalCase | `DatePicker` |
| 导出名，包括部件组件 | `XhDatePickerRoot`、`XhDatePickerTrigger` |
| 自定义元素标签，带不带尖括号都行 | `xh-date-picker`、`<xh-date-picker>` |
| 中文名 | `日期选择器` |

找不到时，名字互相包含或编辑距离不超过 2 的组件会作为候选写到 stderr，以 `1` 退出：

```text
$ xihan-ui info swich
没有名为「swich」的组件。用 list 查看全部组件。
候选：
  Switch（switch）
```

文档页写站内路径，如 `guide/theme`、`installation`、`adapters/react`。前后的斜杠、`.md` 后缀与末尾的 `/index` 会被忽略；末段在全站唯一时可以只写末段，`doc theme` 就能取到 `guide/theme`。

## 查询命令

### list

按分类列出组件，每行有 PascalCase 名与标识、中文名、Vue / React 根组件名、自定义元素标签与状态。

```bash
xihan-ui list                     # 全部分类
xihan-ui list --category form     # 只看一个分类，写分类标识或中文名都行
xihan-ui list --query 日期        # 按标识、PascalCase 名、中文名与概述过滤
```

```md
## 数据录入（form）

承载表单值的组件，统一走受控/非受控两态与 name 表单集成。

| 组件 | 名称 | Vue / React 根组件 | 自定义元素 | 状态 |
| --- | --- | --- | --- | --- |
| CalendarPicker（`calendar-picker`） | 日历选择器 | `XhCalendarPickerRoot` | `<xh-calendar-picker>` |  |
| DateField（`date-field`） | 日期字段 | `XhDateFieldRoot` | `<xh-date-field>` |  |
```

分类写错时，全部分类会作为候选列出。

### info

一个组件的完整 API，按下面的顺序输出，组件没有的小节不出现：

| 小节 | 内容 |
| --- | --- |
| 产物 | Vue / React 组件导出名、Vue 组合式函数、自定义元素、状态机、皮肤文件 |
| 部件 | 全部部件，必需部件加粗 |
| Props | 名字、类型、是否必填、说明；有条目数据结构的（如 `collection` 的元素）另起小节 |
| 事件 | 事件名、载荷类型与说明，附三端的写法约定 |
| Vue 插槽（带载荷） | 组件、插槽名、作用域载荷 |
| React 适配器 props | 只列 React 组件自己声明的属性 |
| 状态 | 各部件的 `data-state` 取值 |
| connect API | `getXxxProps()` 与其余 api 成员 |
| 键盘 | 按键、生效条件与行为 |
| 何时使用 · 何时不用 · 反模式 | 组件文档里的设计指引 |
| 示例 | 示例清单，序号可直接交给 `demo` |

`--format json` 输出完整的组件条目，比 Markdown 多出状态机的状态、事件与守卫名（`machine`）。

### doc

不带参数时列出组件页以外的全部文档页（路径、标题与一句话摘要）；带参数时输出那一页的完整 Markdown。

```bash
xihan-ui doc                          # 文档页清单
xihan-ui doc guide/theme              # 指南页全文
xihan-ui doc select --framework react # 组件页，示例按 React 写法内联
```

页面里的实时示例会换成所选写法的源码代码块；某个示例没有这种写法时，原位写一行「示例 `…` 没有 React 写法。」。站内链接换成了完整地址，脱离文档站也能点。

### demo

```bash
xihan-ui demo switch                      # 示例清单
xihan-ui demo switch 1                    # 第一个示例，写法取缺省
xihan-ui demo switch basic --framework wc # 按文件基名取，Web Components 写法
```

示例可以写序号（从 1 起）、文件基名（`01-basic` 或去掉序号前缀的 `basic`）或标题。清单的输出：

```md
| # | 示例 | 标题 | 说明 |
| --- | --- | --- | --- |
| 1 | `01-basic` | 基础用法 | 不传 checked 即为非受控，开关自行维护状态 |
| 2 | `02-controlled` | 受控 | 传入 checked 后由宿主决定，组件自身不再修改状态；变化意图经 checked-change 发出，写回后才落位 |
```

取单个示例时输出标题、说明与源码：

````md
# Switch · 基础用法（React）

不传 checked 即为非受控，开关自行维护状态

```tsx
import type { ReactNode } from "react";
import { XhSwitch } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      <XhSwitch />
      <XhSwitch defaultChecked />
    </>
  );
}
```
````

示例名写错时，这个组件的全部示例会作为候选列出。

### token

一条命令三种用法：

```bash
xihan-ui token                      # 不给关键字：列出令牌族与各族的令牌数
xihan-ui token control-h            # 按名字片段查全局令牌，可带 --xh- 前缀
xihan-ui token --component switch   # 列出某个组件的覆盖槽
```

关键字按「名字包含」匹配，所以 `control-h` 也会命中 `--xh-border-control-hover`：

```md
| 令牌 | 类型 | 取值 | 展开后 | 改写档 |
| --- | --- | --- | --- | --- |
| `--xh-control-h-sm` | dimension | `28px` |  | compact |
| `--xh-control-h-md` | dimension | `32px` |  | compact |
| `--xh-control-h-lg` | dimension | `36px` |  | compact |
| `--xh-control-hit-coarse` | dimension | `44px` |  | — |
| `--xh-border-control-hover` | color | `color-mix(in oklab, var(--xh-ink) 37.9%, transparent)` | `color-mix(in oklab, oklch(0 0 0) 37.9%, transparent)` | dark / dark.more / light.more |
```

- 「取值」是缺省档（浅色 · 舒适 · 基础对比度）下写的值，「展开后」是沿 `var()` 展开的结果，与取值相同时留空。
- 「改写档」列出还重新给过这支令牌的令牌源（深色、紧凑、高对比度等）。
- 只在写了 `data-tone` 的节点里才有取值的语气族令牌另列一节「语气族」。
- `--component` 列出的覆盖槽带部件、CSS 属性、生效状态、缺省令牌与说明。

一支都没命中时以 `1` 退出。令牌体系本身见[设计令牌与主题](/guide/theme)。

### parts

写皮肤与覆盖样式时用的钩子：

| 小节 | 内容 |
| --- | --- |
| 部件选择器 | 每个部件的 `[data-scope="…"][data-part="…"]` 与是否必需 |
| 数据属性 | connect 写到各部件上的 `data-*` 与取值，条件不成立时不出现的会注明 |
| ARIA | connect 写入的 `aria-*`，不要手写 |
| 组件覆盖槽 | 变量、部件、属性、状态与缺省令牌；没有专属覆盖槽的组件会注明 |

样式该写在哪一层、怎么覆盖，见[皮肤与样式分层](/guide/styling)。

### design.md

输出缺省主题的 [design.md](./design-md)，与文档站上的 `/design.md` 出自同一个生成器，版本跟着 CLI：

```bash
npx -y @xihan-ui/cli@<版本> design.md > DESIGN.md
```

### changelog

```bash
xihan-ui changelog                          # 最近一版
xihan-ui changelog 6.0.0                    # 这一版（写 v6.0.0 也行）
xihan-ui changelog 5.7.1 6.0.1              # 两版之间：不含较早的那一版，含较晚的那一版
xihan-ui changelog 5.0.0 6.0.1 --keyword switch   # 只留提到它的条目
```

- 两个版本的先后顺序无所谓，按语义化版本比较，预发布排在同号正式版之前。
- `--keyword` 只保留列表条目；关键字是组件名时，连同它的标识、PascalCase 名与中文名一起匹配。
- 只给一个版本而更新日志里没有它时，最近几版的版本号作为候选列出，以 `1` 退出。

### JSON 输出

加 `--format json` 时各命令输出的结构：

| 命令 | 结构 |
| --- | --- |
| `list` | 分类数组，每项 `{ id, label, description, components }`，`components` 是完整的组件条目 |
| `info` | 组件条目：`id`、`name`、`title`、`category`、`artifacts`、`parts`、`requiredParts`、`props`、`nodes`、`events`、`slots`、`reactProps`、`machine`、`api`、`keyboard`、`aria`、`dataAttributes`、`componentTokens`、`demos` 等 |
| `doc` | 不带参数：`[{ path, title, summary }]`；带参数：`{ path, title, framework, markdown }` |
| `demo` | 不带示例：`[{ src, title, description }]`；带示例：`{ component, framework, src, title, description, source }` |
| `token` | `kind` 区分三种：`families` 带 `families`；`global` 带 `query`、`tokens`、`tone`；`component` 带 `component`、`tokens` |
| `parts` | `{ id, parts, requiredParts, dataAttributes, aria, componentTokens }` |
| `design.md` | `{ markdown }` |
| `changelog` | `[{ version, date, body }]` |
| `migrate` | 见[输出与退出码](#输出与退出码) |

## 版本对齐

每次运行（`migrate` 除外），CLI 都会从当前目录识别项目：

1. 向上找到所在的 git 仓库根，以及不越过仓库根的最近一个 `package.json`。
2. 那个 `package.json` 没有依赖任何 `@xihan-ui/*` 包时，改看仓库根下第一个依赖了 XiHan.UI 的一级子目录（按名字排序，跳过点开头的目录与 `node_modules`），前后端放在一个仓库里、前端在 `frontend/` 下也能识别。
3. 依赖里有 `@xihan-ui/vue`、`@xihan-ui/react`、`@xihan-ui/web-components` 的，按这个顺序取第一个作为缺省写法。
4. 从 `node_modules` 逐级向上读这个适配器包（没有适配器时读 `@xihan-ui/core`）的实际版本。

实际版本与 CLI 数据的版本不一致时，查询照常输出，同时在 stderr 提示：

```text
当前项目装的是 XiHan.UI 6.0.0，这份 CLI 的数据对应 6.0.1。要按项目版本查询，改用 npx -y @xihan-ui/cli@6.0.0。
```

::: tip 为什么要钉版本
`npx -y @xihan-ui/cli` 不带版本号时取 npm 上的最新版。项目还停在上一个大版本时，查到的属性名可能已经改过。在脚本、提示词与 MCP 配置里一律写 `@xihan-ui/cli@<版本>`，或者把 CLI 装成开发依赖。
:::

## 集成命令

### mcp

以 stdio 启动 MCP 服务端，供 AI 编程工具调用。服务端提供的工具、提示词与各工具里的配置写法见 [MCP Server](./mcp)。`mcp` 命令在输入流关闭后退出。

### setup

把钉住版本的 MCP 服务配置与[使用技能](./agents#使用技能)写进项目：

```bash
npx -y @xihan-ui/cli setup --client claude               # .mcp.json + .claude/skills/xihan-ui/SKILL.md
npx -y @xihan-ui/cli setup --client cursor --mode mcp    # 只写 .cursor/mcp.json
npx -y @xihan-ui/cli setup --client vscode --dry-run     # 只打印要做的事
npx -y @xihan-ui/cli setup --client codex                # 打印 config.toml 片段，并写入技能
npx -y @xihan-ui/cli setup --client claude --check       # 核对配置是否就绪
```

| 选项 | 取值 | 缺省 | 作用 |
| --- | --- | --- | --- |
| `--client` | `claude`、`cursor`、`vscode`、`codex` | 必填 | 写哪个工具的配置 |
| `--mode` | `mcp`、`skill`、`both` | `both` | 只写 MCP 配置、只写技能，或两样都写 |
| `--pin` | 版本号 | 项目里实际装的版本；识别不到时用 CLI 自己的版本 | 配置里钉住的 `@xihan-ui/cli` 版本 |
| `--dry-run` | — | — | 只打印，不写文件 |
| `--check` | — | — | 只核对，不写文件 |

各客户端写到哪里：

| 客户端 | MCP 配置 | 技能 |
| --- | --- | --- |
| `claude` | `<项目根>/.mcp.json` 的 `mcpServers` | `<项目根>/.claude/skills/xihan-ui/SKILL.md` |
| `cursor` | `<项目根>/.cursor/mcp.json` 的 `mcpServers` | `<项目根>/.agents/skills/xihan-ui/SKILL.md` |
| `vscode` | `<项目根>/.vscode/mcp.json` 的 `servers`，带 `"type": "stdio"` | `<项目根>/.agents/skills/xihan-ui/SKILL.md` |
| `codex` | 不写文件，打印一段加进 `~/.codex/config.toml` 的片段 | `<项目根>/.agents/skills/xihan-ui/SKILL.md` |

- **项目根**是所在 git 仓库的根；不在仓库里时是向上找到的最近一个 `package.json` 所在目录，两样都没有时以 `2` 退出。
- **写 JSON 配置时只改 `xihan-ui` 这一项**，同一文件里的其他服务与键原样保留；文件不存在就新建。
- 配置文件存在但解析不了（例如写了注释）时不动文件，提示按 `--dry-run` 打印的片段手动合并，以 `1` 退出。
- Windows 上给 `claude` 写的启动命令是 `cmd /c npx …`，其余情况是 `npx …`。
- 技能文件整份覆盖写入。

`--dry-run` 的输出（`<项目根>` 处实际是绝对路径）：

```text
$ xihan-ui setup --client vscode --mode mcp --dry-run
在 <项目根>/.vscode/mcp.json 的 servers 里写入 xihan-ui：
{
  "servers": {
    "xihan-ui": {
      "type": "stdio",
      "command": "npx",
      "args": [
        "-y",
        "@xihan-ui/cli@6.0.1",
        "mcp"
      ]
    }
  }
}
```

`--check` 逐项核对：配置文件在不在、里面有没有 `xihan-ui`、内容是否与当前版本应写的完全一致、技能文件是否与这一版的技能逐字相同。全部通过时打印一行 `✓ … 配置已就绪（@xihan-ui/cli@<版本>）` 并以 `0` 退出；有任何一项不符时逐条打印 `✗ …` 到 stderr，以 `1` 退出。`codex` 的 MCP 配置在用户目录里，不在核对之列。

## 迁移

`migrate` 按每个大版本的迁移规则改写项目源码：能机改的改名直接改，改不了的报出文件与行号。它是升级大版本时的第一步，不是全部：迁完还要跑项目自己的类型检查、测试与视觉回归。

<AiCliMigrateDiagram caption="migrate 先选出要套用的几套规则，扫描源码后逐个大版本改写，最后报出改不了的位置" />

### 规则从哪里来

每个大版本一套规则，由两部分组成：

- **手写规则**：取自更新日志里这个大版本的升级说明，逐条可机改的才写进来，包括模块路径、搬了家的导出、导出名、组件上的属性与事件、部件、Web Components 元素、CSS 变量、关键帧与 `data-*` 属性的改名，以及「命中就报」的人工检查项。
- **公开面差异**：从两个发布标签上的[公开面基线](/guide/versioning)算出，比的是上一个大版本的最后一版与这个大版本的首版。整个组件改名时，它把逐个导出名、元素名与覆盖槽展开成对照表；它还给出这个大版本删掉的全部名字。

生成差异时逐条核对手写规则：旧名必须在上一版里存在、新名必须在新版里存在，对不上就不生成。规则写错的后果是把使用方的代码改成一个不存在的名字，所以宁可在生成时拦下。

### 用法

```bash
npx -y @xihan-ui/cli@<新版本> migrate 5 6 --dry-run    # 先预演：列出要改的文件与处数，不写回
npx -y @xihan-ui/cli@<新版本> migrate 5 6 src          # 写回 src 下的文件
npx -y @xihan-ui/cli@<新版本> migrate 4 6 apps packages # 跨两个大版本、两个目录：依次套用 5.0、6.0 的规则
```

| 参数 / 选项 | 说明 |
| --- | --- |
| `<从版本>` `<到版本>` | 只取主版本号：`4`、`4.2.0`、`v4`、`^4.2.0` 都按 4 处理。到版本必须比从版本新，且不能超过最新一套规则对应的大版本，否则以 `2` 退出 |
| `[<路径>...]` | 文件或目录，可以给多个，相对当前目录；缺省为 `.` |
| `--dry-run` | 只算不写，报告里注明「未写回」 |
| `--check` | 只算不写；有要改的地方时以 `1` 退出 |
| `--format json` | 输出结构化报告 |

从版本之后、到版本及之前的每个大版本依次套用：`migrate 4 6` 先套 5.0 的规则，在它的结果上再套 6.0 的规则。`migrate` 不读离线知识库，也不识别项目。

### 扫描哪些文件

| 按扩展名认的写法 | 扩展名 |
| --- | --- |
| Vue 单文件组件 | `.vue` |
| JSX | `.tsx`、`.jsx` |
| HTML | `.html`、`.htm` |
| 样式 | `.css`、`.scss`、`.sass`、`.less` |
| 脚本 | `.ts`、`.mts`、`.cts`、`.js`、`.mjs`、`.cjs` |

目录里跳过 `node_modules`、`dist`、`build`、`coverage`、`out` 与所有点开头的目录（`.git`、`.nuxt` 一类）；直接给出的文件只要扩展名认得就处理，不存在的路径静默跳过。文件里没出现 `@xihan-ui/`、`Xh` 开头的组件、`xh-` 元素、`--xh-` 变量、`data-scope`、`data-xh-` 或 `xh-scope-` 的，原样跳过。

### 自动改写什么

一个大版本内按下面的顺序改：

| 类别 | 怎么改 |
| --- | --- |
| 模块路径 | 导入语句与字符串里的包名、子入口整段替换，长的先配 |
| 搬家的导出 | 导入语句拆成留下的与搬走的两句；没起别名的名字顺带改文件里的用处 |
| 属性 | 只在归属对上的组件标签里改；新名照原来的风格出：原来写短横线的出短横线、写驼峰的出驼峰，单个词的属性在 JSX 里出驼峰、在模板与 HTML 里出短横线；`:` 与 `v-bind:` 前缀保留 |
| 布尔开关换成取值 | 写成真的换成新属性的取值，写成假的整个去掉，写了表达式的报出来 |
| 事件 | Vue 的 `@` / `v-on:` 与 JSX 的 `onXxx` 一起改，修饰符保留；Web Components 的 `addEventListener('旧名')` 只在事件名够独特时直接改 |
| 导出名 | 按整词改；`Xh` 开头的组件连同 Vue 模板里的短横线标签一起改，并入另一个组件的某个形态时在标签上补那个属性 |
| 元素 | Web Components 的开闭标签、字符串里的元素名与样式表里的元素选择器；元素里作者写的 `data-xh-part` 随之改名 |
| 部件 | 自写皮肤里 `[data-scope][data-part]` 与 `.xh-scope-*` 挂载类的写法，Web Components 元素里的 `data-xh-part` |
| CSS 变量 | 令牌与组件覆盖槽按整名改 |
| 关键帧与 `data-*` | 按整词改 |

组件标签按最长的组件标识前缀归属：`XhContextMenuRoot` 归上下文菜单而不是菜单，`<xh-date-picker>` 归日期选择器。归属对不上的标签不碰，同名的属性在别的组件上意思不同也不会被误改。

一个 5.x 的 Vue 文件迁到 6.0，写回后的差异：

```diff
-  <XhDrawerRoot side="right">
+  <XhDrawerRoot placement="right">
-  <XhGrid :cols="3" ruled />
-  <XhToggleGroupRoot disallow-empty />
+  <XhGrid :columns="3" split />
+  <XhToggleGroupRoot :allow-empty="false" />
```

### 改不了的怎么报

下面这些只报出位置，原文不动：

- 手写规则里的人工检查项命中的写法：取值形状变了的属性、只在个别组件上改名而别的组件照用的 `data-*`、同一个名字在新旧两版里意思不同的覆盖槽、不在标签上的 API 改名等。
- 布尔开关写成了表达式（如 `:multiple="isMulti"`）。
- 与原生事件同名的 Web Components 事件监听：只在用到这些元素的文件里报，由人判断监听的是不是它们。
- 这个大版本删掉、迁移后仍出现的名字：从删掉它的那个包导入的导出、子入口、CSS 变量、关键帧、`data-*`、元素、部件选择器，以及组件标签上的属性与元素上的 attribute。

改名改过的名字不会再按删除报，已经是新写法的代码迁一遍原样不动。报告末尾附上每个大版本升级说明里改不了代码的条目，如缺省值、行为与外观的变化。

### 输出与退出码

缺省输出给人看的 Markdown 报告（节选，`……` 处有省略）：

```md
# 迁移 5.x → 6.0

依次套用 6.0 的规则：改写 1 个文件，共 4 处（未写回）。

- src/Settings.vue：4 处

## 要人工处理（4 处）

- src/Settings.vue:11  DatePicker、TimePicker、ColorPicker、CalendarPicker 的 selectionMode 删除：selectionMode="multiple" 改写 multiple，selectionMode="single" 直接去掉
- src/Settings.vue:11  date-picker 的 selection-mode 在 6.0 删除了，按更新日志改写
- src/theme.css:2  Toolbar 的这两支覆盖槽要按顺序手改：……
- src/theme.css:4  Drawer（root 与 content）的 data-side 改名 data-placement，取值不变

## 6.0 升级须知里改不了代码的

- 属性改名只改标签上的写法：连带的 api 字段、插槽作用域……
```

`--format json` 输出：

```json
{
  "from": 5,
  "to": 6,
  "majors": [6],
  "files": [
    {
      "file": "src/Settings.vue",
      "edits": 4,
      "findings": [{ "line": 11, "message": "…" }]
    }
  ],
  "notes": [{ "major": 6, "notes": ["…"] }],
  "written": false
}
```

`files` 只列改了或有要人工处理的文件，路径相对当前目录、用正斜杠。

| 情形 | 退出码 |
| --- | --- |
| 正常完成（写回、`--dry-run`，或 `--check` 没有要改的地方） | `0` |
| `--check` 且至少一个文件有要改的地方 | `1` |
| 版本写法认不出、到版本不比从版本新、超出规则范围、`--format` 取值不对 | `2` |

::: warning `--check` 只看改写处
只有要人工处理、没有要改写的地方时，`--check` 仍以 `0` 退出。在 CI 里拦截时，同时读 `--format json` 的 `findings`。
:::

### 规则覆盖范围

| 迁移区间 | 规则覆盖的类别 |
| --- | --- |
| 1.x → 2.0 | 底层包并入 `@xihan-ui/core` 的导入路径；整个组件改名（导出名、元素与覆盖槽成批展开）；属性、事件、部件与 `data-*` 改名；布尔开关换成取值 |
| 2.x → 3.0 | 一个组件并入另一个组件的某个形态（改名同时补属性）；元素连同里面的部件改名；令牌、覆盖槽与关键帧改名；结构变了的组件只报 |
| 3.x → 4.0 | 没有改名规则；删掉的覆盖槽逐个报出 |
| 4.x → 5.0 | 导出从一个包搬到另一个包的子入口（可顺带改名）；类型改名；属性与事件改名，布尔开关换成取值，只在 Web Components 元素上改的 attribute |
| 5.x → 6.0 | 子入口与搬家的导出，改名的样式文件路径；导出名、属性、事件、部件、覆盖槽、令牌与 `data-*` 改名；布尔开关换成取值；取值形状变了的属性与同名换义的覆盖槽只报 |

每一条具体改了什么，以[更新日志](/changelog)各大版本的升级须知与各包的 `CHANGELOG.md` 为准。

### 可靠性与局限

- 规则按文本改，不跑类型检查。它认得组件标签、属性、导入语句与样式选择器，但不追踪变量：脚本里给 Web Components 赋的 property、`setAttribute`、经变量传递的组件名不会被改。
- 仓库的测试保证两件事：文档站的全部示例（三种写法）迁一遍一处不改、一条不报；按上一个大版本写的 React 代码迁移后能对着新版适配器通过 `tsc`，迁移前通不过。
- 迁移前提交或备份工作区，写回后逐个看 diff。

## 编程接口

包的主入口导出命令行与 MCP 服务端用的同一套函数，可以在自己的脚本里复用离线数据：

| 导出 | 作用 |
| --- | --- |
| `runCli(argv, environment?)` | 跑一次命令行，返回退出码。`environment` 可替换 `stdout`、`stderr`（各收一段文本），以及离线数据目录 `dataDir` 与识别项目用的 `cwd` |
| `loadKnowledge(dataDir?)` | 读出离线数据：`meta`、`categories`、`components`，以及按需读取的 `pages()`、`demos()`、`tokens()`、`designMd()`、`changelog()` |
| `handleMessage(message, options)` | 处理一条 MCP 的 JSON-RPC 消息，见 [MCP Server](./mcp#嵌进自己的程序) |
| `serveStdio(options, input?, output?)` | 在给定的流上运行 MCP 服务端 |
| `TOOLS`、`PROMPTS`、`PROTOCOL_VERSIONS` | MCP 工具与提示词的定义、受支持的协议修订 |

`migrate` 没有单独的函数导出，经 `runCli(["migrate", …])` 调用。

```ts
import { loadKnowledge, runCli } from "@xihan-ui/cli";

// 把 info 的 JSON 收进内存，而不是打到终端
const output: string[] = [];
const code = await runCli(["info", "switch", "--format", "json"], {
  stdout: text => output.push(text),
  stderr: text => console.error(text),
});
const entry = JSON.parse(output.join("\n"));
console.log(code, entry.parts); // 0 [ 'root', 'thumb', 'hidden-input', 'label', 'text' ]

// 直接读离线数据：例如给团队生成一份分类清单
const knowledge = loadKnowledge();
console.log(knowledge.meta.version, knowledge.categories.map(c => c.label));
```

## 退出码

| 退出码 | 含义 |
| --- | --- |
| `0` | 成功；打印帮助或版本号 |
| `1` | 查不到（stderr 给出候选）、`setup --check` 核对未通过、配置文件解析不了、`migrate --check` 发现要改的地方 |
| `2` | 用法错误：未知命令或选项、缺参数、选项取值不合法、`setup` 找不到项目根 |

## 大型项目建议

- **把 CLI 装成开发依赖**：`@xihan-ui/cli` 与 `@xihan-ui/*` 同号升级，`pnpm exec xihan-ui` 永远查到项目当前的 API，不用在每条命令里写版本号。
- **升级大版本走固定流程**：在单独的分支上升级依赖 → `migrate <旧> <新> --dry-run --format json > migrate-report.json` 存档 → 写回 → 处理报告里的人工项 → 类型检查、测试、视觉快照 → 合并。
- **在 CI 里拦住旧写法**：升级合并后，用 `migrate <旧> <新> --check` 防止后续分支把旧写法带回来；要连人工项一起拦，读 JSON 报告的 `findings`。
- **一次迁多个目录**：monorepo 里把各应用与共享包的源码目录一起传给 `migrate`，报告合在一份里。
- **团队统一 MCP 配置**：`setup` 写出的 `.mcp.json` 等项目级配置提交进仓库，CI 里跑 `setup --client <客户端> --check`，依赖升级而配置没跟上时会失败。

## 常见问题

**查到的属性在项目里报错。** 看 stderr 有没有版本提示；多半是用了不带版本号的 `npx`，取到了更新的大版本。

**`--framework` 没写，示例却是 React 写法。** 缺省写法取项目依赖里的适配器。项目同时依赖几个适配器时按 Vue、React、Web Components 的顺序取第一个，需要别的写法就显式传 `--framework`。

**`setup` 提示无法解析配置文件。** 文件里有注释或尾逗号。按 `--dry-run` 打印的片段手动合并，再用 `--check` 确认。

**`migrate` 报了删除，但那是我自己的同名变量。** 删掉的导出只在两种情况下报：从删掉它的那个包导入了它，或者它是 `Xh` 开头、没被任何导入认领的名字（模板里的组件可以不经导入）。自己声明了 `Xh` 开头的同名变量、或者样式里恰好用了与删掉的覆盖槽、`data-*` 同名的写法时会被报出，确认后忽略即可。

## 延伸阅读

- [MCP Server](./mcp) · [For Agents](./agents) · [LLMs.txt](./llms) · [design.md](./design-md)
- [版本与兼容性政策](/guide/versioning) · [更新日志](/changelog)
